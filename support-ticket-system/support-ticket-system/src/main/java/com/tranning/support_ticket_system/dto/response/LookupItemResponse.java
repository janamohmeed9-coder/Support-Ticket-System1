package com.tranning.support_ticket_system.dto.response;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LookupItemResponse {

    private Long id;
    private String name;
}
