import { Component, OnInit, ChangeDetectorRef, signal, model, viewChild, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';

import { Ticket as TicketModel } from '../../../../core/models/ticket.model';
import { GridFilterModel } from '../../../../core/models/filter-model';
import { LookupOption } from '../../../../core/models/lookup-option.model';
import { SavedView, SavedViewFormValue } from '../../../../core/models/saved-view.model';
import { Ticket as TicketService } from '../../../../core/services/ticket';
import { FilterService } from '../../../../core/services/filter';
import { AuthService } from '../../../../core/services/auth';
import { SearchComponent } from './components/search-component/search-component';
import { FilterComponent } from './components/filter-component/filter-component';
import { SecondaryButton } from '../../../../core/components/secondary-button/secondary-button';
import { DeleteButton } from '../../../../core/components/delete-button/delete-button';
import { SelectList, SelectOption } from './components/filter-component/components/select-list/select-list';


@Component({
  selector: 'app-ticket-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    SearchComponent,
    FilterComponent,
    SecondaryButton,
    DeleteButton,
    SelectList,
  ],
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
  savedViews = signal<SavedView[]>([]);
  priorities = signal<LookupOption[]>([]);
  categories = signal<LookupOption[]>([]);
  selectedSavedViewId = signal<string>('');
  viewNameDraft = signal<string>('');
  viewBusy = signal<boolean>(false);
  viewStatusMessage = signal<string>('');
  viewErrorMessage = signal<string>('');
  prioritySelectOptions = computed<SelectOption[]>(() =>
    this.priorities().map((priority) => ({
      displayValue: priority.name,
      returnValue: priority.name,
    })),
  );
  categorySelectOptions = computed<SelectOption[]>(() =>
    this.categories().map((category) => ({
      displayValue: category.name,
      returnValue: category.name,
    })),
  );
  selectedSavedViewLabel = computed<string>(() => {
    const id = this.selectedSavedViewId();
    const match = this.savedViews().find((view) => String(view.id) === id);
    return match ? this.getSavedViewLabel(match) : '';
  });
  savedViewOptions = computed<SelectOption[]>(() => [
    { displayValue: 'All Views', returnValue: '' },
    ...this.savedViews().map((view) => ({
      displayValue: this.getSavedViewLabel(view),
      returnValue: String(view.id),
    })),
  ]);

  handleOpenFilterPanel() {
    this.isFilterOpen.update((old) => !old);
  }

  handleApplyFilters(filters: GridFilterModel[]): void {
    this.clearViewFeedback();
    this.activeFilters.set(filters);

    if (filters.length === 0) {
      this.loadTickets();
      return;
    }

    this.loadTicketsByFilter(filters);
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
    private filterService: FilterService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.loadTickets();
    this.loadSavedViews();
    this.loadFilterLookups();
  }

  loadFilterLookups(): void {
    this.ticketService.getPriorities().subscribe({
      next: (priorities) => {
        this.priorities.set(priorities);
        this.cdr.markForCheck();
      },
      error: (error: unknown) => {
        console.error('PRIORITIES ERROR:', error);
      },
    });

    this.ticketService.getCategories().subscribe({
      next: (categories) => {
        this.categories.set(categories);
        this.cdr.markForCheck();
      },
      error: (error: unknown) => {
        console.error('CATEGORIES ERROR:', error);
      },
    });
  }

  loadSavedViews(): void {
    this.filterService.getSavedViews().subscribe({
      next: (views) => {
        this.savedViews.set(views);
        this.cdr.markForCheck();
      },
      error: (error: unknown) => {
        console.error('SAVED VIEWS ERROR:', error);
      },
    });
  }

  handleSavedViewChange(viewId: string): void {
    this.clearViewFeedback();
    this.selectedSavedViewId.set(viewId);

    if (!viewId) {
      this.viewNameDraft.set('');
      this.activeFilters.set([]);
      this.filterController()?.setFilters([]);
      this.loadTickets();
      return;
    }

    const selectedView = this.savedViews().find((view) => String(view.id) === viewId);
    if (!selectedView) {
      return;
    }

    this.viewNameDraft.set(selectedView.name?.trim() ?? '');
    this.filterController()?.setFilters(selectedView.config ?? []);
    const filtersToApply = this.filterController()?.getFilterModel() ?? selectedView.config ?? [];
    this.activeFilters.set(filtersToApply);

    if (filtersToApply.length === 0) {
      this.loadTickets();
      return;
    }

    this.loadTicketsByFilter(filtersToApply);
  }

  handleClearFilters(): void {
    this.selectedSavedViewId.set('');
    this.viewNameDraft.set('');
    this.activeFilters.set([]);
    this.clearViewFeedback();
    this.loadTickets();
  }

  handleEditSelectedView(): void {
    if (!this.selectedSavedViewId()) {
      return;
    }
    this.clearViewFeedback();
    this.isFilterOpen.set(true);
  }

  handleCreateSavedView(payload: SavedViewFormValue): void {
    this.clearViewFeedback();

    const name = payload.name.trim();
    if (!name) {
      this.viewErrorMessage.set('Please enter a name for this view.');
      return;
    }

    if (payload.filters.length === 0) {
      this.viewErrorMessage.set('Add at least one filter before saving a view.');
      return;
    }

    const userEmail = this.authService.currentUser?.email;
    if (!userEmail) {
      this.viewErrorMessage.set('Please log in to save filter views.');
      return;
    }

    this.viewBusy.set(true);
    this.filterService
      .createSavedView({ name, userEmail, filters: payload.filters })
      .subscribe({
        next: (created) => {
          this.savedViews.update((views) => [...views, created]);
          this.selectedSavedViewId.set(String(created.id));
          this.viewNameDraft.set(created.name?.trim() ?? name);
          this.applySavedViewMutation(
            created,
            payload.filters,
            `Saved as ${this.getSavedViewLabel(created)}.`,
          );
        },
        error: (error: unknown) => {
          this.handleViewMutationError(
            error,
            'Unable to save view. Please try again.',
            'CREATE SAVED VIEW ERROR:',
          );
        },
      });
  }

  handleUpdateSavedView(payload: SavedViewFormValue): void {
    this.clearViewFeedback();

    const selectedView = this.savedViews().find(
      (view) => String(view.id) === this.selectedSavedViewId(),
    );
    if (!selectedView) {
      this.viewErrorMessage.set('Select a saved view to update.');
      return;
    }

    const name = payload.name.trim();
    if (!name) {
      this.viewErrorMessage.set('Please enter a name for this view.');
      return;
    }

    if (payload.filters.length === 0) {
      this.viewErrorMessage.set('Add at least one filter before updating a view.');
      return;
    }

    const userEmail = this.authService.currentUser?.email ?? selectedView.user?.email;
    if (!userEmail) {
      this.viewErrorMessage.set('Please log in to update filter views.');
      return;
    }

    this.viewBusy.set(true);
    this.filterService
      .editSavedView(selectedView.id, { name, userEmail, filters: payload.filters })
      .subscribe({
        next: (updated) => {
          this.savedViews.update((views) =>
            views.map((view) => (view.id === updated.id ? updated : view)),
          );
          this.viewNameDraft.set(updated.name?.trim() ?? name);
          this.applySavedViewMutation(
            updated,
            payload.filters,
            `Updated ${this.getSavedViewLabel(updated)}.`,
          );
        },
        error: (error: unknown) => {
          this.handleViewMutationError(
            error,
            'Unable to update view. Please try again.',
            'UPDATE SAVED VIEW ERROR:',
          );
        },
      });
  }

  handleDeleteSavedView(): void {
    if (this.viewBusy()) {
      return;
    }

    const selectedView = this.savedViews().find(
      (view) => String(view.id) === this.selectedSavedViewId(),
    );
    if (!selectedView) {
      return;
    }

    const label = this.getSavedViewLabel(selectedView);
    if (!window.confirm(`Are you sure you want to delete ${label}?`)) {
      return;
    }

    this.clearViewFeedback();
    this.viewBusy.set(true);

    this.filterService.deleteSavedView(selectedView.id).subscribe({
      next: () => {
        this.savedViews.update((views) => views.filter((view) => view.id !== selectedView.id));
        this.selectedSavedViewId.set('');
        this.viewNameDraft.set('');
        this.activeFilters.set([]);
        this.filterController()?.setFilters([]);
        this.viewStatusMessage.set(`Deleted ${label}.`);
        this.viewBusy.set(false);
        this.loadTickets();
        this.cdr.markForCheck();
      },
      error: (error: unknown) => {
        this.handleViewMutationError(
          error,
          'Unable to delete view. Please try again.',
          'DELETE SAVED VIEW ERROR:',
        );
      },
    });
  }

  clearViewFeedback(): void {
    this.viewStatusMessage.set('');
    this.viewErrorMessage.set('');
  }

  private applySavedViewMutation(
    view: SavedView,
    fallbackFilters: GridFilterModel[],
    statusMessage: string,
  ): void {
    this.filterController()?.setFilters(view.config ?? fallbackFilters);
    const filtersToApply =
      this.filterController()?.getFilterModel() ?? view.config ?? fallbackFilters;
    this.activeFilters.set(filtersToApply);
    this.viewStatusMessage.set(statusMessage);
    this.viewBusy.set(false);
    if (filtersToApply.length > 0) {
      this.loadTicketsByFilter(filtersToApply);
    }
    this.cdr.markForCheck();
  }

  private handleViewMutationError(error: unknown, fallback: string, logLabel: string): void {
    console.error(logLabel, error);
    this.viewErrorMessage.set(this.extractErrorMessage(error, fallback));
    this.viewBusy.set(false);
    this.cdr.markForCheck();
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (typeof error === 'object' && error !== null && 'error' in error) {
      const payload = (error as { error?: unknown }).error;
      if (typeof payload === 'object' && payload !== null) {
        if ('message' in payload && typeof (payload as { message?: unknown }).message === 'string') {
          return (payload as { message: string }).message;
        }
        const fieldMessages = Object.values(payload).filter(
          (value): value is string => typeof value === 'string' && value.trim().length > 0,
        );
        if (fieldMessages.length > 0) {
          return fieldMessages.join(', ');
        }
      }
    }
    return fallback;
  }

  private getSavedViewLabel(view: SavedView): string {
    const trimmedName = view.name?.trim();
    return trimmedName ? trimmedName : `View #${view.id}`;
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
    if (!this.filterController()) {
      return;
    }
    this.selectedSavedViewId.set('');
    this.viewNameDraft.set('');
    this.clearViewFeedback();
    this.filterController()?.addGetMyTicketFilter();
    this.handleApplyFilters(this.filterController()!.getFilterModel());
  }

  private loadTicketsByFilter(filters: GridFilterModel[]): void {
    this.loading = true;
    this.errorMessage = '';

    this.ticketService.getTicketByFilter(filters).subscribe({
      next: (data) => {
        this.tickets = data;
        this.loading = false;
        this.cdr.markForCheck();
      },

      error: (error: unknown) => {
        console.error('TICKETS ERROR:', error);
        this.errorMessage = 'Unable to load tickets. Please try again.';
        this.loading = false;
        this.cdr.markForCheck();
      },
    });
  }
}
