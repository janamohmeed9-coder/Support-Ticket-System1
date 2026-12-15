package com.tranning.support_ticket_system.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class FilterViewRequest {
    @Email(message = "invalid email")
    @Pattern(
            regexp = "^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$",
            message = "Email must have a valid domain extension"
    )
    private String userEmail;

    @NotBlank(message = "View name is required")
    @Size(max = 100, message = "View name must be at most 100 characters")
    private String name;

    @NotNull(message = "filters can't be null")
    @NotEmpty(message = "filters can't be empty")
    private List<FilterRequest> filters;
}
