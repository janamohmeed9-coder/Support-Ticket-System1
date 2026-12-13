package com.tranning.support_ticket_system.repository;

import com.tranning.support_ticket_system.entity.Ticket;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface TicketRepository extends JpaRepository<Ticket, Long>, JpaSpecificationExecutor<Ticket> {

    @Query("SELECT DISTINCT t FROM Ticket t LEFT JOIN FETCH t.category LEFT JOIN FETCH t.priority LEFT JOIN FETCH t.requesterUser LEFT JOIN FETCH t.status ORDER BY t.createdAt DESC")
    List<Ticket> findAllWithDetails();

    @Query("SELECT t FROM Ticket t LEFT JOIN FETCH t.category LEFT JOIN FETCH t.priority LEFT JOIN FETCH t.requesterUser LEFT JOIN FETCH t.status WHERE t.id = :id")
    Optional<Ticket> findByIdWithDetails(@Param("id") Long id);

    List<Ticket> findAllByTitleContainingIgnoreCase(String text);

}
