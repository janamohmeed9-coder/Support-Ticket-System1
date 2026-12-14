package com.tranning.support_ticket_system.repository;

import com.tranning.support_ticket_system.entity.TaskPriority;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PriorityRepository extends JpaRepository<TaskPriority, Long> {

    Optional<TaskPriority> findByPriority(String priority);

    boolean existsByPriority(String priority);
}
