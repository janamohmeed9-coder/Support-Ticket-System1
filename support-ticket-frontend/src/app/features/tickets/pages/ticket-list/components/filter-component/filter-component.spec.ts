import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FilterComponent } from './filter-component';
import {
  FilterOperations,
  FilterRelation,
  GridFilterModel,
} from '../../../../../../core/models/filter-model';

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
});
