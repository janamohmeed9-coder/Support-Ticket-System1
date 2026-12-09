
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { Ticket as TicketService } from '../../../../core/services/ticket';
import { Ticket as TicketModel } from '../../../../core/models/ticket.model';
import { CreateTicketRequest } from '../../../../core/models/create-ticket.model';

@Component({
  selector: 'app-edit-ticket',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './edit-ticket.html',
  styleUrl: './edit-ticket.css'
})
export class EditTicket implements OnInit {

  ticketId!: number;
  loading = true;
  submitting = false;
  errorMessage = '';
  successMessage = '';

  categories = [
    { id: 1, name: 'BUG' },
    { id: 2, name: 'ENHANCEMENT' },
    { id: 3, name: 'SECURITY' }
  ];

 ticketForm!: FormGroup;
  constructor(
    private fb: FormBuilder,
    private ticketService: TicketService,
    private route: ActivatedRoute,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

 ngOnInit(): void {

  this.ticketForm = this.fb.group({
    title: ['', [Validators.required]],
    description: ['', [Validators.required]],
    requesterEmail: ['', [Validators.required, Validators.email]],
    priority: ['MEDIUM' as 'LOW' | 'MEDIUM' | 'HIGH', Validators.required],
    categoryId: [1, Validators.required]
  });

  this.ticketId = Number(this.route.snapshot.paramMap.get('id'));

  this.loadTicket();
}

  loadTicket(): void {
    this.ticketService.getTicketById(this.ticketId).subscribe({
      next: (ticket: TicketModel) => {
        this.ticketForm.patchValue({
          title: ticket.title,
          description: ticket.description,
          requesterEmail: ticket.requesterEmail,
          priority: ticket.priority,
          categoryId: ticket.categoryId
        });

        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('LOAD TICKET ERROR:', error);
        this.errorMessage = 'Unable to load ticket.';
        this.loading = false;
        this.cdr.markForCheck();
      }
    });
  }

  onSubmit(): void {
    if (this.ticketForm.invalid) {
      this.ticketForm.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.errorMessage = '';

    const request = this.ticketForm.getRawValue() as CreateTicketRequest;

    this.ticketService.updateTicket(this.ticketId, request).subscribe({
      next: () => {
        this.submitting = false;
        this.router.navigate(['/tickets']);
      },
      error: (error) => {
        console.error('UPDATE ERROR:', error);
        this.errorMessage = 'Unable to update ticket. Please try again.';
        this.submitting = false;
        this.cdr.markForCheck();
      }
    });
  }
}
