package com.tranning.support_ticket_system.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record DependencyPair(
        @NotNull @Positive Long ticketId,
        @NotNull @Positive Long blockedTicketId
) {}