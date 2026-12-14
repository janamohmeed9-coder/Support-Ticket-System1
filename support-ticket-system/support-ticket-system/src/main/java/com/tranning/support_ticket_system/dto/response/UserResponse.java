package com.tranning.support_ticket_system.dto.response;

import java.util.UUID;

public record UserResponse(
        Long id,
        String email
) {
}
