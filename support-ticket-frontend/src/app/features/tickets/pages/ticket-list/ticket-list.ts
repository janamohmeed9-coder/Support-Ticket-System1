import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';

import { Ticket as TicketModel } from '../../../../core/models/ticket.model';
import { Ticket as TicketService } from '../../../../core/services/ticket';

export type PriorityFilter = 'ALL' | 'HIGH' | 'MEDIUM' | 'LOW';

@Component({
  selector: 'app-ticket-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './ticket-list.html',
  styleUrl: './ticket-list.css'
})
export class TicketList implements OnInit {

  tickets: TicketModel[] = [];
  selectedPriority: PriorityFilter = 'ALL';
  readonly priorityOptions: PriorityFilter[] = ['ALL', 'HIGH', 'MEDIUM', 'LOW'];
  loading = true;
  errorMessage = '';

  constructor(
    private ticketService: TicketService,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadTickets();
  }

  get filteredTickets(): TicketModel[] {
    if (this.selectedPriority === 'ALL') {
      return this.tickets;
    }
    return this.tickets.filter(
      ticket => ticket.priorityName === this.selectedPriority
    );
  }

  setPriorityFilter(priority: PriorityFilter): void {
    this.selectedPriority = priority;
    this.cdr.markForCheck();
  }

  loadTickets(): void {
    this.loading = true;
    this.errorMessage = '';

    this.ticketService.getAllTickets().subscribe({
      next: (data) => {
        this.tickets = data;
        this.loading = false;
        this.cdr.markForCheck();
      },

      error: (error: any) => {
        console.error('TICKETS ERROR:', error);
        this.errorMessage = 'Unable to load tickets. Please try again.';
        this.loading = false;
        this.cdr.markForCheck();
      }
    });
  }

  countByPriority(priority: string): number {
    return this.tickets.filter(
      ticket => ticket.priorityName === priority
    ).length;
  }

  editTicket(id: number): void {
    this.router.navigate(['/tickets', id, 'edit']);
  }

  deleteTicket(id: number): void {
    const confirmed = window.confirm(
      'Are you sure you want to delete this ticket?'
    );

    if (!confirmed) {
      return;
    }

    this.ticketService.deleteTicket(id).subscribe({
      next: () => {
        this.tickets = this.tickets.filter(
          ticket => ticket.id !== id
        );

        this.cdr.markForCheck();
      },

      error: (error: any) => {
        console.error('DELETE ERROR:', error);
        this.errorMessage = 'Unable to delete ticket. Please try again.';
        this.cdr.markForCheck();
      }
    });
  }
}
