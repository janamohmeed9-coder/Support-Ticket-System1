package com.tranning.support_ticket_system.controllers;

import com.tranning.support_ticket_system.dto.response.LookupItemResponse;
import com.tranning.support_ticket_system.entity.TaskPriority;
import com.tranning.support_ticket_system.repository.PriorityRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/priorities")
@RequiredArgsConstructor
public class PriorityController {

    private final PriorityRepository priorityRepository;

    @GetMapping
    public List<LookupItemResponse> getAllPriorities() {
        return priorityRepository.findAll(Sort.by(Sort.Direction.ASC, "id"))
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private LookupItemResponse toResponse(TaskPriority priority) {
        return new LookupItemResponse(priority.getId(), priority.getPriority());
    }
}
