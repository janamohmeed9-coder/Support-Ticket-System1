import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { FilterViewRequest, SavedView } from '../models/saved-view.model';

@Injectable({
  providedIn: 'root',
})
export class FilterService {
  private readonly apiUrl = 'http://localhost:8080/api/filters';

  constructor(private http: HttpClient) {}

  getSavedViews(): Observable<SavedView[]> {
    return this.http.get<SavedView[]>(this.apiUrl);
  }

  createSavedView(request: FilterViewRequest): Observable<SavedView> {
    return this.http.post<SavedView>(this.apiUrl, request);
  }

  editSavedView(id: number, request: FilterViewRequest): Observable<SavedView> {
    return this.http.put<SavedView>(`${this.apiUrl}/${id}`, request);
  }

  deleteSavedView(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
