package com.tranning.support_ticket_system.config;

import com.tranning.support_ticket_system.entity.Category;
import com.tranning.support_ticket_system.entity.Tag;
import com.tranning.support_ticket_system.repository.CategoryRepository;
import com.tranning.support_ticket_system.repository.TagRepository;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner initializeData(
            CategoryRepository categoryRepository,
            TagRepository tagRepository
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
                    categoryRepository.save(new Category(name));
                }
            }

            // Initialize Tags
            List<String> tags = List.of(
                    "Frontend",
                    "Backend",
                    "Database",
                    "UI",
                    "Performance"
            );

            for (String name : tags) {
                if (!tagRepository.existsByName(name)) {
                    tagRepository.save(new Tag(name));
                }
            }
        };
    }
}