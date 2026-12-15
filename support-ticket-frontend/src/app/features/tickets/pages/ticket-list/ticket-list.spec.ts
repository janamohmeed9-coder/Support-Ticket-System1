import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { vi } from 'vitest';

import { TicketList } from './ticket-list';
import {
  FilterOperations,
  FilterRelation,
  GridFilterModel,
} from '../../../../core/models/filter-model';
import { SavedView } from '../../../../core/models/saved-view.model';
import { Ticket } from '../../../../core/models/ticket.model';
import { AuthService } from '../../../../core/services/auth';

describe('TicketList', () => {
  let component: TicketList;
  let fixture: ComponentFixture<TicketList>;
  let httpMock: HttpTestingController;

  const mockTickets: Ticket[] = [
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
  ];

  const mockSavedViews: SavedView[] = [
    {
      id: 1,
      config: [
        {
          id: '',
          firstFilter: {
            field: 'title',
            operation: FilterOperations.CONTAINS,
            value: 'High',
          },
          relation: FilterRelation.NULL,
          children: [],
        },
      ],
      user: { id: 1, email: 'a@example.com' },
    },
    {
      id: 2,
      name: 'My Open Bugs',
      config: [
        {
          id: 'view-2-filter',
          firstFilter: {
            field: 'requesterEmail',
            operation: FilterOperations.EQUAL,
            value: 'b@example.com',
          },
          relation: FilterRelation.NULL,
          children: [],
        },
      ],
      user: { id: 2, email: 'b@example.com' },
    },
  ];

  beforeEach(async () => {
    localStorage.setItem(
      'supportly_user',
      JSON.stringify({ userId: 1, email: 'a@example.com' }),
    );

    await TestBed.configureTestingModule({
      imports: [TicketList],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(TicketList);
    component = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne('http://localhost:8080/api/tickets').flush(mockTickets);
    httpMock.expectOne('http://localhost:8080/api/filters').flush(mockSavedViews);
    httpMock.expectOne('http://localhost:8080/api/priorities').flush([
      { id: 1, name: 'LOW' },
      { id: 2, name: 'MEDIUM' },
      { id: 3, name: 'HIGH' },
    ]);
    httpMock.expectOne('http://localhost:8080/api/categories').flush([
      { id: 1, name: 'BUG' },
      { id: 2, name: 'ENHANCEMENT' },
      { id: 3, name: 'SECURITY' },
    ]);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.removeItem('supportly_user');
    vi.restoreAllMocks();
  });

  it('should create, load tickets, and populate saved view options dynamically from /api/filters', () => {
    expect(component).toBeTruthy();
    expect(component.tickets.length).toBe(2);

    const select = fixture.nativeElement.querySelector(
      'select[aria-label="Saved filter views"]',
    ) as HTMLSelectElement;
    expect(select).toBeTruthy();

    const optionLabels = Array.from(select.options).map((option) => option.textContent?.trim());
    const optionValues = Array.from(select.options).map((option) => option.value);

    expect(optionLabels).toEqual(['All Views', 'View #1', 'My Open Bugs']);
    expect(optionValues).toEqual(['', '1', '2']);
    expect(component.prioritySelectOptions().map((o) => o.returnValue)).toEqual([
      'LOW',
      'MEDIUM',
      'HIGH',
    ]);
    expect(component.categorySelectOptions().map((o) => o.returnValue)).toEqual([
      'BUG',
      'ENHANCEMENT',
      'SECURITY',
    ]);
  });

  it('should apply saved view filters and load filtered tickets on selection', () => {
    const select = fixture.nativeElement.querySelector(
      'select[aria-label="Saved filter views"]',
    ) as HTMLSelectElement;

    select.value = '1';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const req = httpMock.expectOne('http://localhost:8080/api/tickets/filter');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.length).toBe(1);
    expect(req.request.body[0].id).toBeTruthy();
    expect(req.request.body[0].firstFilter).toEqual({
      field: 'title',
      operation: FilterOperations.CONTAINS,
      value: 'High',
    });

    req.flush([mockTickets[0]]);
    fixture.detectChanges();

    expect(component.tickets).toEqual([mockTickets[0]]);
    expect(component.activeFilters().length).toBe(1);
    expect(component.activeFilters()[0].firstFilter.value).toBe('High');
    expect(component.filterController()?.filters().length).toBe(1);
    expect(component.filterController()?.filters()[0].id).toBeTruthy();
  });

  it('should reset filters and reload all tickets when selecting All Views', () => {
    const select = fixture.nativeElement.querySelector(
      'select[aria-label="Saved filter views"]',
    ) as HTMLSelectElement;

    select.value = '2';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    httpMock.expectOne('http://localhost:8080/api/tickets/filter').flush([mockTickets[1]]);
    fixture.detectChanges();

    expect(component.activeFilters().length).toBe(1);
    expect(component.filterController()?.filters().length).toBe(1);
    expect(component.viewNameDraft()).toBe('My Open Bugs');

    select.value = '';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const reloadReq = httpMock.expectOne('http://localhost:8080/api/tickets');
    expect(reloadReq.request.method).toBe('GET');
    reloadReq.flush(mockTickets);
    fixture.detectChanges();

    expect(component.activeFilters()).toEqual([]);
    expect(component.filterController()?.filters()).toEqual([]);
    expect(component.viewNameDraft()).toBe('');
    expect(component.tickets).toEqual(mockTickets);
  });

  it('should apply filters via handleApplyFilters and reload all tickets when empty', () => {
    const filters: GridFilterModel[] = [
      {
        id: 'f-1',
        firstFilter: {
          field: 'title',
          operation: FilterOperations.CONTAINS,
          value: 'High',
        },
        relation: FilterRelation.NULL,
        children: [],
      },
    ];

    component.handleApplyFilters(filters);
    const filterReq = httpMock.expectOne('http://localhost:8080/api/tickets/filter');
    expect(filterReq.request.method).toBe('POST');
    expect(filterReq.request.body).toEqual(filters);
    filterReq.flush([mockTickets[0]]);
    fixture.detectChanges();

    expect(component.tickets).toEqual([mockTickets[0]]);
    expect(component.activeFilters()).toEqual(filters);

    component.handleApplyFilters([]);
    const allReq = httpMock.expectOne('http://localhost:8080/api/tickets');
    expect(allReq.request.method).toBe('GET');
    allReq.flush(mockTickets);
    fixture.detectChanges();

    expect(component.tickets).toEqual(mockTickets);
    expect(component.activeFilters()).toEqual([]);
  });

  it('should create a saved view via POST /api/filters, select it, and apply its filters', () => {
    const filters: GridFilterModel[] = [
      {
        id: 'new-1',
        firstFilter: {
          field: 'priorityName',
          operation: FilterOperations.EQUAL,
          value: 'HIGH',
        },
        relation: FilterRelation.NULL,
        children: [],
      },
    ];

    component.handleCreateSavedView({ name: 'High Priority Tickets', filters });

    const createReq = httpMock.expectOne('http://localhost:8080/api/filters');
    expect(createReq.request.method).toBe('POST');
    expect(createReq.request.body).toEqual({
      name: 'High Priority Tickets',
      userEmail: 'a@example.com',
      filters,
    });

    const createdView: SavedView = {
      id: 3,
      name: 'High Priority Tickets',
      config: filters,
      user: { id: 1, email: 'a@example.com' },
    };
    createReq.flush(createdView);
    fixture.detectChanges();

    const applyReq = httpMock.expectOne('http://localhost:8080/api/tickets/filter');
    expect(applyReq.request.method).toBe('POST');
    applyReq.flush([mockTickets[0]]);
    fixture.detectChanges();

    const select = fixture.nativeElement.querySelector(
      'select[aria-label="Saved filter views"]',
    ) as HTMLSelectElement;
    const optionValues = Array.from(select.options).map((option) => option.value);
    const optionLabels = Array.from(select.options).map((option) => option.textContent?.trim());

    expect(optionValues).toContain('3');
    expect(optionLabels).toContain('High Priority Tickets');
    expect(component.selectedSavedViewId()).toBe('3');
    expect(component.viewNameDraft()).toBe('High Priority Tickets');
    expect(component.viewStatusMessage()).toBe('Saved as High Priority Tickets.');
    expect(component.tickets).toEqual([mockTickets[0]]);
  });

  it('should update the selected saved view via PUT /api/filters/1 and apply updated filters', () => {
    component.handleSavedViewChange('1');
    httpMock.expectOne('http://localhost:8080/api/tickets/filter').flush([mockTickets[0]]);
    fixture.detectChanges();

    const updatedFilters: GridFilterModel[] = [
      {
        id: 'updated-1',
        firstFilter: {
          field: 'title',
          operation: FilterOperations.CONTAINS,
          value: 'Low',
        },
        relation: FilterRelation.NULL,
        children: [],
      },
    ];

    component.handleUpdateSavedView({ name: 'Low Issues Only', filters: updatedFilters });

    const updateReq = httpMock.expectOne('http://localhost:8080/api/filters/1');
    expect(updateReq.request.method).toBe('PUT');
    expect(updateReq.request.body).toEqual({
      name: 'Low Issues Only',
      userEmail: 'a@example.com',
      filters: updatedFilters,
    });

    updateReq.flush({
      id: 1,
      name: 'Low Issues Only',
      config: updatedFilters,
      user: { id: 1, email: 'a@example.com' },
    });
    fixture.detectChanges();

    const applyReq = httpMock.expectOne('http://localhost:8080/api/tickets/filter');
    applyReq.flush([mockTickets[1]]);
    fixture.detectChanges();

    const select = fixture.nativeElement.querySelector(
      'select[aria-label="Saved filter views"]',
    ) as HTMLSelectElement;
    const optionLabels = Array.from(select.options).map((option) => option.textContent?.trim());

    expect(optionLabels).toContain('Low Issues Only');
    expect(component.savedViews().find((v) => v.id === 1)?.config).toEqual(updatedFilters);
    expect(component.viewNameDraft()).toBe('Low Issues Only');
    expect(component.viewStatusMessage()).toBe('Updated Low Issues Only.');
    expect(component.tickets).toEqual([mockTickets[1]]);
  });

  it('should delete the selected saved view when confirmed and skip when cancelled', () => {
    component.handleSavedViewChange('1');
    httpMock.expectOne('http://localhost:8080/api/tickets/filter').flush([mockTickets[0]]);
    fixture.detectChanges();

    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValueOnce(false);
    component.handleDeleteSavedView();
    expect(confirmSpy).toHaveBeenCalledWith('Are you sure you want to delete View #1?');
    httpMock.expectNone('http://localhost:8080/api/filters/1');

    confirmSpy.mockReturnValueOnce(true);
    component.handleDeleteSavedView();

    const deleteReq = httpMock.expectOne('http://localhost:8080/api/filters/1');
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush(null);
    fixture.detectChanges();

    const reloadReq = httpMock.expectOne('http://localhost:8080/api/tickets');
    reloadReq.flush(mockTickets);
    fixture.detectChanges();

    expect(component.savedViews().some((v) => v.id === 1)).toBe(false);
    expect(component.selectedSavedViewId()).toBe('');
    expect(component.activeFilters()).toEqual([]);
    expect(component.viewStatusMessage()).toBe('Deleted View #1.');
    expect(component.tickets).toEqual(mockTickets);
  });

  it('should guard create when name is blank, filters are empty, or user is not logged in', () => {
    const sampleFilters: GridFilterModel[] = [
      {
        id: 'x',
        firstFilter: {
          field: 'title',
          operation: FilterOperations.CONTAINS,
          value: 'abc',
        },
        relation: FilterRelation.NULL,
        children: [],
      },
    ];

    component.handleCreateSavedView({ name: '   ', filters: sampleFilters });
    expect(component.viewErrorMessage()).toBe('Please enter a name for this view.');
    httpMock.expectNone('http://localhost:8080/api/filters');

    component.handleCreateSavedView({ name: 'Named View', filters: [] });
    expect(component.viewErrorMessage()).toBe('Add at least one filter before saving a view.');
    httpMock.expectNone('http://localhost:8080/api/filters');

    TestBed.inject(AuthService).logout();
    component.handleCreateSavedView({ name: 'Named View', filters: sampleFilters });
    expect(component.viewErrorMessage()).toBe('Please log in to save filter views.');
    httpMock.expectNone('http://localhost:8080/api/filters');
  });
});
