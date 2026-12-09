package com.tranning.support_ticket_system.dto.request;

import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateTicketRequest {
    @NotBlank(message = "Title is required")
    @Size(min = 3, max = 100,
            message = "Title must be between 3 and 100 characters")
    private String title;

    @NotBlank(message = "Description is required")
    @Size(min = 10, max = 1000,
            message = "Description must be between 10 and 1000 characters")
    private String description;

    @Positive(message = "Requester user ID must be positive")
    private Long requesterUserId;

    @Email(message = "invalid email")
    @Pattern(
            regexp = "^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$",
            message = "Email must have a valid domain extension"
    )
    private String requesterEmail;

    @NotNull(message = "Priority is required")
    @Positive(message = "Priority ID must be positive")
    private Long priorityId;

    @NotNull(message = "Category is required")
    @Positive(message = "Category ID must be positive")
    private Long categoryId;

    @AssertTrue(message = "Requester user is required")
    public boolean isRequesterPresent() {
        return requesterUserId != null || (requesterEmail != null && !requesterEmail.isBlank());
    }
}
