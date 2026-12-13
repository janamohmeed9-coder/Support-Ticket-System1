package com.tranning.support_ticket_system.dto.request;

import com.fasterxml.jackson.annotation.JsonCreator;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@NoArgsConstructor(onConstructor_ = @JsonCreator)
@AllArgsConstructor
@Builder
public class FilterRequest {

    private String id;

    @NotNull(message = "First filter is required")
    @Valid
    private FilterItemRequest firstFilter;

    @NotNull(message = "Relation is required")
    @Builder.Default
    private FilterRelation relation = FilterRelation.NULL;

    @NotNull(message = "Children list is required")
    @Builder.Default
    private List<@Valid FilterRequest> children = new ArrayList<>();
}
