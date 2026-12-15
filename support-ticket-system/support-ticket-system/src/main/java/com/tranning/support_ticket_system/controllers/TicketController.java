
package com.tranning.support_ticket_system.controllers;

import com.tranning.support_ticket_system.dto.request.CreateTicketRequest;
import com.tranning.support_ticket_system.dto.request.FilterRequest;
import com.tranning.support_ticket_system.dto.response.TicketResponse;
import com.tranning.support_ticket_system.entity.Ticket;
import com.tranning.support_ticket_system.repository.TicketRepository;
import com.tranning.support_ticket_system.service.TicketService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tickets")
@RequiredArgsConstructor
public class TicketController {

    private final TicketService ticketService;

    // GET ALL TICKETS
    @GetMapping
    public List<TicketResponse> getAllTickets(@RequestParam(required = false) String title) {
        if (title != null){
            return ticketService.findTicketsContaining(title);
        }
        return ticketService.getAllTickets();
    }


    @PostMapping("filter")
    public List<TicketResponse> getAllTickets(@RequestBody @Valid List<FilterRequest> req) {
        return ticketService.findByFilter(req);
    }

    // CREATE TICKET
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TicketResponse createTicket(
            @Valid @RequestBody CreateTicketRequest request) {

        return ticketService.createTicket(request);
    }


    @PutMapping("/{id}")
    public TicketResponse updateTicket(
            @PathVariable Long id,
            @Valid @RequestBody CreateTicketRequest request) {

        return ticketService.updateTicket(id, request);
    }


    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTicket(@PathVariable Long id) {

        ticketService.deleteTicket(id);
    }


    @GetMapping("/{id}")
    public TicketResponse getTicketById(@PathVariable Long id) {
        return ticketService.getTicketById(id);
    }


}
