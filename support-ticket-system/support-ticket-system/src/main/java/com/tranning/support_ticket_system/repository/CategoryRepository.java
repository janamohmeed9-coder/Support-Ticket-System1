package com.tranning.support_ticket_system.repository;

import com.tranning.support_ticket_system.entity.TaskCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CategoryRepository extends JpaRepository<TaskCategory,Long> {

    Optional<TaskCategory> findByName(String name);
    boolean existsByName(String name);
}
