import { Routes } from '@angular/router';
import { EditTicket } from './features/tickets/pages/edit-ticket/edit-ticket';
import { CreateTicket } from './features/tickets/pages/create-ticket/create-ticket';
import { TicketList } from './features/tickets/pages/ticket-list/ticket-list';
import { Login } from './features/auth/pages/login/login';
import { Signup } from './features/auth/pages/signup/signup';
import { authGuard, guestGuard } from './core/guards/auth.guard';
import { TicketDetails } from './features/tickets/pages/ticket-details/ticket-details';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'tickets',
    pathMatch: 'full',
  },
  {
    path: 'login',
    component: Login,
    canActivate: [guestGuard],
  },
  {
    path: 'signup',
    component: Signup,
    canActivate: [guestGuard],
  },
  {
    path: 'tickets/new',
    component: CreateTicket,
    canActivate: [authGuard],
  },
  {
    path: 'tickets/:id/edit',
    component: EditTicket,
    canActivate: [authGuard],
  },
  {
    path: 'tickets/:id',
    component: TicketDetails,
    canActivate: [authGuard],
  },
  {
    path: 'tickets',
    component: TicketList,
    canActivate: [authGuard],
  },
  {
    path: '**',
    redirectTo: 'tickets',
  },
];
