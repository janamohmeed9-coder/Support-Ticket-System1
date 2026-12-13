package com.tranning.support_ticket_system.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FilterItemRequest {

    @NotBlank(message = "Field is required")
    private String field;

    @NotNull(message = "Operation is required")
    private FilterOperation operation;

    private Object value;
}
