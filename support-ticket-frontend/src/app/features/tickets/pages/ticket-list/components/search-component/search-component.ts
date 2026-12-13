import { Component, DestroyRef, inject, OnInit, output, signal } from '@angular/core';
import { debounceTime, distinctUntilChanged, Subject, switchMap, tap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-search-component',
  imports: [],
  templateUrl: './search-component.html',
  styleUrl: './search-component.css',
})
export class SearchComponent implements OnInit {
  searchSubject = new Subject<string>();
  destroyRef = inject(DestroyRef);
  searchChange = output<string>();

  ngOnInit(): void {
    this.searchSubject
      .pipe(
        debounceTime(1000),
        tap(s => this.searchChange.emit(s)),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

  onInputChange(e: Event) {
    this.searchSubject.next((e.target! as HTMLInputElement).value);
  }
}
