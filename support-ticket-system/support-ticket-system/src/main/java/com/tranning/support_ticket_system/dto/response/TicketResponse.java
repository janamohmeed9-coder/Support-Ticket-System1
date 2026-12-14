package com.tranning.support_ticket_system.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TicketResponse {

    private Long id;
    private String title;
    private String description;
    private Long requesterUserId;
    private String requesterEmail;
    private Long priorityId;
    private String priorityName;
    private LocalDateTime createdAt;
    private Long categoryId;
    private String categoryName;
    private Long statusId;
    private String statusName;
}
