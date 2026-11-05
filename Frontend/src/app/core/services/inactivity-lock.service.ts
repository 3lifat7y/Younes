import { Injectable, NgZone, inject, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { LockService } from './lock.service';
import { SessionRestorationService } from './session-restoration.service';
import { CairoDateService } from './cairo-date.service';
import { ToastService } from './toast.service';
import { environment } from '../../../environments/environment';

/**
 * Inactivity Auto Lock Watchdog Service
 * Continuously monitors physical human user interactions outside NgZone.
 * Automatically locks the terminal after exactly 10 minutes (600,000 ms) of inactivity (DEC-13).
 * Reference: Implementation-Plans/Frontend/06-AUTHENTICATION/AUTHENTICATION-MASTER-PLAN.md
 */
@Injectable({
  providedIn: 'root'
})
export class InactivityLockService implements OnDestroy {
  private readonly ngZone = inject(NgZone);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly lockService = inject(LockService);
  private readonly restoration = inject(SessionRestorationService);
  private readonly cairoDate = inject(CairoDateService);
  private readonly toastService = inject(ToastService);

  private readonly timeoutMs = environment.inactivityTimeoutMs || 600000; // 10 minutes = 600,000 ms
  private readonly throttleMs = 1000; // Throttle timestamp updates to 1 sec

  private lastActivityTimestamp: number = Date.now();
  private timerId: number | null = null;
  private isListening = false;
  private unlistenFns: Array<() => void> = [];

  constructor() {
    this.initWatchdog();
  }

  /**
   * Initialize watchdog event listeners outside Angular Zone
   */
  initWatchdog(): void {
    if (this.isListening) {
      return;
    }

    this.lastActivityTimestamp = Date.now();
    this.isListening = true;

    this.ngZone.runOutsideAngular(() => {
      const activityEvents = [
        'mousemove',
        'mousedown',
        'keydown',
        'touchstart',
        'touchmove',
        'pointerdown',
        'scroll'
      ];

      const onActivity = () => this.recordActivity();

      activityEvents.forEach((eventName) => {
        window.addEventListener(eventName, onActivity, { passive: true });
        this.unlistenFns.push(() => window.removeEventListener(eventName, onActivity));
      });

      // Handle operating system sleep / tab visibility changes
      const onVisibilityChange = () => this.handleVisibilityChange();
      document.addEventListener('visibilitychange', onVisibilityChange);
      window.addEventListener('focus', onVisibilityChange);

      this.unlistenFns.push(() => {
        document.removeEventListener('visibilitychange', onVisibilityChange);
        window.removeEventListener('focus', onVisibilityChange);
      });

      this.scheduleTimer(this.timeoutMs);
    });
  }

  /**
   * Record genuine physical human user interaction (throttled to 1000ms)
   */
  recordActivity(): void {
    const now = Date.now();
    if (now - this.lastActivityTimestamp > this.throttleMs) {
      this.lastActivityTimestamp = now;
      this.rescheduleTimer();
    }
  }

  /**
   * Execute immediate terminal lock workflow
   */
  executeLock(reason: 'AutoLock' | 'Manual'): void {
    // Only lock if currently authenticated and not already on /login
    if (!this.authService.isAuthenticated()) {
      return;
    }

    const currentUrl = this.router.url;
    const cairoTime = this.cairoDate.formatCurrentTime();

    // 1. Capture non-sensitive navigation state and active draft
    this.restoration.saveSnapshot(currentUrl);

    // 2. Set lock state and reason
    this.lockService.lockTerminal(reason, cairoTime);

    // 3. Completely purge JWT and active session claims
    this.authService.clearSession();

    // 4. Navigate inside NgZone to /login
    this.ngZone.run(() => {
      this.toastService.showWarning(
        reason === 'AutoLock'
          ? 'تم قفل نقطة البيع تلقائياً لعدم النشاط (10 دقائق)'
          : 'تم قفل نقطة البيع يدوياً'
      );
      this.router.navigate(['/login'], {
        queryParams: { locked: reason === 'AutoLock' ? 'auto' : 'manual' }
      });
    });
  }

  private handleVisibilityChange(): void {
    if (document.visibilityState === 'visible' && this.authService.isAuthenticated()) {
      const elapsed = Date.now() - this.lastActivityTimestamp;
      if (elapsed >= this.timeoutMs) {
        this.executeLock('AutoLock');
      } else {
        this.scheduleTimer(this.timeoutMs - elapsed);
      }
    }
  }

  private rescheduleTimer(): void {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
    }
    this.scheduleTimer(this.timeoutMs);
  }

  private scheduleTimer(delayMs: number): void {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
    }

    this.timerId = window.setTimeout(() => {
      this.ngZone.run(() => {
        this.executeLock('AutoLock');
      });
    }, Math.max(100, delayMs));
  }

  ngOnDestroy(): void {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
    }
    this.unlistenFns.forEach((unlisten) => unlisten());
    this.unlistenFns = [];
    this.isListening = false;
  }
}
