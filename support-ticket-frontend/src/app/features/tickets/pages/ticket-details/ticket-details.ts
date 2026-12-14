import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MessageModule } from 'primeng/message';
import { TreeNode } from 'primeng/api';
import { OrganizationChartModule } from 'primeng/organizationchart';
import { Ticket as TicketModel } from '../../../../core/models/ticket.model';
import { Ticket as TicketService } from '../../../../core/services/ticket';
import { DependencyGraphResponse } from '../../../../core/models/DependencyGraphResponse';
import { DependencyService } from '../../../../core/services/DependencyService';

@Component({
  selector: 'app-ticket-details',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    CardModule,
    ButtonModule,
    TagModule,
    ProgressSpinnerModule,
    OrganizationChartModule,
    MessageModule,
  ],
  templateUrl: './ticket-details.html',
  styleUrl: './ticket-details.css',
})
export class TicketDetails implements OnInit {
  ticket: TicketModel | null = null;
  loading = true;
  errorMessage = '';
  data: TreeNode[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private ticketService: TicketService,
    private cdr: ChangeDetectorRef,
    private dependencyService: DependencyService,
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    const id = Number(idParam);

    if (!idParam || Number.isNaN(id)) {
      this.errorMessage = 'Invalid ticket ID.';
      this.loading = false;
      this.cdr.markForCheck();
      return;
    }

    this.loadTicket(id);
    this.loadDiagram(id);
  }

  loadTicket(id: number): void {
    this.loading = true;
    this.errorMessage = '';

    this.ticketService.getTicketById(id).subscribe({
      next: (data) => {
        this.ticket = data;
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (error: any) => {
        console.error('TICKET DETAIL ERROR:', error);
        this.errorMessage = 'Unable to load ticket details.';
        this.loading = false;
        this.cdr.markForCheck();
      },
    });
  }

  loadDiagram(id: number): void {
    this.dependencyService.getDiagramById(id).subscribe({
      next: (response: DependencyGraphResponse) => {
        this.data = this.buildTreeFromRoot(id, response);
        this.cdr.markForCheck();
      },
      error: (error: any) => {
        console.error(error);
        this.data = [];
        this.cdr.markForCheck();
      },
    });
  }

  getPrioritySeverity(priority?: string): 'danger' | 'warn' | 'info' | 'secondary' {
    switch (priority) {
      case 'HIGH':
        return 'danger';
      case 'MEDIUM':
        return 'warn';
      case 'LOW':
        return 'info';
      default:
        return 'secondary';
    }
  }

  goBack(): void {
    this.router.navigate(['/tickets']);
  }

  buildTreeFromRoot(rootId: number, response: DependencyGraphResponse): TreeNode[] {
    const buildNode = (id: number): TreeNode => {
      const info = response?.nodes?.[String(id)];
      const label = `${info.title}`;
      const childIds = response?.edges?.[String(id)] ?? [];

      return {
        key: String(id),
        label,
        data: info ?? { id },
        expanded: true,
        children: childIds.map((childId) => buildNode(childId)),
      };
    };

    return [buildNode(rootId)];
  }
}
