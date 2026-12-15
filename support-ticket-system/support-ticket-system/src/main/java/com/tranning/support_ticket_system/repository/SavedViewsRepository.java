package com.tranning.support_ticket_system.repository;

import com.tranning.support_ticket_system.entity.SavedView;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SavedViewsRepository extends JpaRepository<SavedView, Long> {
}
