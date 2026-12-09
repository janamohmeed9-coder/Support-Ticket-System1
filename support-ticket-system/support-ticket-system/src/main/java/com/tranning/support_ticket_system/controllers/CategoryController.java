package com.tranning.support_ticket_system.controllers;

import com.tranning.support_ticket_system.dto.response.LookupItemResponse;
import com.tranning.support_ticket_system.entity.TaskCategory;
import com.tranning.support_ticket_system.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
@RequiredArgsConstructor
public class CategoryController {

    private final CategoryRepository categoryRepository;

    @GetMapping
    public List<LookupItemResponse> getAllCategories() {
        return categoryRepository.findAll(Sort.by(Sort.Direction.ASC, "id"))
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private LookupItemResponse toResponse(TaskCategory category) {
        return new LookupItemResponse(category.getId(), category.getName());
    }
}
