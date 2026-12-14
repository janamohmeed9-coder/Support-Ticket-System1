package com.tranning.support_ticket_system.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "ticket_dependencies",
        uniqueConstraints = @UniqueConstraint(columnNames = {"ticket_id", "blocked_ticket_id"})
)
public class TicketDependencies {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "blocked_ticket_id" , nullable = false)
    private Ticket blockedTicket;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ticket_id" ,nullable = false)
    private Ticket ticket;


}
