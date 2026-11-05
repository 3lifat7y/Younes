import { Injectable, signal, NgZone, OnDestroy } from '@angular/core';

/**
 * Cairo Timezone Operational Date Service
 * Provides localized date/time formatting and real-time clock evaluated
 * strictly under 'Africa/Cairo' timezone for POS retail operations.
 * Reference: Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/HEADER-AND-TOPBAR-PLAN.md
 */
@Injectable({
  providedIn: 'root'
})
export class CairoDateService implements OnDestroy {
  readonly currentTimeFormatted = signal<string>(this.formatCurrentTime());
  private intervalId: number | null = null;

  constructor(private ngZone: NgZone) {
    this.startClock();
  }

  private startClock(): void {
    // Run interval outside Angular zone to prevent change detection every second
    this.ngZone.runOutsideAngular(() => {
      this.intervalId = window.setInterval(() => {
        const formatted = this.formatCurrentTime();
        // Update signal only inside Angular zone when changed
        this.ngZone.run(() => {
          this.currentTimeFormatted.set(formatted);
        });
      }, 1000);
    });
  }

  formatCurrentTime(date: Date = new Date()): string {
    try {
      const options: Intl.DateTimeFormatOptions = {
        timeZone: 'Africa/Cairo',
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      };
      return new Intl.DateTimeFormat('ar-EG', options).format(date);
    } catch {
      return date.toLocaleString('ar-EG');
    }
  }

  formatDateOnly(date: Date = new Date()): string {
    const options: Intl.DateTimeFormatOptions = {
      timeZone: 'Africa/Cairo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    };
    return new Intl.DateTimeFormat('ar-EG', options).format(date);
  }

  ngOnDestroy(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
    }
  }
}
