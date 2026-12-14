import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { CreateTicket } from './create-ticket';

describe('CreateTicket', () => {
  let component: CreateTicket;
  let fixture: ComponentFixture<CreateTicket>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    localStorage.setItem(
      'supportly_user',
      JSON.stringify({ userId: 7, email: 'creator@example.com' })
    );

    await TestBed.configureTestingModule({
      imports: [CreateTicket],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CreateTicket);
    component = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne('http://localhost:8080/api/categories').flush([
      { id: 1, name: 'BUG' },
      { id: 2, name: 'ENHANCEMENT' },
      { id: 3, name: 'SECURITY' },
    ]);
    httpMock.expectOne('http://localhost:8080/api/priorities').flush([
      { id: 1, name: 'LOW' },
      { id: 2, name: 'MEDIUM' },
      { id: 3, name: 'HIGH' },
    ]);
    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should create and pre-fill logged-in requester user email', () => {
    expect(component).toBeTruthy();
    expect(component.ticketForm.get('requesterEmail')?.value).toBe('creator@example.com');
  });

  it('should send requesterUserId and selected priorityId when submitting', () => {
    component.ticketForm.patchValue({
      title: 'Priority test ticket',
      description: 'Testing priority and requester user submission.',
      priorityId: 3,
      categoryId: 1,
    });

    component.submitTicket();

    const req = httpMock.expectOne('http://localhost:8080/api/tickets');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      title: 'Priority test ticket',
      description: 'Testing priority and requester user submission.',
      requesterUserId: 7,
      requesterEmail: 'creator@example.com',
      priorityId: 3,
      categoryId: 1,
    });
    req.flush({
      id: 10,
      title: 'Priority test ticket',
      description: 'Testing priority and requester user submission.',
      requesterUserId: 7,
      requesterEmail: 'creator@example.com',
      priorityId: 3,
      priorityName: 'HIGH',
      createdAt: '2026-12-10T00:00:00',
      categoryId: 1,
      categoryName: 'BUG',
      statusId: 1,
      statusName: 'OPEN',
    });

    expect(component.successMessage).toBe('Ticket created successfully!');
    expect(component.ticketForm.get('requesterEmail')?.value).toBe('creator@example.com');
  });
});
