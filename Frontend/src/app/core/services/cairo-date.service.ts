import { Injectable, signal, NgZone, OnDestroy } from '@angular/core';

/**
 * Utility to convert any Arabic-Indic numerals (٠-٩) to English numerals (0-9)
 */
export function toEnglishDigits(str: string): string {
  if (!str) return '';
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return str.replace(/[٠-٩]/g, (w) => arabicDigits.indexOf(w).toString());
}

/**
 * Cairo Timezone Operational Date Service
 * Provides localized date/time formatting and real-time clock evaluated
 * strictly under 'Africa/Cairo' timezone for POS retail operations.
 * Enforces English digits (0-9) across all date and time outputs.
 * Reference: Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/HEADER-AND-TOPBAR-PLAN.md
 */
@Injectable({
  providedIn: 'root'
})
export class CairoDateService implements OnDestroy {
  readonly currentTimeFormatted = signal<string>(this.formatCurrentTime());
  readonly currentDateFormatted = signal<string>(this.formatDateOnlyWithDay());
  readonly currentTimeOnlyFormatted = signal<string>(this.formatTimeOnly());
  private intervalId: number | null = null;

  constructor(private ngZone: NgZone) {
    this.startClock();
  }

  private startClock(): void {
    // Run interval outside Angular zone to prevent change detection every second
    this.ngZone.runOutsideAngular(() => {
      this.intervalId = window.setInterval(() => {
        const fullTime = this.formatCurrentTime();
        const dateOnly = this.formatDateOnlyWithDay();
        const timeOnly = this.formatTimeOnly();
        // Update signals inside Angular zone
        this.ngZone.run(() => {
          this.currentTimeFormatted.set(fullTime);
          this.currentDateFormatted.set(dateOnly);
          this.currentTimeOnlyFormatted.set(timeOnly);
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
        hour12: true,
        numberingSystem: 'latn'
      };
      return toEnglishDigits(new Intl.DateTimeFormat('ar-EG-u-nu-latn', options).format(date));
    } catch {
      return toEnglishDigits(date.toLocaleString('ar-EG'));
    }
  }

  formatDateOnlyWithDay(date: Date = new Date()): string {
    try {
      const options: Intl.DateTimeFormatOptions = {
        timeZone: 'Africa/Cairo',
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        numberingSystem: 'latn'
      };
      return toEnglishDigits(new Intl.DateTimeFormat('ar-EG-u-nu-latn', options).format(date));
    } catch {
      return toEnglishDigits(date.toLocaleDateString('ar-EG'));
    }
  }

  formatTimeOnly(date: Date = new Date()): string {
    try {
      const options: Intl.DateTimeFormatOptions = {
        timeZone: 'Africa/Cairo',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
        numberingSystem: 'latn'
      };
      return toEnglishDigits(new Intl.DateTimeFormat('ar-EG-u-nu-latn', options).format(date));
    } catch {
      return toEnglishDigits(date.toLocaleTimeString('ar-EG'));
    }
  }

  formatDateOnly(date: Date = new Date()): string {
    try {
      const options: Intl.DateTimeFormatOptions = {
        timeZone: 'Africa/Cairo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        numberingSystem: 'latn'
      };
      return toEnglishDigits(new Intl.DateTimeFormat('ar-EG-u-nu-latn', options).format(date));
    } catch {
      return toEnglishDigits(date.toLocaleDateString('ar-EG'));
    }
  }

  ngOnDestroy(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
    }
  }
}
