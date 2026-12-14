import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { Ticket as TicketService } from '../../../../core/services/ticket';
import { AuthService } from '../../../../core/services/auth';
import { CreateTicketRequest } from '../../../../core/models/create-ticket.model';
import { LookupOption } from '../../../../core/models/lookup-option.model';
import { NgxEditorModule, Editor } from 'ngx-editor';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-create-ticket',
  standalone: true,
imports: [
  CommonModule,
  ReactiveFormsModule,
  FormsModule,
  NgxEditorModule
],
  templateUrl: './create-ticket.html',
  styleUrl: './create-ticket.css',
})
export class CreateTicket implements OnInit, OnDestroy {
  editor!: Editor;
  descriptionMode: 'visual' | 'html' = 'visual';

  setDescriptionMode(mode: 'visual' | 'html'): void {
    this.descriptionMode = mode;
  }
  loading = false;
  successMessage = '';
  errorMessage = '';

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
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const userEmail = this.authService.currentUser?.email ?? '';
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
        userEmail,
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

  submitTicket(): void {
    this.successMessage = '';
    this.errorMessage = '';

    if (this.ticketForm.invalid) {
      this.ticketForm.markAllAsTouched();
      return;
    }

    const currentUser = this.authService.currentUser;
    if (!currentUser) {
      this.errorMessage = 'Please log in before creating a ticket.';
      this.cdr.markForCheck();
      return;
    }

    const request: CreateTicketRequest = {
      title: this.ticketForm.value.title!,
      description: this.ticketForm.value.description!,
      requesterUserId: currentUser.userId,
      requesterEmail: currentUser.email,
      priorityId: Number(this.ticketForm.value.priorityId),
      categoryId: Number(this.ticketForm.value.categoryId)
    };

    this.loading = true;
    this.cdr.markForCheck();

    this.ticketService.createTicket(request).subscribe({
      next: () => {
        this.successMessage = 'Ticket created successfully!';

        this.ticketForm.reset({
          title: '',
          description: '',
          requesterEmail: currentUser.email,
          priorityId: null,
          categoryId: null
        });

        this.loading = false;
        this.cdr.markForCheck();
      },

      error: (error) => {
        console.error('Create ticket error:', error);
        this.errorMessage = this.extractErrorMessage(error, 'Something went wrong. Please try again.');
        this.loading = false;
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
