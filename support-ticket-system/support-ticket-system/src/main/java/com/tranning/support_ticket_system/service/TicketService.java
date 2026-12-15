package com.tranning.support_ticket_system.service;

import com.tranning.support_ticket_system.dto.request.*;
import com.tranning.support_ticket_system.dto.response.TicketResponse;
import com.tranning.support_ticket_system.entity.TaskCategory;
import com.tranning.support_ticket_system.entity.TaskPriority;
import com.tranning.support_ticket_system.entity.TaskStatus;
import com.tranning.support_ticket_system.entity.Ticket;
import com.tranning.support_ticket_system.entity.User;
import com.tranning.support_ticket_system.exception.ResourceNotFoundException;
import com.tranning.support_ticket_system.repository.CategoryRepository;
import com.tranning.support_ticket_system.repository.PriorityRepository;
import com.tranning.support_ticket_system.repository.StatusRepository;
import com.tranning.support_ticket_system.repository.TicketRepository;
import com.tranning.support_ticket_system.repository.UserRepository;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import lombok.RequiredArgsConstructor;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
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

    public List<Ticket> findByFilter(List<FilterRequest> req) {
        Specification<Ticket> ticketsByCustomFilter = getFilterSpecification(req);
        System.out.println(ticketsByCustomFilter);
        return ticketRepository.findAll(ticketsByCustomFilter);
    }

    public Specification<Ticket> getFilterSpecification(List<FilterRequest> req) {
        return (root, query, cb) -> {
            for (FilterRequest filter : req) {
                FilterItemRequest filterItem = filter.getFirstFilter();
                Predicate rightHandTerm = getOperationBuilder(filterItem, cb, root);
                if (filter.getChildren() != null && !filter.getChildren().isEmpty()&& filter.getRelation() != FilterRelation.NULL) {
                    List<Predicate> childrenPredicates = new ArrayList<>();
                    getChildrenPredicate(childrenPredicates, filter.getChildren(), cb, root);
                    for (Predicate p: childrenPredicates){
                        switch (filter.getRelation()){
                            case AND -> {
                                return cb.and(rightHandTerm, p);
                            }
                            case OR -> {
                                return cb.or(rightHandTerm, p);
                            }
                        }
                    }
                }
                return rightHandTerm;
            }
            return null;
        };
    }

    private void getChildrenPredicate(List<Predicate> predicates, List<FilterRequest> filters, CriteriaBuilder cb, Root<Ticket> root){
        for (FilterRequest filter: filters){
            predicates.add(getOperationBuilder(filter.getFirstFilter(), cb , root));
            if (filter.getChildren() != null && !filter.getChildren().isEmpty()){
                getChildrenPredicate(predicates, filter.getChildren(), cb, root);
            }
        }
    }

    private Predicate getOperationBuilder(FilterItemRequest filterItem, CriteriaBuilder cb, Root<Ticket> root) {
        if (filterItem.getField().equals("requesterEmail")) {
            User user = userRepository.findByEmailIgnoreCase((String) filterItem.getValue()).orElseThrow(() -> new ResourceNotFoundException("email " + filterItem.getValue() + " is not found"));
            filterItem.setField("requesterUser");
            filterItem.setValue(user);
        }
//        switch (filterItem.getField()){
//            case "requesterEmail" -> {
//                User user = userRepository.findByEmailIgnoreCase((String) filterItem.getValue()).orElseThrow(() -> new ResourceNotFoundException("email " + filterItem.getValue() + " is not found"));
//                filterItem.setField("requesterUser");
//                filterItem.setValue(user);
//            }
//            case
//        }
        return switch (filterItem.getOperation()) {
            case EQUAL -> cb.equal(root.get(filterItem.getField()), filterItem.getValue());

            case NOT_EQUAL -> cb.notEqual(root.get(filterItem.getField()), filterItem.getValue());

            case IS_NULL -> cb.isNull(root.get(filterItem.getField()));

            case IS_NOT_NULL -> cb.isNotNull(root.get(filterItem.getField()));

            case GREATER_THAN ->
                    cb.greaterThan(root.get(filterItem.getField()).as(LocalDateTime.class), (LocalDateTime) filterItem.getValue());

            case SMALLER_THAN ->
                    cb.lessThan(root.get(filterItem.getField()).as(LocalDateTime.class), (LocalDateTime) filterItem.getValue());

            case CONTAINS -> cb.like(root.get(filterItem.getField()), "%" + filterItem.getValue() + "%");

            case IN -> throw new UnsupportedOperationException();

            default -> throw new UnsupportedOperationException();
        };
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
