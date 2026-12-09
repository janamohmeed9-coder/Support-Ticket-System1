import { Routes } from '@angular/router';
import { EditTicket } from './features/tickets/pages/edit-ticket/edit-ticket';
import { CreateTicket } from './features/tickets/pages/create-ticket/create-ticket';
import { TicketList } from './features/tickets/pages/ticket-list/ticket-list';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'tickets/new',
    pathMatch: 'full'
  },
  {
    path: 'tickets/new',
    component: CreateTicket
  },
  {
    path: 'tickets',
    component: TicketList
  },
  {
    path: '**',
    redirectTo: 'tickets/new'
  },
  {
  path: 'tickets/:id/edit',
  component: EditTicket
}
];