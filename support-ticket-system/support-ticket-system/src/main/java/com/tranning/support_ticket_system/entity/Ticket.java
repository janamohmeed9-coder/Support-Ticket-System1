package com.tranning.support_ticket_system.entity;


import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

@Entity
@AllArgsConstructor
@NoArgsConstructor
@Setter
@Getter
@Table(name = "tickets")
public class Ticket {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "title", nullable = false)
    private String title;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @ManyToOne(optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User requesterUser;

    @ManyToOne(optional = false)
    @JoinColumn(name = "priority_id", nullable = false)
    private TaskPriority priority;

    @ManyToOne(optional = false)
    @JoinColumn(name = "status_id", nullable = false)
    private TaskStatus status;

    @Column(name = "created_at",nullable = false)
    private LocalDateTime createdAt;

    @ManyToOne(optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private TaskCategory category;

    @OneToMany(mappedBy = "ticket")
    private List<TicketDependencies> tickets;

    @OneToMany(mappedBy = "blockedTicket")
    private List<TicketDependencies> blockedTickets;

    @PrePersist
    public void beforeInsert(){
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }
}