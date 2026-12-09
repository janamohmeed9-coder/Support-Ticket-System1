package com.tranning.support_ticket_system.repository;

import com.tranning.support_ticket_system.entity.Ticket;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface TicketRepository extends JpaRepository<Ticket, Long> {

    @Query("SELECT DISTINCT t FROM Ticket t " +
            "LEFT JOIN FETCH t.tags " +
            "LEFT JOIN FETCH t.category")
    List<Ticket> findAllWithTags();


    @Query("SELECT DISTINCT t FROM Ticket t " +
            "LEFT JOIN FETCH t.tags " +
            "LEFT JOIN FETCH t.category " +
            "ORDER BY t.createdAt DESC")
    List<Ticket> findAllWithTagsOrdered();

}