package com.tranning.support_ticket_system.repository;

import com.tranning.support_ticket_system.dto.request.DependencyPair;
import com.tranning.support_ticket_system.dto.response.DependencyResponce;
import com.tranning.support_ticket_system.entity.TicketDependencies;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface DependenciesRepo extends JpaRepository<TicketDependencies, Long> {
    @Query("select new com.tranning.support_ticket_system.dto.request.DependencyPair(" +
            "d.ticket.id, d.blockedTicket.id) from TicketDependencies d")
    List<DependencyPair> findAllPairs();

    @Modifying
    @Query("delete from TicketDependencies d " +
            "where d.ticket.id = :ticketId and d.blockedTicket.id = :blockedTicketId")
    void deleteByTicketIdAndBlockedTicketId(@Param("ticketId") Long ticketId,
                                           @Param("blockedTicketId") Long blockedTicketId);
    @Query(value = """
        WITH RECURSIVE reachable AS (
            SELECT ticket_id, blocked_ticket_id
            FROM ticket_dependencies
            WHERE ticket_id = :startId

            UNION ALL

            SELECT d.ticket_id, d.blocked_ticket_id
            FROM ticket_dependencies d
            JOIN reachable r ON d.ticket_id = r.blocked_ticket_id
        )
        SELECT ticket_id AS ticketId, blocked_ticket_id AS blockedTicketId
        FROM reachable
        """, nativeQuery = true)
    List<DependencyEdgeView> findReachableEdges(@Param("startId") Long startId);


    @Query("select d.blockedTicket.id from TicketDependencies d where d.ticket.id = :ticketId")
    List<Long> findBlockedIdsByTicketId(@Param("ticketId") Long ticketId);
    @Modifying
    @Query("delete from TicketDependencies d " +
            "where d.ticket.id = :ticketId or d.blockedTicket.id = :ticketId")
    void deleteAllByTicketId(@Param("ticketId") Long ticketId);
}
