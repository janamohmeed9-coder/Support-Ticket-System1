package com.tranning.support_ticket_system.config;

import com.tranning.support_ticket_system.entity.TaskCategory;
import com.tranning.support_ticket_system.entity.TaskPriority;
import com.tranning.support_ticket_system.entity.TaskStatus;
import com.tranning.support_ticket_system.repository.CategoryRepository;
import com.tranning.support_ticket_system.repository.PriorityRepository;
import com.tranning.support_ticket_system.repository.StatusRepository;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner initializeData(
            CategoryRepository categoryRepository,
            PriorityRepository priorityRepository,
            StatusRepository statusRepository
    ) {
        return args -> {

            // Initialize Categories
            List<String> categories = List.of(
                    "BUG",
                    "ENHANCEMENT",
                    "SECURITY"
            );

            for (String name : categories) {
                if (!categoryRepository.existsByName(name)) {
                    categoryRepository.save(new TaskCategory(name));
                }
            }

            // Initialize Priorities
            List<String> priorities = List.of(
                    "LOW",
                    "MEDIUM",
                    "HIGH"
            );

            for (String priority : priorities) {
                if (!priorityRepository.existsByPriority(priority)) {
                    priorityRepository.save(new TaskPriority(priority));
                }
            }

            // Initialize Statuses
            List<String> statuses = List.of(
                    "OPEN",
                    "IN_PROGRESS",
                    "RESOLVED",
                    "CLOSED"
            );

            for (String status : statuses) {
                if (!statusRepository.existsByStatus(status)) {
                    statusRepository.save(new TaskStatus(status));
                }
            }
        };
    }
}
