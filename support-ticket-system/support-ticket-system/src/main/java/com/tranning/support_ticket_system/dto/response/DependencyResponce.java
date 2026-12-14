package com.tranning.support_ticket_system.dto.response;


public record DependencyResponce(
        Long id,
        Long ticketId,
        Long blockedTicketId) {
}
