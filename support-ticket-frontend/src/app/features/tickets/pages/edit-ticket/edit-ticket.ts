import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgxEditorModule, Editor } from 'ngx-editor';

import { Ticket as TicketService } from '../../../../core/services/ticket';
import { AuthService } from '../../../../core/services/auth';
import { Ticket as TicketModel } from '../../../../core/models/ticket.model';
import { CreateTicketRequest } from '../../../../core/models/create-ticket.model';
import { LookupOption } from '../../../../core/models/lookup-option.model';

@Component({
  selector: 'app-edit-ticket',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    FormsModule,
    NgxEditorModule
  ],
  templateUrl: './edit-ticket.html',
  styleUrl: './edit-ticket.css'
})
export class EditTicket implements OnInit, OnDestroy {

  editor!: Editor;
  descriptionMode: 'visual' | 'html' = 'visual';

  setDescriptionMode(mode: 'visual' | 'html'): void {
    this.descriptionMode = mode;
  }

  ticketId!: number;
  requesterUserId: number | null = null;
  loading = true;
  submitting = false;
  loadError = '';
  submitError = '';

  categories: LookupOption[] = [
    { id: 1, name: 'BUG' },
    { id: 2, name: 'ENHANCEMENT' },
    { id: 3, name: 'SECURITY' }
  ];

  priorities: LookupOption[] = [
    { id: 1, name: 'LOW' },
    { id: 2, name: 'MEDIUM' },
    { id: 3, name: 'HIGH' }
  ];

  ticketForm!: FormGroup;

  constructor(
    private fb: FormBuilder,
    private ticketService: TicketService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.editor = new Editor();

    this.ticketForm = this.fb.group({
      title: [
        '',
        [
          Validators.required,
          Validators.minLength(3),
          Validators.maxLength(100)
        ]
      ],
      description: [
        '',
        [
          Validators.required,
          Validators.minLength(10),
          Validators.maxLength(1000)
        ]
      ],
      requesterEmail: [
        '',
        [
          Validators.required,
          Validators.email,
          Validators.maxLength(254),
          Validators.pattern(/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/)
        ]
      ],
      priorityId: [null, Validators.required],
      categoryId: [null, Validators.required]
    });

    this.loadLookups();

    const rawId = this.route.snapshot.paramMap.get('id');
    this.ticketId = Number(rawId);

    if (!rawId || !Number.isFinite(this.ticketId) || this.ticketId <= 0) {
      this.loadError = 'Invalid ticket ID.';
      this.loading = false;
      this.cdr.markForCheck();
      return;
    }

    this.loadTicket();
  }

  private loadLookups(): void {
    this.ticketService.getCategories().subscribe({
      next: (data) => {
        if (data.length > 0) {
          this.categories = data;
          this.cdr.markForCheck();
        }
      },
      error: (err) => {
        console.error('Failed to load categories:', err);
      }
    });

    this.ticketService.getPriorities().subscribe({
      next: (data) => {
        if (data.length > 0) {
          this.priorities = data;
          this.cdr.markForCheck();
        }
      },
      error: (err) => {
        console.error('Failed to load priorities:', err);
      }
    });
  }

  loadTicket(): void {
    this.ticketService.getTicketById(this.ticketId).subscribe({
      next: (ticket: TicketModel) => {
        this.requesterUserId = ticket.requesterUserId ?? this.authService.currentUser?.userId ?? null;
        this.ticketForm.patchValue({
          title: ticket.title,
          description: ticket.description,
          requesterEmail: ticket.requesterEmail,
          priorityId: ticket.priorityId,
          categoryId: ticket.categoryId
        });

        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('LOAD TICKET ERROR:', error);
        this.loadError = this.extractErrorMessage(error, 'Unable to load ticket.');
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

    const effectiveUserId = this.requesterUserId ?? this.authService.currentUser?.userId;
    if (!effectiveUserId) {
      this.submitError = 'Requester user session missing. Please log in again.';
      this.cdr.markForCheck();
      return;
    }

    this.submitting = true;
    this.submitError = '';
    this.cdr.markForCheck();

    const raw = this.ticketForm.getRawValue();
    const request: CreateTicketRequest = {
      title: raw.title,
      description: raw.description,
      requesterUserId: effectiveUserId,
      requesterEmail: raw.requesterEmail,
      priorityId: Number(raw.priorityId),
      categoryId: Number(raw.categoryId)
    };

    this.ticketService.updateTicket(this.ticketId, request).subscribe({
      next: () => {
        this.submitting = false;
        this.cdr.markForCheck();
        this.router.navigate(['/tickets']);
      },
      error: (error) => {
        console.error('UPDATE ERROR:', error);
        this.submitError = this.extractErrorMessage(error, 'Unable to update ticket. Please try again.');
        this.submitting = false;
        this.cdr.markForCheck();
      }
    });
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    const errObj = (error as { error?: unknown })?.error;
    if (errObj && typeof errObj === 'object') {
      const record = errObj as Record<string, unknown>;
      if (typeof record['message'] === 'string' && record['message']) {
        return record['message'];
      }
      const fieldMessages = Object.values(record).filter((v): v is string => typeof v === 'string');
      if (fieldMessages.length > 0) {
        return fieldMessages.join(' ');
      }
    }
    return fallback;
  }

  ngOnDestroy(): void {
    this.editor?.destroy();
  }
}