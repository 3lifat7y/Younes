import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TokenStorageService } from './token-storage.service';
import { LoginRequest, LoginResponseDto } from '../models/auth.models';

/**
 * Core Authentication Service
 * Governs Shared System PIN login, JWT session claims, and single Admin role management.
 * Persists operator claims across sessionStorage and localStorage so page refreshes and
 * PWA standalone restarts maintain authentication seamlessly.
 * Reference: Implementation-Plans/Frontend/06-AUTHENTICATION/AUTHENTICATION-MASTER-PLAN.md
 */
@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly tokenStorage = inject(TokenStorageService);

  private readonly userStorageKey = 'younes_pos_user_info';

  /**
   * Reactive signal holding the currently active token
   */
  readonly token = this.tokenStorage.token;

  /**
   * Computed boolean indicating if an authenticated session is active
   */
  readonly isAuthenticated = computed(() => this.tokenStorage.hasToken());

  /**
   * Single system authorization role: 'Admin' per DEC-09 & DEC-12
   */
  readonly userRole = signal<string | null>(this.getStoredRole());

  /**
   * System operator identity name: 'System'
   */
  readonly username = signal<string | null>(this.getStoredUsername());

  /**
   * UTC session expiration timestamp
   */
  readonly expiresAtUtc = signal<string | null>(this.getStoredExpiration());

  /**
   * Authenticate with the Shared System PIN (6–8 numeric digits)
   * Calls POST /api/v1/auth/login
   */
  loginWithPin(pin: string): Observable<LoginResponseDto> {
    const payload: LoginRequest = { pin };
    const url = `${environment.apiBaseUrl}/auth/login`;

    return this.http.post<LoginResponseDto>(url, payload).pipe(
      tap((response) => {
        this.saveAuthSession(response);
      })
    );
  }

  /**
   * Fetch current authenticated operator profile
   * Calls GET /api/v1/auth/me
   */
  getCurrentUser(): Observable<unknown> {
    const url = `${environment.apiBaseUrl}/auth/me`;
    return this.http.get(url);
  }

  /**
   * Clear active JWT credentials from memory and browser storage
   */
  clearSession(): void {
    this.tokenStorage.clearToken();
    try {
      sessionStorage.removeItem(this.userStorageKey);
      localStorage.removeItem(this.userStorageKey);
    } catch {
      // Fallback
    }
    this.userRole.set(null);
    this.username.set(null);
    this.expiresAtUtc.set(null);
  }

  /**
   * Explicit manual user logout
   */
  logout(): void {
    this.clearSession();
    this.router.navigate(['/login']);
  }

  private saveAuthSession(response: LoginResponseDto): void {
    this.tokenStorage.setToken(response.token);
    this.userRole.set(response.role || 'Admin');
    this.username.set(response.username || 'System');
    this.expiresAtUtc.set(response.expiresAtUtc);

    const userInfo = {
      role: response.role || 'Admin',
      username: response.username || 'System',
      expiresAtUtc: response.expiresAtUtc
    };

    try {
      const serialized = JSON.stringify(userInfo);
      sessionStorage.setItem(this.userStorageKey, serialized);
      localStorage.setItem(this.userStorageKey, serialized);
    } catch {
      // Memory fallback
    }
  }

  private getStoredRole(): string | null {
    const info = this.getStoredUserInfo();
    return info?.role ?? (this.tokenStorage.hasToken() ? 'Admin' : null);
  }

  private getStoredUsername(): string | null {
    const info = this.getStoredUserInfo();
    return info?.username ?? (this.tokenStorage.hasToken() ? 'System' : null);
  }

  private getStoredExpiration(): string | null {
    const info = this.getStoredUserInfo();
    return info?.expiresAtUtc ?? null;
  }

  private getStoredUserInfo(): { role?: string; username?: string; expiresAtUtc?: string } | null {
    try {
      const data = sessionStorage.getItem(this.userStorageKey) || localStorage.getItem(this.userStorageKey);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }
}
