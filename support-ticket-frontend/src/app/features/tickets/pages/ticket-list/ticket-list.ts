import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { CheckboxModule } from 'primeng/checkbox';
import { ButtonModule } from 'primeng/button';
import { Ticket as TicketModel } from '../../../../core/models/ticket.model';
import { Ticket as TicketService } from '../../../../core/services/ticket';
import { DependencyService } from '../../../../core/services/DependencyService';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';


export type PriorityFilter = 'ALL' | 'HIGH' | 'MEDIUM' | 'LOW';

@Component({
  selector: 'app-ticket-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    FormsModule,
    DialogModule,
    CheckboxModule,
    ButtonModule,
    ToastModule,
  ],
  providers: [MessageService],
  templateUrl: './ticket-list.html',
  styleUrl: './ticket-list.css',
})
export class TicketList implements OnInit {
  tickets: TicketModel[] = [];
  selectedPriority: PriorityFilter = 'ALL';
  readonly priorityOptions: PriorityFilter[] = ['ALL', 'HIGH', 'MEDIUM', 'LOW'];
  loading = true;
  errorMessage = '';

  constructor(
    private ticketService: TicketService,
    private dependencyService: DependencyService,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.loadTickets();
  }

  get filteredTickets(): TicketModel[] {
    if (this.selectedPriority === 'ALL') {
      return this.tickets;
    }
    return this.tickets.filter((ticket) => ticket.priorityName === this.selectedPriority);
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
      },
    });
  }

  countByPriority(priority: string): number {
    return this.tickets.filter((ticket) => ticket.priorityName === priority).length;
  }

  editTicket(id: number): void {
    this.router.navigate(['/tickets', id, 'edit']);
  }

  deleteTicket(id: number): void {
    const confirmed = window.confirm('Are you sure you want to delete this ticket?');

    if (!confirmed) {
      return;
    }

    this.ticketService.deleteTicket(id).subscribe({
      next: () => {
        this.tickets = this.tickets.filter((ticket) => ticket.id !== id);

        this.cdr.markForCheck();
      },

      error: (error: any) => {
        console.error('DELETE ERROR:', error);
        this.messageService.add({
          severity: 'error',
          summary: 'Delete failed',
          detail: error?.error?.message ?? 'Unable to delete ticket. Please try again.',
        });
        this.cdr.markForCheck();
      },
    });
  }
  dialogVisible = false;
  dependencyTicket: TicketModel | null = null;
  selectedIds: number[] = [];
  dialogLoading = false;
  saving = false;
  dialogError = '';

  get dependencyOptions(): TicketModel[] {
    return this.tickets.filter((t) => t.id !== this.dependencyTicket?.id);
  }

  openDependencies(ticket: TicketModel): void {
    this.dependencyTicket = ticket;
    this.selectedIds = [];
    this.dialogError = '';
    this.dialogLoading = true;
    this.dialogVisible = true;

    this.dependencyService.getDirect(ticket.id).subscribe({
      next: (ids) => {
        this.selectedIds = ids;
        this.dialogLoading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('LOAD DEPENDENCIES ERROR:', err);
        this.dialogError = 'Unable to load dependencies.';
        this.dialogLoading = false;
        this.cdr.markForCheck();
      },
    });
  }

  saveDependencies(): void {
    if (!this.dependencyTicket) return;
    this.saving = true;

    this.dependencyService.save(this.dependencyTicket.id, this.selectedIds).subscribe({
      next: () => {
        this.saving = false;
        this.dialogVisible = false;
        this.messageService.add({
          severity: 'success',
          summary: 'Saved',
          detail: 'Dependencies updated successfully.',
        });
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('SAVE DEPENDENCIES ERROR:', err);
        this.saving = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Could not save',
          detail: err?.error?.message ?? 'Unable to save dependencies.',
          life: 6000,
        });
        this.cdr.markForCheck();
      },
    });
  }
  openTicket(id: number): void {
    this.router.navigate(['/tickets', id]);
  }
}

