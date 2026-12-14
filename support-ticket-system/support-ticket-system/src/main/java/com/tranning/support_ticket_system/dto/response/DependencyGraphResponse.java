package com.tranning.support_ticket_system.dto.response;

import java.util.Map;
import java.util.Set;

public record DependencyGraphResponse(
        Map<Long, Set<Long>> edges,
        Map<Long, TicketNodeInfo> nodes
) {}