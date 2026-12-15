package com.tranning.support_ticket_system.service;

import com.tranning.support_ticket_system.dto.request.*;
import com.tranning.support_ticket_system.dto.response.TicketResponse;
import com.tranning.support_ticket_system.entity.*;
import com.tranning.support_ticket_system.exception.ResourceNotFoundException;
import com.tranning.support_ticket_system.repository.*;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import lombok.RequiredArgsConstructor;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TicketService {

    private static final String DEFAULT_STATUS = "OPEN";

    private final TicketRepository ticketRepository;
    private final CategoryRepository categoryRepository;
    private final PriorityRepository priorityRepository;
    private final UserRepository userRepository;
    private final StatusRepository statusRepository;
    private final SavedViewsRepository savedViewsRepository;

    // CREATE
    @Transactional
    public TicketResponse createTicket(CreateTicketRequest request) {

        TaskCategory category = categoryRepository
                .findById(request.getCategoryId())
                .orElseThrow(() ->
                        new ResourceNotFoundException("Category not found"));

        TaskPriority priority = priorityRepository
                .findById(request.getPriorityId())
                .orElseThrow(() ->
                        new ResourceNotFoundException("Priority not found"));

        User requesterUser = resolveRequesterUser(request);
        TaskStatus defaultStatus = getDefaultStatus();

        Ticket ticket = new Ticket();
        ticket.setTitle(request.getTitle());
        ticket.setDescription(request.getDescription());
        ticket.setRequesterUser(requesterUser);
        ticket.setPriority(priority);
        ticket.setStatus(defaultStatus);
        ticket.setCreatedAt(LocalDateTime.now());
        ticket.setCategory(category);

        Ticket savedTicket = ticketRepository.save(ticket);

        return mapToResponse(savedTicket);
    }

    // READ
    @Transactional(readOnly = true)
    public List<TicketResponse> getAllTickets() {

        return ticketRepository.findAllWithDetails()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // UPDATE
    @Transactional
    public TicketResponse updateTicket(Long id, CreateTicketRequest request) {

        Ticket ticket = ticketRepository.findByIdWithDetails(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Ticket not found"));

        TaskCategory category = categoryRepository
                .findById(request.getCategoryId())
                .orElseThrow(() ->
                        new ResourceNotFoundException("Category not found"));

        TaskPriority priority = priorityRepository
                .findById(request.getPriorityId())
                .orElseThrow(() ->
                        new ResourceNotFoundException("Priority not found"));

        User requesterUser = resolveRequesterUser(request);

        ticket.setTitle(request.getTitle());
        ticket.setDescription(request.getDescription());
        ticket.setRequesterUser(requesterUser);
        ticket.setPriority(priority);
        ticket.setCategory(category);
        if (ticket.getStatus() == null) {
            ticket.setStatus(getDefaultStatus());
        }

        Ticket updatedTicket = ticketRepository.save(ticket);

        return mapToResponse(updatedTicket);
    }

    // DELETE
    @Transactional
    public void deleteTicket(Long id) {

        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Ticket not found"));

        ticketRepository.delete(ticket);
    }

    @Transactional(readOnly = true)
    public TicketResponse getTicketById(Long id) {

        Ticket ticket = ticketRepository.findByIdWithDetails(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Ticket not found"));

        return mapToResponse(ticket);
    }

    @Transactional(readOnly = true)
    public List<TicketResponse> findTicketsContaining(String text) {
        List<Ticket> tickets = ticketRepository.findAllByTitleContainingIgnoreCase(text.toLowerCase());
        return tickets.stream().map(ticket -> {
            return this.mapToResponse(ticket);
        }).toList();
    }

    public List<TicketResponse> findByFilter(List<FilterRequest> req) {
        Specification<Ticket> ticketsByCustomFilter = getFilterSpecification(req);
        return ticketRepository.findAll(ticketsByCustomFilter).stream().map(ticket -> mapToResponse(ticket)).toList();
    }

    public Specification<Ticket> getFilterSpecification(List<FilterRequest> req) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            for (FilterRequest filter : req) {
                predicates.add(buildPredicate(filter, cb, root));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private Predicate buildPredicate(FilterRequest filter, CriteriaBuilder cb, Root<Ticket> root) {
        Predicate result = getOperationBuilder(filter.getFirstFilter(), cb, root);

        if (filter.getChildren() == null || filter.getChildren().isEmpty() || filter.getRelation() == FilterRelation.NULL) {
            return result;
        }

        for (FilterRequest child : filter.getChildren()) {
            Predicate childPredicate = buildPredicate(child, cb, root);
            result = switch (filter.getRelation()) {
                case AND -> result = cb.and(result, childPredicate);
                case OR -> result = cb.or(result, childPredicate);
                default -> result;
            };
        }
        return result;
    }

    private Predicate getOperationBuilder(FilterItemRequest filterItem, CriteriaBuilder cb, Root<Ticket> root) {
        String field = filterItem.getField();
        if ("createdAt".equals(field)) {
            return buildDatePredicate(filterItem, cb, root);
        }

        return switch (field) {
            case "priority", "priorityName" ->
                    buildStringPredicate(filterItem, cb, root.get("priority"), root.get("priority").get("priority"));
            case "category", "categoryName" ->
                    buildStringPredicate(filterItem, cb, root.get("category"), root.get("category").get("name"));
            case "status", "statusName" ->
                    buildStringPredicate(filterItem, cb, root.get("status"), root.get("status").get("status"));
            case "requesterEmail" ->
                    buildStringPredicate(filterItem, cb, root.get("requesterUser"), root.get("requesterUser").get("email"));
            case "title" -> buildStringPredicate(filterItem, cb, root.get("title"), root.get("title"));
            case "description" ->
                    buildStringPredicate(filterItem, cb, root.get("description"), root.get("description"));
            default -> throw new IllegalArgumentException("Unsupported filter field: " + field);
        };
    }

    private Predicate buildStringPredicate(
            FilterItemRequest filterItem,
            CriteriaBuilder cb,
            Path<?> nullCheckPath,
            Path<String> stringPath
    ) {
        FilterOperation op = filterItem.getOperation();
        if (op == FilterOperation.IS_NULL) {
            return cb.isNull(nullCheckPath);
        }
        if (op == FilterOperation.IS_NOT_NULL) {
            return cb.isNotNull(nullCheckPath);
        }

        String normalized = filterItem.getValue() == null
                ? ""
                : filterItem.getValue().toString().trim().toLowerCase();

        return switch (op) {
            case EQUAL -> cb.equal(cb.lower(stringPath), normalized);
            case NOT_EQUAL -> cb.notEqual(cb.lower(stringPath), normalized);
            case CONTAINS -> cb.like(cb.lower(stringPath), "%" + normalized + "%");
            case GREATER_THAN, SMALLER_THAN, IN ->
                    throw new IllegalArgumentException("Operation " + op + " is not supported for field " + filterItem.getField());
            default -> throw new IllegalArgumentException("Unsupported operation: " + op);
        };
    }

    private Predicate buildDatePredicate(FilterItemRequest filterItem, CriteriaBuilder cb, Root<Ticket> root) {
        Path<LocalDateTime> datePath = root.get("createdAt");
        FilterOperation op = filterItem.getOperation();

        if (op == FilterOperation.IS_NULL) {
            return cb.isNull(datePath);
        }
        if (op == FilterOperation.IS_NOT_NULL) {
            return cb.isNotNull(datePath);
        }
        if (op != FilterOperation.EQUAL
                && op != FilterOperation.NOT_EQUAL
                && op != FilterOperation.GREATER_THAN
                && op != FilterOperation.SMALLER_THAN) {
            throw new IllegalArgumentException("Operation " + op + " is not supported for createdAt");
        }

        String raw = filterItem.getValue() == null ? "" : filterItem.getValue().toString().trim();
        if (raw.isEmpty()) {
            throw new IllegalArgumentException("Date value is required for createdAt");
        }

        LocalDate dateOnly;
        try {
            dateOnly = LocalDate.parse(raw);
        } catch (DateTimeParseException ignored) {
            dateOnly = null;
        }
        if (dateOnly != null) {
            LocalDateTime startOfDay = dateOnly.atStartOfDay();
            LocalDateTime nextDayStart = dateOnly.plusDays(1).atStartOfDay();
            return switch (op) {
                case EQUAL -> cb.and(
                        cb.greaterThanOrEqualTo(datePath, startOfDay),
                        cb.lessThan(datePath, nextDayStart)
                );
                case NOT_EQUAL -> cb.or(
                        cb.lessThan(datePath, startOfDay),
                        cb.greaterThanOrEqualTo(datePath, nextDayStart)
                );
                case GREATER_THAN -> cb.greaterThanOrEqualTo(datePath, nextDayStart);
                case SMALLER_THAN -> cb.lessThan(datePath, startOfDay);
                default -> throw new IllegalArgumentException("Operation " + op + " is not supported for createdAt");
            };
        }

        LocalDateTime dateTime = parseDateTime(raw);
        return switch (op) {
            case EQUAL -> cb.equal(datePath, dateTime);
            case NOT_EQUAL -> cb.notEqual(datePath, dateTime);
            case GREATER_THAN -> cb.greaterThan(datePath, dateTime);
            case SMALLER_THAN -> cb.lessThan(datePath, dateTime);
            default -> throw new IllegalArgumentException("Operation " + op + " is not supported for createdAt");
        };
    }

    private LocalDateTime parseDateTime(String raw) {
        try {
            return LocalDateTime.parse(raw);
        } catch (DateTimeParseException ignored) {
        }
        try {
            return OffsetDateTime.parse(raw).toLocalDateTime();
        } catch (DateTimeParseException ignored) {
        }
        try {
            return Instant.parse(raw).atZone(ZoneId.systemDefault()).toLocalDateTime();
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException("Invalid date format for createdAt: " + raw);
        }
    }


    private User resolveRequesterUser(CreateTicketRequest request) {
        if (request.getRequesterUserId() != null) {
            return userRepository.findById(request.getRequesterUserId())
                    .orElseThrow(() ->
                            new ResourceNotFoundException("Requester user not found"));
        }

        String email = request.getRequesterEmail().trim();
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Requester user not found. Please sign up first."));
    }

    private TaskStatus getDefaultStatus() {
        return statusRepository.findByStatus(DEFAULT_STATUS)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Default status not found"));
    }

    public SavedView createView(FilterViewRequest request) {
        User user = userRepository.findByEmailIgnoreCase(request.getUserEmail()).orElseThrow(() -> new ResourceNotFoundException("Requester user not found. Please sign up first."));
        SavedView build = SavedView.builder()
                .name(request.getName().trim())
                .config(request.getFilters())
                .user(user)
                .build();
        return savedViewsRepository.save(build);
    }

    public List<SavedView> getSavedViews() {
        return savedViewsRepository.findAll();
    }

    public SavedView editView(FilterViewRequest request, Long viewId) {
        SavedView old = savedViewsRepository.findById(viewId).orElseThrow(
                () -> new ResourceNotFoundException("View not found")
        );
        SavedView newView = SavedView.builder()
                .id(old.getId())
                .name(request.getName() != null ? request.getName().trim() : old.getName())
                .config(request.getFilters())
                .user(userRepository.findByEmailIgnoreCase(request.getUserEmail()).orElseThrow(() -> new ResourceNotFoundException("Requester user not found. Please sign up first.")))
                .build();
        return savedViewsRepository.save(newView);
    }

    public void deleteView(Long viewId) {
        SavedView old = savedViewsRepository.findById(viewId).orElseThrow(
                () -> new ResourceNotFoundException("View not found")
        );
        savedViewsRepository.delete(old);
    }


    private TicketResponse mapToResponse(Ticket ticket) {

        return TicketResponse.builder()
                .id(ticket.getId())
                .title(ticket.getTitle())
                .description(ticket.getDescription())
                .requesterUserId(ticket.getRequesterUser().getId())
                .requesterEmail(ticket.getRequesterUser().getEmail())
                .priorityId(ticket.getPriority().getId())
                .priorityName(ticket.getPriority().getPriority())
                .createdAt(ticket.getCreatedAt())
                .categoryId(ticket.getCategory().getId())
                .categoryName(ticket.getCategory().getName())
                .statusId(ticket.getStatus().getId())
                .statusName(ticket.getStatus().getStatus())
                .build();
    }


}
