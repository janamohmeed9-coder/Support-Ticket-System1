package com.tranning.support_ticket_system.repository;

import com.tranning.support_ticket_system.entity.TaskStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface StatusRepository extends JpaRepository<TaskStatus, Long> {

    Optional<TaskStatus> findByStatus(String status);

    boolean existsByStatus(String status);
}
