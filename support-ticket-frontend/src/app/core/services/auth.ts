import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AuthRequest, AuthUser } from '../models/auth.model';

const STORAGE_KEY = 'supportly_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly authUrl = 'http://localhost:8080/api/auth';
  private readonly _user = signal<AuthUser | null>(this.readStoredUser());

  readonly user = this._user.asReadonly();

  constructor(private http: HttpClient) {}

  get currentUser(): AuthUser | null {
    return this._user();
  }

  get token(): string | null {
    return this._user()?.token ?? null;
  }

  isLoggedIn(): boolean {
    const user = this._user();
    return !!user?.token && !this.isTokenExpired(user.token);
  }

  signup(request: AuthRequest): Observable<AuthUser> {
    return this.http
      .post<AuthUser>(`${this.authUrl}/register`, request)
      .pipe(tap((user) => this.persistUser(user)));
  }

  login(request: AuthRequest): Observable<AuthUser> {
    return this.http
      .post<AuthUser>(`${this.authUrl}/login`, request)
      .pipe(tap((user) => this.persistUser(user)));
  }

  logout(): void {
    console.trace('[auth] logout called');
    this._user.set(null);
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  private persistUser(user: AuthUser): void {
    this._user.set(user);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    }
  }

  private readStoredUser(): AuthUser | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    try {
      const parsed = JSON.parse(raw) as Partial<AuthUser>;
      if (typeof parsed.token === 'string' && !this.isTokenExpired(parsed.token)) {
        return parsed as AuthUser;
      }
    } catch (e) {
    }
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
  private isTokenExpired(token: string): boolean {
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return typeof payload.exp === 'number' && payload.exp * 1000 < Date.now();
    } catch {
      return true;
    }
  }
}
