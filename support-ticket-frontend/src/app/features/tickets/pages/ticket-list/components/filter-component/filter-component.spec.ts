import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FilterComponent } from './filter-component';
import {
  FilterOperations,
  FilterRelation,
  GridFilterModel,
} from '../../../../../../core/models/filter-model';
import { SavedViewFormValue } from '../../../../../../core/models/saved-view.model';

describe('FilterComponent', () => {
  let component: FilterComponent;
  let fixture: ComponentFixture<FilterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FilterComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(FilterComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('columnNames', ['title', 'description', 'requesterEmail']);
    fixture.componentRef.setInput('isOpen', true);
    fixture.detectChanges();
  });

  function clickButtonByText(text: string): HTMLButtonElement {
    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    ) as HTMLButtonElement[];
    const match = buttons.find((btn) => btn.textContent?.trim() === text);
    if (!match) {
      throw new Error(`Button with text "${text}" not found`);
    }
    match.click();
    fixture.detectChanges();
    return match;
  }

  it('should render p-treetable empty state and add a root filter with NULL relation', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('p-treetable')).toBeTruthy();
    expect(el.querySelector('.empty-filters')?.textContent).toContain('No filters added yet');

    clickButtonByText('Add filter');

    expect(component.filters().length).toBe(1);
    expect(component.filters()[0].relation).toBe(FilterRelation.NULL);
    expect(component.filters()[0].children).toEqual([]);
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
  });

  it('should add relation, update to OR, and add another child preserving OR', () => {
    const el: HTMLElement = fixture.nativeElement;
    clickButtonByText('Add filter');
    clickButtonByText('Add Relation');

    expect(component.filters()[0].relation).toBe(FilterRelation.AND);
    expect(component.filters()[0].children.length).toBe(1);
    expect(el.querySelectorAll('tbody tr').length).toBe(2);

    const relationSelect = el.querySelector('.relation-cell select') as HTMLSelectElement;
    expect(relationSelect).toBeTruthy();
    relationSelect.value = FilterRelation.OR;
    relationSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(component.filters()[0].relation).toBe(FilterRelation.OR);

    clickButtonByText('+ Child');

    expect(component.filters()[0].relation).toBe(FilterRelation.OR);
    expect(component.filters()[0].children.length).toBe(2);
    expect(el.querySelectorAll('tbody tr').length).toBe(3);
  });

  it('should add a nested relation on a child filter recursively', () => {
    const el: HTMLElement = fixture.nativeElement;
    clickButtonByText('Add filter');
    clickButtonByText('Add Relation');

    const rowsAfterFirstRelation = el.querySelectorAll('tbody tr');
    const childAddRelationBtn = rowsAfterFirstRelation[1].querySelector(
      'app-secondary-button button',
    ) as HTMLButtonElement;
    childAddRelationBtn.click();
    fixture.detectChanges();

    expect(component.filters()[0].children[0].relation).toBe(FilterRelation.AND);
    expect(component.filters()[0].children[0].children.length).toBe(1);
    expect(el.querySelectorAll('tbody tr').length).toBe(3);
  });

  it('should reset parent relation to NULL when its last child is deleted', () => {
    const el: HTMLElement = fixture.nativeElement;
    clickButtonByText('Add filter');
    clickButtonByText('Add Relation');

    const rows = el.querySelectorAll('tbody tr');
    const childDeleteBtn = Array.from(rows[1].querySelectorAll('button')).find(
      (btn) => btn.textContent?.trim() === 'Delete',
    ) as HTMLButtonElement;
    childDeleteBtn.click();
    fixture.detectChanges();

    expect(component.filters().length).toBe(1);
    expect(component.filters()[0].children.length).toBe(0);
    expect(component.filters()[0].relation).toBe(FilterRelation.NULL);
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
  });

  it('should clear children and reset relation to NULL on Clear relation', () => {
    const el: HTMLElement = fixture.nativeElement;
    clickButtonByText('Add filter');
    clickButtonByText('Add Relation');
    clickButtonByText('+ Child');

    expect(component.filters()[0].children.length).toBe(2);

    clickButtonByText('Clear relation');

    expect(component.filters().length).toBe(1);
    expect(component.filters()[0].children).toEqual([]);
    expect(component.filters()[0].relation).toBe(FilterRelation.NULL);
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
  });

  it('should hide value input and set value to null for IS_NULL', () => {
    const el: HTMLElement = fixture.nativeElement;
    clickButtonByText('Add filter');

    const selects = el.querySelectorAll('tbody tr select');
    const operationSelect = selects[1] as HTMLSelectElement;
    operationSelect.value = FilterOperations.IS_NULL;
    operationSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(component.filters()[0].firstFilter.operation).toBe(FilterOperations.IS_NULL);
    expect(component.filters()[0].firstFilter.value).toBeNull();
    expect(el.querySelector('.filter-value-input')).toBeNull();
    expect(el.querySelector('.nullary-placeholder')?.textContent?.trim()).toBe('—');
  });

  it('should emit normalized nested GridFilterModel[] on Apply filters matching getFilterModel()', () => {
    let emitted: GridFilterModel[] = [];
    component.applyFilters.subscribe((value) => {
      emitted = value;
    });

    clickButtonByText('Add filter');
    clickButtonByText('Add Relation');

    const el: HTMLElement = fixture.nativeElement;
    const valueInput = el.querySelector('tbody tr .filter-value-input') as HTMLInputElement;
    valueInput.value = 'urgent';
    valueInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    clickButtonByText('Apply filters');

    const expected = component.getFilterModel();
    expect(emitted).toEqual(expected);
    expect(emitted.length).toBe(1);
    expect(emitted[0].firstFilter.value).toBe('urgent');
    expect(emitted[0].relation).toBe(FilterRelation.AND);
    expect(emitted[0].children.length).toBe(1);
    expect(emitted[0].children[0].relation).toBe(FilterRelation.NULL);
  });

  it('should hydrate filters with missing ids in setFilters without mutating input', () => {
    const inputFilters: GridFilterModel[] = [
      {
        id: '',
        firstFilter: {
          field: 'title',
          operation: FilterOperations.CONTAINS,
          value: 'urgent',
        },
        relation: FilterRelation.NULL,
        children: [],
      },
    ];

    component.setFilters(inputFilters);
    fixture.detectChanges();

    expect(inputFilters[0].id).toBe('');
    expect(component.filters().length).toBe(1);
    expect(component.filters()[0].id).toBeTruthy();
    expect(component.filters()[0].firstFilter.value).toBe('urgent');
    expect(fixture.nativeElement.querySelectorAll('tbody tr').length).toBe(1);
  });

  it('should emit saveView with trimmed name and filters when Save view is clicked', () => {
    let saved: SavedViewFormValue | undefined;
    component.saveView.subscribe((payload) => {
      saved = payload;
    });

    clickButtonByText('Add filter');
    const nameInput = fixture.nativeElement.querySelector(
      '#saved-view-name-input',
    ) as HTMLInputElement;
    nameInput.value = '  Urgent Issues  ';
    nameInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    clickButtonByText('Save view');

    expect(saved).toEqual({
      name: 'Urgent Issues',
      filters: component.getFilterModel(),
    });
  });

  it('should show editing badge and emit updateView, saveView, and deleteView when activeViewId is set', () => {
    fixture.componentRef.setInput('activeViewId', '7');
    fixture.componentRef.setInput('activeViewLabel', 'High Priority');
    fixture.componentRef.setInput('viewName', 'High Priority');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.panel-badge')?.textContent?.trim()).toBe(
      'Editing High Priority',
    );

    let updated: SavedViewFormValue | undefined;
    let savedAsNew: SavedViewFormValue | undefined;
    let deleted = false;
    component.updateView.subscribe((payload) => {
      updated = payload;
    });
    component.saveView.subscribe((payload) => {
      savedAsNew = payload;
    });
    component.deleteView.subscribe(() => {
      deleted = true;
    });

    clickButtonByText('Add filter');
    const nameInput = fixture.nativeElement.querySelector(
      '#saved-view-name-input',
    ) as HTMLInputElement;
    nameInput.value = 'Renamed Priority';
    nameInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    clickButtonByText('Update view');
    clickButtonByText('Save as new');
    clickButtonByText('Delete view');

    expect(updated).toEqual({
      name: 'Renamed Priority',
      filters: component.getFilterModel(),
    });
    expect(savedAsNew).toEqual({
      name: 'Renamed Priority',
      filters: component.getFilterModel(),
    });
    expect(deleted).toBe(true);
  });

  it('should clear filters, viewName, and emit clearFilters on Clear all', () => {
    let cleared = false;
    component.clearFilters.subscribe(() => {
      cleared = true;
    });

    fixture.componentRef.setInput('viewName', 'My Custom View');
    clickButtonByText('Add filter');
    expect(component.filters().length).toBe(1);

    clickButtonByText('Clear all');

    expect(component.filters()).toEqual([]);
    expect(component.viewName()).toBe('');
    expect(cleared).toBe(true);
  });

  it('should exclude IN operation from FilterOperations and rendered operation dropdown', () => {
    expect(Object.values(FilterOperations)).not.toContain('IN');

    clickButtonByText('Add filter');
    const opSelect = fixture.nativeElement.querySelector(
      'select[aria-label="Filter operation"]',
    ) as HTMLSelectElement;
    const opValues = Array.from(opSelect.options).map((o) => o.value);
    expect(opValues).not.toContain('IN');
  });

  it('should render lookup dropdown for priorityName and categoryName and switch to text on CONTAINS', () => {
    fixture.componentRef.setInput('columnNames', [
      'title',
      'priorityName',
      'categoryName',
      'createdAt',
    ]);
    fixture.componentRef.setInput('priorityOptions', [
      { displayValue: 'LOW', returnValue: 'LOW' },
      { displayValue: 'MEDIUM', returnValue: 'MEDIUM' },
      { displayValue: 'HIGH', returnValue: 'HIGH' },
    ]);
    fixture.componentRef.setInput('categoryOptions', [
      { displayValue: 'BUG', returnValue: 'BUG' },
      { displayValue: 'ENHANCEMENT', returnValue: 'ENHANCEMENT' },
      { displayValue: 'SECURITY', returnValue: 'SECURITY' },
    ]);
    fixture.detectChanges();

    clickButtonByText('Add filter');

    const fieldSelect = fixture.nativeElement.querySelector(
      'select[aria-label="Filter field"]',
    ) as HTMLSelectElement;
    fieldSelect.value = 'priorityName';
    fieldSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(component.filters()[0].firstFilter.value).toBe('LOW');

    const opSelect = fixture.nativeElement.querySelector(
      'select[aria-label="Filter operation"]',
    ) as HTMLSelectElement;
    const priorityOps = Array.from(opSelect.options).map((o) => o.value);
    expect(priorityOps).not.toContain('GREATER_THAN');
    expect(priorityOps).not.toContain('SMALLER_THAN');
    expect(priorityOps).not.toContain('IN');

    const priorityValueSelect = fixture.nativeElement.querySelector(
      'select[aria-label="Filter lookup value"]',
    ) as HTMLSelectElement;
    expect(priorityValueSelect).toBeTruthy();
    expect(Array.from(priorityValueSelect.options).map((o) => o.value)).toEqual([
      'LOW',
      'MEDIUM',
      'HIGH',
    ]);

    fieldSelect.value = 'categoryName';
    fieldSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const categoryValueSelect = fixture.nativeElement.querySelector(
      'select[aria-label="Filter lookup value"]',
    ) as HTMLSelectElement;
    expect(Array.from(categoryValueSelect.options).map((o) => o.value)).toEqual([
      'BUG',
      'ENHANCEMENT',
      'SECURITY',
    ]);

    opSelect.value = FilterOperations.CONTAINS;
    opSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('select[aria-label="Filter lookup value"]'),
    ).toBeNull();
    expect(fixture.nativeElement.querySelector('.filter-value-input')).toBeTruthy();
  });

  it('should render date input and date operations for createdAt without CONTAINS or IN', () => {
    fixture.componentRef.setInput('columnNames', ['title', 'createdAt']);
    fixture.detectChanges();

    clickButtonByText('Add filter');

    const fieldSelect = fixture.nativeElement.querySelector(
      'select[aria-label="Filter field"]',
    ) as HTMLSelectElement;
    fieldSelect.value = 'createdAt';
    fieldSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const opSelect = fixture.nativeElement.querySelector(
      'select[aria-label="Filter operation"]',
    ) as HTMLSelectElement;
    const dateOps = Array.from(opSelect.options).map((o) => o.value);
    expect(dateOps).toContain(FilterOperations.GREATER_THAN);
    expect(dateOps).toContain(FilterOperations.SMALLER_THAN);
    expect(dateOps).not.toContain('CONTAINS');
    expect(dateOps).not.toContain('IN');

    const dateInput = fixture.nativeElement.querySelector(
      'input[type="date"]',
    ) as HTMLInputElement;
    expect(dateInput).toBeTruthy();
    dateInput.value = '2026-12-10';
    dateInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(component.filters()[0].firstFilter.value).toBe('2026-12-10');
  });
});
