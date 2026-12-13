import { Component, input, model } from '@angular/core';

export interface SelectOption {
  displayValue: string;
  returnValue: string;
}

@Component({
  selector: 'app-select-list',
  imports: [],
  templateUrl: './select-list.html',
  styleUrl: './select-list.css',
})
export class SelectList {
  options = input.required<SelectOption[]>();
  defaultValue = input<string>('');
  value = model<string>('');
  ariaLabel = input<string>('Choose an option');

  protected onSelectChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.value.set(target.value);
  }
}
