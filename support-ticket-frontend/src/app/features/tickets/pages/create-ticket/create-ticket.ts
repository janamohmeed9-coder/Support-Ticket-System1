
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { Tag } from '../../../../core/models/tag.model';
import { Ticket as TicketService } from '../../../../core/services/ticket';
import { CreateTicketRequest } from '../../../../core/models/create-ticket.model';

@Component({
  selector: 'app-create-ticket',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './create-ticket.html',
  styleUrl: './create-ticket.css',
})
export class CreateTicket implements OnInit {

  loading = false;
  successMessage = '';
  errorMessage = '';

  categories = [
    { id: 1, name: 'BUG' },
    { id: 2, name: 'ENHANCEMENT' },
    { id: 3, name: 'SECURITY' }
  ];

  tags: Tag[] = [];

  selectedTags: number[] = [];

  ticketForm!: FormGroup;

  constructor(
    private fb: FormBuilder,
    private ticketService: TicketService
  ) {}

  ngOnInit(): void {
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

      priority: ['', Validators.required],
      categoryId: ['', Validators.required]
    });

    this.loadTags();
  }

  loadTags(): void {
    this.ticketService.getAllTags().subscribe({
      next: (data) => {
        this.tags = data;
      },
      error: (error) => {
        console.error('Failed to load tags:', error);
        this.errorMessage = 'Unable to load tags. Please try again.';
      }
    });
  }

  toggleTag(tagId: number): void {
    if (this.selectedTags.includes(tagId)) {
      this.selectedTags = this.selectedTags.filter(id => id !== tagId);
    } else {
      this.selectedTags = [...this.selectedTags, tagId];
    }
  }

  isTagSelected(tagId: number): boolean {
    return this.selectedTags.includes(tagId);
  }

  submitTicket(): void {
    this.successMessage = '';
    this.errorMessage = '';

    if (this.ticketForm.invalid) {
      this.ticketForm.markAllAsTouched();
      return;
    }

    const request: CreateTicketRequest = {
      title: this.ticketForm.value.title!,
      description: this.ticketForm.value.description!,
      requesterEmail: this.ticketForm.value.requesterEmail!,
      priority: this.ticketForm.value.priority as 'LOW' | 'MEDIUM' | 'HIGH',
      categoryId: Number(this.ticketForm.value.categoryId),
      tagIds: this.selectedTags
    };

    this.loading = true;

    this.ticketService.createTicket(request).subscribe({
      next: () => {
        this.successMessage = 'Ticket created successfully!';

        this.ticketForm.reset({
          title: '',
          description: '',
          requesterEmail: '',
          priority: '',
          categoryId: ''
        });

        this.selectedTags = [];
        this.loading = false;
      },

      error: (error) => {
        console.error('Create ticket error:', error);
        this.errorMessage = 'Something went wrong. Please try again.';
        this.loading = false;
      }
    });
  }
}
