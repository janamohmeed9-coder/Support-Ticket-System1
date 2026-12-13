import { Component, OnInit, ChangeDetectorRef, signal, model, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';

import { Ticket as TicketModel } from '../../../../core/models/ticket.model';
import { GridFilterModel } from '../../../../core/models/filter-model';
import { Ticket as TicketService } from '../../../../core/services/ticket';
import { SearchComponent } from './components/search-component/search-component';
import { FilterComponent } from './components/filter-component/filter-component';
import { SecondaryButton } from '../../../../core/components/secondary-button/secondary-button';


@Component({
  selector: 'app-ticket-list',
  standalone: true,
  imports: [CommonModule, RouterLink, SearchComponent, FilterComponent, SecondaryButton],
  templateUrl: './ticket-list.html',
  styleUrl: './ticket-list.css',
})
export class TicketList implements OnInit {
  tickets: TicketModel[] = [];
  loading = true;
  errorMessage = '';
  text = signal<string>('');
  activeFilters = signal<GridFilterModel[]>([]);
  isFilterOpen = model(false);
  filterController = viewChild(FilterComponent);

  handleOpenFilterPanel(){
    this.isFilterOpen.update(old => !old);
  }

  handleApplyFilters(filters: GridFilterModel[]): void {
    this.activeFilters.set(filters);
    console.log('Applied filter model for backend:', filters);
  }

  handleSearch(text: string) {
    this.loading = true;
    this.text.set(text);
    this.ticketService.getTicketContaining(text).subscribe({
      next: (res) => {
        this.tickets = res;
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('TICKETS ERROR:', err);
        this.errorMessage = 'Unable to load tickets. Please try again.';
        this.loading = false;
        this.cdr.markForCheck();
      },
    });
  }

  constructor(
    private ticketService: TicketService,
    private cdr: ChangeDetectorRef,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.loadTickets();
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
        this.errorMessage = 'Unable to delete ticket. Please try again.';
        this.cdr.markForCheck();
      },
    });
  }

  protected handleGetMyTickets() {
    if (this.filterController()){
      this.filterController()?.addGetMyTicketFilter();
    }
  }
}
