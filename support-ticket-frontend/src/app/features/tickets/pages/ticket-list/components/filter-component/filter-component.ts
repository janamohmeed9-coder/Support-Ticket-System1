import { Component, computed, inject, input, model, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TreeNode } from 'primeng/api';
import { TreeTableModule } from 'primeng/treetable';
import {
  FilterOperations,
  FilterRelation,
  GridFilterModel,
} from '../../../../../../core/models/filter-model';
import { SavedViewFormValue } from '../../../../../../core/models/saved-view.model';
import { SelectList, SelectOption } from './components/select-list/select-list';
import { SecondaryButton } from '../../../../../../core/components/secondary-button/secondary-button';
import { DeleteButton } from '../../../../../../core/components/delete-button/delete-button';
import { AuthService } from '../../../../../../core/services/auth';

@Component({
  selector: 'app-filter-component',
  imports: [SecondaryButton, TreeTableModule, SelectList, CommonModule, FormsModule, DeleteButton],
  templateUrl: './filter-component.html',
  styleUrl: './filter-component.css',
})
export class FilterComponent {
  protected readonly FilterRelation = FilterRelation;

  filters = signal<GridFilterModel[]>([]);
  columnNames = input.required<string[]>();
  priorityOptions = input<SelectOption[]>([]);
  categoryOptions = input<SelectOption[]>([]);
  activeViewId = input<string>('');
  activeViewLabel = input<string>('');
  viewName = model<string>('');
  viewBusy = input<boolean>(false);
  viewStatusMessage = input<string>('');
  viewErrorMessage = input<string>('');
  filtersChange = output<GridFilterModel[]>();
  applyFilters = output<GridFilterModel[]>();
  saveView = output<SavedViewFormValue>();
  updateView = output<SavedViewFormValue>();
  deleteView = output<void>();
  clearFilters = output<void>();
  isOpen = model<boolean>(false);
  _authService = inject(AuthService);

  private readonly collapsedIds = new Set<string>();

  protected readonly columnOptions = computed<SelectOption[]>(() =>
    this.columnNames().map((name) => ({
      displayValue: name,
      returnValue: name,
    })),
  );

  private readonly dateOperations: FilterOperations[] = [
    FilterOperations.EQUAL,
    FilterOperations.NOT_EQUAL,
    FilterOperations.GREATER_THAN,
    FilterOperations.SMALLER_THAN,
    FilterOperations.IS_NULL,
    FilterOperations.IS_NOT_NULL,
  ];

  private readonly textOperations: FilterOperations[] = [
    FilterOperations.EQUAL,
    FilterOperations.NOT_EQUAL,
    FilterOperations.CONTAINS,
    FilterOperations.IS_NULL,
    FilterOperations.IS_NOT_NULL,
  ];

  protected readonly relationOptions: SelectOption[] = Object.entries(FilterRelation)
    .filter(([, value]) => value !== FilterRelation.NULL)
    .map(([key, value]) => ({
      returnValue: key,
      displayValue: value,
    }));

  protected readonly treeNodes = computed<TreeNode<GridFilterModel>[]>(() =>
    this.toTreeNodes(this.filters()),
  );

  protected readonly trackByFilterId = (
    index: number,
    item: { node?: TreeNode<GridFilterModel> },
  ): string | number => item?.node?.key ?? index;

  getFilterModel(): GridFilterModel[] {
    return this.normalizeFilters(this.filters());
  }

  setFilters(filters: GridFilterModel[]): void {
    this.collapsedIds.clear();
    this.filters.set(this.hydrateFilters(filters ?? []));
  }

  protected isNullaryOperation(operation: FilterOperations): boolean {
    return operation === FilterOperations.IS_NULL || operation === FilterOperations.IS_NOT_NULL;
  }

  protected isDateField(field: string): boolean {
    return field === 'createdAt';
  }

  protected getOperationOptions(field: string): SelectOption[] {
    return this.getAllowedOperations(field).map((op) => ({
      returnValue: op,
      displayValue: op,
    }));
  }

  protected getLookupOptions(field: string): SelectOption[] {
    if (field === 'priorityName' || field === 'priority') {
      return this.priorityOptions();
    }
    if (field === 'categoryName' || field === 'category') {
      return this.categoryOptions();
    }
    return [];
  }

