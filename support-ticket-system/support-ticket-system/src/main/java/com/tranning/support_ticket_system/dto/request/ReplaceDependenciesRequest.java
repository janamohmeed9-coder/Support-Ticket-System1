package com.tranning.support_ticket_system.dto.request;

import jakarta.validation.constraints.NotNull;
import java.util.Set;

public record ReplaceDependenciesRequest(@NotNull Set<Long> blockedTicketIds) {}