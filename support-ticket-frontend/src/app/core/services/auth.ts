import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AuthRequest, AuthUser } from '../models/auth.model';

const STORAGE_KEY = 'supportly_user';

@Injectable({
  providedIn: 'root',
})
export class AuthService {

  private readonly authUrl = 'http://localhost:8080/api/auth';
  private readonly _user = signal<AuthUser | null>(this.readStoredUser());

  readonly user = this._user.asReadonly();

  constructor(private http: HttpClient) {}

  get currentUser(): AuthUser | null {
    return this._user();
  }

  isLoggedIn(): boolean {
    return this._user() !== null;
  }

  signup(request: AuthRequest): Observable<AuthUser> {
    return this.http.post<AuthUser>(`${this.authUrl}/signup`, request).pipe(
      tap((user) => this.persistUser(user))
    );
  }

  login(request: AuthRequest): Observable<AuthUser> {
    return this.http.post<AuthUser>(`${this.authUrl}/login`, request).pipe(
      tap((user) => this.persistUser(user))
    );
  }

  logout(): void {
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
      if (typeof parsed.userId === 'number' && typeof parsed.email === 'string') {
        return { userId: parsed.userId, email: parsed.email };
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
    return null;
  }
}