  protected usesLookupSelect(field: string, operation: FilterOperations): boolean {
    return (
      (operation === FilterOperations.EQUAL || operation === FilterOperations.NOT_EQUAL) &&
      this.getLookupOptions(field).length > 0
    );
  }

  protected toDateInputValue(value: unknown): string {
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
      return value.slice(0, 10);
    }
    return '';
  }

  private getAllowedOperations(field: string): FilterOperations[] {
    return this.isDateField(field) ? this.dateOperations : this.textOperations;
  }

  protected onNodeCollapse(event: { node?: TreeNode<GridFilterModel> }): void {
    const key = event.node?.key;
    if (key) {
      this.collapsedIds.add(key);
    }
  }

  protected onNodeExpand(event: { node?: TreeNode<GridFilterModel> }): void {
    const key = event.node?.key;
    if (key) {
      this.collapsedIds.delete(key);
    }
  }

  handleAddFilter() {
    this.commitFilters((current) => [...current, this.createDefaultFilter()]);
  }

  private isMyTicketFilterExists():boolean{
    for (let filter of this.filters()){
      return filter.firstFilter.field == "requesterEmail" && filter.firstFilter.value == this._authService.currentUser?.email;
    }
    return false;
  }

  addGetMyTicketFilter(){
    if (this.isMyTicketFilterExists()){
      return;
    }
    let filter = this.createDefaultFilter();
    filter.firstFilter.field = "requesterEmail";
    filter.firstFilter.value = this._authService.currentUser!.email;
    filter.firstFilter.operation = FilterOperations.EQUAL
    this.commitFilters((current) => [...current, filter])
  }

  protected addRelation(id: string, relation: FilterRelation = FilterRelation.AND): void {
    this.collapsedIds.delete(id);
    this.commitFilters((current) =>
      this.updateFilterNode(current, id, (node) => ({
        ...node,
        relation: node.relation === FilterRelation.NULL ? relation : node.relation,
        children: [...node.children, this.createDefaultFilter()],
      })),
    );
  }

  protected updateRelation(id: string, relation: FilterRelation): void {
    this.commitFilters((current) =>
      this.updateFilterNode(current, id, (node) => ({
        ...node,
        relation,
      })),
    );
  }

  protected deleteRelation(id: string): void {
    this.commitFilters((current) =>
      this.updateFilterNode(current, id, (node) => ({
        ...node,
        relation: FilterRelation.NULL,
        children: [],
      })),
    );
  }

  protected deleteFilter(id: string): void {
    this.collapsedIds.delete(id);
    this.commitFilters((current) => this.removeFilterNode(current, id));
  }

  protected updateField(id: string, field: string): void {
    this.commitFilters((current) =>
      this.updateFilterNode(current, id, (node) => {
        const previousField = node.firstFilter.field;
        const allowedOperations = this.getAllowedOperations(field);
        const nextOperation = allowedOperations.includes(node.firstFilter.operation)
          ? node.firstFilter.operation
          : FilterOperations.EQUAL;

        let nextValue: GridFilterModel['firstFilter']['value'];
        if (this.isNullaryOperation(nextOperation)) {
          nextValue = null;
        } else if (this.usesLookupSelect(field, nextOperation)) {
          nextValue = this.getLookupOptions(field)[0].returnValue;
        } else if (
          this.isDateField(field) ||
          this.isDateField(previousField) ||
          this.getLookupOptions(previousField).length > 0
        ) {
          nextValue = '';
        } else {
          nextValue = node.firstFilter.value ?? '';
        }

        return {
          ...node,
          firstFilter: {
            ...node.firstFilter,
            field,
            operation: nextOperation,
            value: nextValue,
          },
        };
      }),
    );
  }

  protected updateOperation(id: string, operation: FilterOperations): void {
    this.commitFilters((current) =>
      this.updateFilterNode(current, id, (node) => {
        const field = node.firstFilter.field;
        let nextValue: GridFilterModel['firstFilter']['value'];

        if (this.isNullaryOperation(operation)) {
          nextValue = null;
        } else if (this.usesLookupSelect(field, operation)) {
          const lookupOptions = this.getLookupOptions(field);
          const currentValue =
            typeof node.firstFilter.value === 'string' ? node.firstFilter.value : '';
          const matchesOption = lookupOptions.some((opt) => opt.returnValue === currentValue);
          nextValue = matchesOption ? currentValue : lookupOptions[0].returnValue;
        } else {
          nextValue = node.firstFilter.value ?? '';
        }

        return {
          ...node,
          firstFilter: {
            ...node.firstFilter,
            operation,
            value: nextValue,
          },
        };
      }),
    );
  }

  protected updateValue(id: string, value: string): void {
    this.commitFilters((current) =>
      this.updateFilterNode(current, id, (node) => ({
        ...node,
        firstFilter: {
          ...node.firstFilter,
          value,
        },
      })),
    );
  }

  protected handleApplyFilters(): void {
    if (this.viewBusy()) {
      return;
    }
    this.applyFilters.emit(this.getFilterModel());
  }

  protected handleSaveView(): void {
    if (this.viewBusy() || this.filters().length === 0) {
      return;
    }
    this.saveView.emit({
      name: this.viewName().trim(),
      filters: this.getFilterModel(),
    });
  }

  protected handleUpdateView(): void {
    if (this.viewBusy() || !this.activeViewId() || this.filters().length === 0) {
      return;
    }
    this.updateView.emit({
      name: this.viewName().trim(),
      filters: this.getFilterModel(),
    });
  }

  protected handleDeleteView(): void {
    if (this.viewBusy() || !this.activeViewId()) {
      return;
    }
    this.deleteView.emit();
  }

  protected handleClearFilters(): void {
    if (this.viewBusy()) {
      return;
    }
    this.setFilters([]);
    this.viewName.set('');
    this.filtersChange.emit([]);
    this.clearFilters.emit();
  }

  protected closePanel(): void {
    this.isOpen.set(false);
  }

  private commitFilters(updater: (current: GridFilterModel[]) => GridFilterModel[]): void {
    const next = updater(this.filters());
    this.filters.set(next);
    this.filtersChange.emit(this.normalizeFilters(next));
  }

  private createDefaultFilter(): GridFilterModel {
    const defaultField = this.columnNames().at(0) ?? '';
    const defaultValue = this.usesLookupSelect(defaultField, FilterOperations.EQUAL)
      ? this.getLookupOptions(defaultField)[0].returnValue
      : '';

    return {
      id: this.generateId(),
      firstFilter: {
        field: defaultField,
        operation: FilterOperations.EQUAL,
        value: defaultValue,
      },
      relation: FilterRelation.NULL,
      children: [],
    };
  }

  private hydrateFilters(nodes: GridFilterModel[]): GridFilterModel[] {
    return this.normalizeFilters(nodes, true);
  }

  private normalizeFilters(
    nodes: GridFilterModel[],
    generateMissingIds = false,
  ): GridFilterModel[] {
    return nodes.map((node) => {
      const normalizedChildren = this.normalizeFilters(node.children ?? [], generateMissingIds);
      const relation =
        normalizedChildren.length === 0
          ? FilterRelation.NULL
          : !node.relation || node.relation === FilterRelation.NULL
            ? FilterRelation.AND
            : node.relation;

      return {
        id: generateMissingIds ? node.id || this.generateId() : node.id,
        firstFilter: {
          field: node.firstFilter.field,
          operation: node.firstFilter.operation,
          value: this.isNullaryOperation(node.firstFilter.operation)
            ? null
            : node.firstFilter.value,
        },
        relation,
        children: normalizedChildren,
      };
    });
  }

  private updateFilterNode(
    nodes: GridFilterModel[],
    targetId: string,
    updater: (node: GridFilterModel) => GridFilterModel,
  ): GridFilterModel[] {
    return nodes.map((node) => {
      if (node.id === targetId) {
        return updater(node);
      }
      if (node.children.length > 0) {
        return {
          ...node,
          children: this.updateFilterNode(node.children, targetId, updater),
        };
      }
      return node;
    });
  }

  private removeFilterNode(nodes: GridFilterModel[], targetId: string): GridFilterModel[] {
    return nodes
      .filter((node) => node.id !== targetId)
      .map((node) => {
        if (node.children.length === 0) {
          return node;
        }
        const nextChildren = this.removeFilterNode(node.children, targetId);
        return {
          ...node,
          children: nextChildren,
          relation: nextChildren.length === 0 ? FilterRelation.NULL : node.relation,
        };
      });
  }

  private toTreeNodes(filters: GridFilterModel[]): TreeNode<GridFilterModel>[] {
    return filters.map((filter) => ({
      key: filter.id,
      data: filter,
      expanded: !this.collapsedIds.has(filter.id),
      children: this.toTreeNodes(filter.children),
    }));
  }

  private generateId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}
