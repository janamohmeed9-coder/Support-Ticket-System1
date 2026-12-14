import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DependencyGraphResponse } from '../models/DependencyGraphResponse';

@Injectable({ providedIn: 'root' })
export class DependencyService {
  private readonly url = 'http://localhost:8080/api/dependency';

  constructor(private http: HttpClient) {}

  getDirect(ticketId: number): Observable<number[]> {
    return this.http.get<number[]>(`${this.url}/${ticketId}`);
  }
  getDiagramById(ticketId: number): Observable<DependencyGraphResponse> {
    return this.http.get<DependencyGraphResponse>(`${this.url}/diagram/${ticketId}`);
  }

  save(ticketId: number, blockedTicketIds: number[]): Observable<number[]> {
    return this.http.put<number[]>(`${this.url}/${ticketId}`, { blockedTicketIds });
  }
}
