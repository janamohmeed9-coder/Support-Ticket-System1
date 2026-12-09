import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { TicketList } from './ticket-list';

describe('TicketList', () => {
  let component: TicketList;
  let fixture: ComponentFixture<TicketList>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TicketList],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(TicketList);
    component = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne('http://localhost:8080/api/tickets').flush([
      {
        id: 1,
        title: 'High issue',
        description: 'Urgent production issue here.',
        requesterUserId: 1,
        requesterEmail: 'a@example.com',
        priorityId: 3,
        priorityName: 'HIGH',
        createdAt: '2026-12-10T00:00:00',
        categoryId: 1,
        categoryName: 'BUG',
        statusId: 1,
        statusName: 'OPEN',
      },
      {
        id: 2,
        title: 'Low issue',
        description: 'Minor UI polish request here.',
        requesterUserId: 2,
        requesterEmail: 'b@example.com',
        priorityId: 1,
        priorityName: 'LOW',
        createdAt: '2026-12-10T00:00:00',
        categoryId: 2,
        categoryName: 'ENHANCEMENT',
        statusId: 1,
        statusName: 'OPEN',
      },
    ]);
    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create and filter tickets by priority', () => {
    expect(component).toBeTruthy();
    expect(component.filteredTickets.length).toBe(2);
    component.setPriorityFilter('HIGH');
    expect(component.filteredTickets.length).toBe(1);
    expect(component.filteredTickets[0].priorityName).toBe('HIGH');
  });
});
