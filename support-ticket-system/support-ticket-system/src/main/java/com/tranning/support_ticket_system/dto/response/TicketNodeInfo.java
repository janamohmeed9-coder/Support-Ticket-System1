package com.tranning.support_ticket_system.dto.response;

public record TicketNodeInfo(
        Long id,
        String title,
        String priority
) {}