import { Injectable, signal } from '@angular/core';

export interface SessionSnapshot {
  previousRoute: string;
  queryParams?: Record<string, string>;
  activeSalesDraftId?: number | null;
  savedAtUtc: string;
}

/**
 * Session Restoration Service
 * Captures non-sensitive navigation state, query filters, and working Sales Draft ID
 * prior to a lock event, and restores them seamlessly upon re-authentication without duplication.
 * Strictly prevents capturing /login routes to avoid circular redirect loops.
 * Reference: Implementation-Plans/Frontend/06-AUTHENTICATION/AUTHENTICATION-MASTER-PLAN.md
 */
@Injectable({
  providedIn: 'root'
})
export class SessionRestorationService {
  private readonly snapshotStorageKey = 'younes_pos_session_snapshot';
  private readonly cartRecoveryStorageKey = 'pos_cart_temp_recovery';

  readonly activeDraftId = signal<number | null>(this.getInitialDraftId());

  saveSnapshot(route: string, queryParams?: Record<string, string>, activeDraftId?: number | null): void {
    if (!route || route === '/login' || route.startsWith('/login')) {
      return;
    }

    const snapshot: SessionSnapshot = {
      previousRoute: route,
      queryParams: queryParams || {},
      activeSalesDraftId: activeDraftId ?? this.activeDraftId(),
      savedAtUtc: new Date().toISOString()
    };

    if (activeDraftId !== undefined) {
      this.activeDraftId.set(activeDraftId);
    }

    try {
      sessionStorage.setItem(this.snapshotStorageKey, JSON.stringify(snapshot));
    } catch {
      // Memory fallback
    }
  }

  getSnapshot(): SessionSnapshot | null {
    try {
      const data = sessionStorage.getItem(this.snapshotStorageKey);
      if (!data) return null;
      const parsed: SessionSnapshot = JSON.parse(data);
      if (parsed.previousRoute && parsed.previousRoute.startsWith('/login')) {
        this.clearSnapshot();
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  clearSnapshot(): void {
    this.activeDraftId.set(null);
    try {
      sessionStorage.removeItem(this.snapshotStorageKey);
    } catch {
      // Fallback
    }
  }

  clearActiveDraft(): void {
    this.activeDraftId.set(null);
    this.clearSnapshot();
  }

  saveTemporaryCart(cartPayload: unknown): void {
    try {
      sessionStorage.setItem(this.cartRecoveryStorageKey, JSON.stringify(cartPayload));
    } catch {
      // Fallback
    }
  }

  getTemporaryCart(): unknown | null {
    try {
      const data = sessionStorage.getItem(this.cartRecoveryStorageKey);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }

  clearTemporaryCart(): void {
    try {
      sessionStorage.removeItem(this.cartRecoveryStorageKey);
    } catch {
      // Fallback
    }
  }

  private getInitialDraftId(): number | null {
    const snap = this.getSnapshot();
    return snap?.activeSalesDraftId ?? null;
  }
}
