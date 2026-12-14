import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { EditTicket } from './edit-ticket';

describe('EditTicket', () => {
  let component: EditTicket;
  let fixture: ComponentFixture<EditTicket>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    localStorage.setItem(
      'supportly_user',
      JSON.stringify({ userId: 5, email: 'user@example.com' })
    );

    await TestBed.configureTestingModule({
      imports: [EditTicket],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ id: '1' }),
            },
          },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(EditTicket);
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
    httpMock.expectOne('http://localhost:8080/api/tickets/1').flush({
      id: 1,
      title: 'Existing Ticket',
      description: 'Detailed ticket description here.',
      requesterUserId: 5,
      requesterEmail: 'user@example.com',
      priorityId: 2,
      priorityName: 'MEDIUM',
      createdAt: '2026-12-10T00:00:00',
      categoryId: 1,
      categoryName: 'BUG',
      statusId: 1,
      statusName: 'OPEN',
    });

    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should create and patch form values including requesterUserId and priorityId', () => {
    expect(component).toBeTruthy();
    expect(component.loading).toBe(false);
    expect(component.loadError).toBe('');
    expect(component.requesterUserId).toBe(5);
    expect(component.ticketForm.value).toEqual({
      title: 'Existing Ticket',
      description: 'Detailed ticket description here.',
      requesterEmail: 'user@example.com',
      priorityId: 2,
      categoryId: 1,
    });
  });
});
