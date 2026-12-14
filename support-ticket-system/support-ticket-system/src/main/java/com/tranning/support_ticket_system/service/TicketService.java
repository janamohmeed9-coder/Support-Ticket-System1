package com.tranning.support_ticket_system.service;

import com.tranning.support_ticket_system.dto.request.CreateTicketRequest;
import com.tranning.support_ticket_system.dto.response.TicketResponse;
import com.tranning.support_ticket_system.entity.TaskCategory;
import com.tranning.support_ticket_system.entity.TaskPriority;
import com.tranning.support_ticket_system.entity.TaskStatus;
import com.tranning.support_ticket_system.entity.Ticket;
import com.tranning.support_ticket_system.entity.User;
import com.tranning.support_ticket_system.exception.ResourceNotFoundException;
import com.tranning.support_ticket_system.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TicketService {

    private static final String DEFAULT_STATUS = "OPEN";

    private final TicketRepository ticketRepository;
    private final CategoryRepository categoryRepository;
    private final PriorityRepository priorityRepository;
    private final UserRepository userRepository;
    private final DependenciesRepo dependenciesRepo;
    private final StatusRepository statusRepository;

    @Transactional
    public TicketResponse createTicket(CreateTicketRequest request, String requesterEmail) {

        TaskCategory category = categoryRepository
                .findById(request.getCategoryId())
                .orElseThrow(() ->
                        new ResourceNotFoundException("Category not found"));

        TaskPriority priority = priorityRepository
                .findById(request.getPriorityId())
                .orElseThrow(() ->
                        new ResourceNotFoundException("Priority not found"));

        User requesterUser = resolveRequesterUser(requesterEmail);
        TaskStatus defaultStatus = getDefaultStatus();

        Ticket ticket = new Ticket();
        ticket.setTitle(request.getTitle());
        ticket.setDescription(request.getDescription());
        ticket.setRequesterUser(requesterUser);
        ticket.setPriority(priority);
        ticket.setStatus(defaultStatus);
        ticket.setCreatedAt(LocalDateTime.now());
        ticket.setCategory(category);

        return mapToResponse(ticketRepository.save(ticket));
    }

    @Transactional(readOnly = true)
    public List<TicketResponse> getAllTickets() {

        return ticketRepository.findAllWithDetails()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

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

        ticket.setTitle(request.getTitle());
        ticket.setDescription(request.getDescription());
        ticket.setPriority(priority);
        ticket.setCategory(category);
        if (ticket.getStatus() == null) {
            ticket.setStatus(getDefaultStatus());
        }

        return mapToResponse(ticketRepository.save(ticket));
    }

    @Transactional
    public void deleteTicket(Long id) {

        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Ticket not found"));
        dependenciesRepo.deleteAllByTicketId(id);
        ticketRepository.delete(ticket);
    }

    @Transactional(readOnly = true)
    public TicketResponse getTicketById(Long id) {

        Ticket ticket = ticketRepository.findByIdWithDetails(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Ticket not found"));

        return mapToResponse(ticket);
    }

    private User resolveRequesterUser(String email) {
        return userRepository.findByEmailIgnoreCase(email.trim())
                .orElseThrow(() ->
                        new ResourceNotFoundException("Requester user not found"));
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
