
package com.tranning.support_ticket_system.service;

import com.tranning.support_ticket_system.dto.request.CreateTicketRequest;
import com.tranning.support_ticket_system.dto.response.TicketResponse;
import com.tranning.support_ticket_system.entity.Category;
import com.tranning.support_ticket_system.entity.Tag;
import com.tranning.support_ticket_system.entity.Ticket;
import com.tranning.support_ticket_system.exception.ResourceNotFoundException;
import com.tranning.support_ticket_system.repository.CategoryRepository;
import com.tranning.support_ticket_system.repository.TagRepository;
import com.tranning.support_ticket_system.repository.TicketRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class TicketService {

    private final TicketRepository ticketRepository;
    private final CategoryRepository categoryRepository;
    private final TagRepository tagRepository;

    public TicketService(
            TicketRepository ticketRepository,
            CategoryRepository categoryRepository,
            TagRepository tagRepository) {

        this.ticketRepository = ticketRepository;
        this.categoryRepository = categoryRepository;
        this.tagRepository = tagRepository;
    }

    // CREATE
    @Transactional
    public TicketResponse createTicket(CreateTicketRequest request) {

        Category category = categoryRepository
                .findById(request.getCategoryId())
                .orElseThrow(() ->
                        new ResourceNotFoundException("Category not found"));

        List<Tag> tags = getTags(request.getTagIds());

        Ticket ticket = new Ticket(
                request.getTitle(),
                request.getDescription(),
                request.getRequesterEmail(),
                request.getPriority(),
                LocalDateTime.now(),
                category
        );

        ticket.setTags(tags);

        Ticket savedTicket = ticketRepository.save(ticket);

        return mapToResponse(savedTicket);
    }

    // READ
    public List<TicketResponse> getAllTickets() {

        return ticketRepository.findAllWithTags()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // UPDATE
    @Transactional
    public TicketResponse updateTicket(Long id, CreateTicketRequest request) {

        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Ticket not found"));

        Category category = categoryRepository
                .findById(request.getCategoryId())
                .orElseThrow(() ->
                        new ResourceNotFoundException("Category not found"));

        List<Tag> tags = getTags(request.getTagIds());

        ticket.setTitle(request.getTitle());
        ticket.setDescription(request.getDescription());
        ticket.setRequesterEmail(request.getRequesterEmail());
        ticket.setPriority(request.getPriority());
        ticket.setCategory(category);
        ticket.setTags(tags);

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

    // GET TAGS
    private List<Tag> getTags(List<Long> tagIds) {

        if (tagIds == null || tagIds.isEmpty()) {
            return new ArrayList<>();
        }

        List<Tag> tags = tagRepository.findAllById(tagIds);

        if (tags.size() != tagIds.stream().distinct().count()) {
            throw new ResourceNotFoundException("One or more tags not found");
        }

        return tags;
    }


    private TicketResponse mapToResponse(Ticket ticket) {

        TicketResponse response = new TicketResponse();

        response.setId(ticket.getId());
        response.setTitle(ticket.getTitle());
        response.setDescription(ticket.getDescription());
        response.setRequesterEmail(ticket.getRequesterEmail());
        response.setPriority(ticket.getPriority());
        response.setCreatedAt(ticket.getCreatedAt());
        response.setCategoryId(ticket.getCategory().getId());
        response.setCategoryName(ticket.getCategory().getName());

        response.setTags(
                ticket.getTags()
                        .stream()
                        .map(Tag::getName)
                        .toList()
        );

        return response;
    }



    public TicketResponse getTicketById(Long id) {

        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Ticket not found"));

        return mapToResponse(ticket);
    }

}
