import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Ticket as TicketModel } from '../models/ticket.model';
import { CreateTicketRequest } from '../models/create-ticket.model';
import { LookupOption } from '../models/lookup-option.model';
import { GridFilterModel } from '../models/filter-model';

@Injectable({
  providedIn: 'root',
})
export class Ticket {

  private baseApiUrl = 'http://localhost:8080/api';
  private apiUrl = `${this.baseApiUrl}/tickets`;

  constructor(private http: HttpClient) {}

  getAllTickets(): Observable<TicketModel[]> {
    return this.http.get<TicketModel[]>(this.apiUrl);
  }

  createTicket(request: CreateTicketRequest): Observable<TicketModel> {
    return this.http.post<TicketModel>(this.apiUrl, request);
  }

  getTicketById(id: number): Observable<TicketModel> {
    return this.http.get<TicketModel>(`${this.apiUrl}/${id}`);
  }

  updateTicket(id: number, request: CreateTicketRequest): Observable<TicketModel> {
    return this.http.put<TicketModel>(`${this.apiUrl}/${id}`, request);
  }

  deleteTicket(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  getCategories(): Observable<LookupOption[]> {
    return this.http.get<LookupOption[]>(`${this.baseApiUrl}/categories`);
  }

  getPriorities(): Observable<LookupOption[]> {
    return this.http.get<LookupOption[]>(`${this.baseApiUrl}/priorities`);
  }

  getTicketContaining(text: string): Observable<TicketModel[]>{
    return this.http.get<TicketModel[]>(`${this.baseApiUrl}/tickets?title=${text}`);
  }

  getTicketByFilter(filterRequest: GridFilterModel[]):Observable<TicketModel[]>{
    return this.http.post<TicketModel[]>(`${this.baseApiUrl}/tickets/filter`, filterRequest);
  }
}
