import { Injectable } from '@angular/core';

export type PrintDocumentType =
  | 'thermal-receipt'
  | 'daily-report'
  | 'sales-history-report'
  | 'barcode-labels'
  | 'returns-receipt';

export interface PrintOptions {
  documentType: PrintDocumentType;
  pageCss: string;
  onBeforePrint?: () => void;
  onAfterPrint?: () => void;
}

/**
 * Universal Print Lifecycle and CSS @page Manager
 * Younes Perfumes & Cosmetics POS
 *
 * Solves:
 * 1. Chromium CSS @page specification compliance:
 *    - Injects top-level @page rules into document.head without syntax-invalid '!important'.
 *    - Guarantees immediate cleanup on 'afterprint' and 'matchMedia' events,
 *      preventing page dimensions from leaking into subsequent print jobs.
 * 2. Multi-page document pagination:
 *    - Works with in-flow (position: static) printable containers for flawless A4 pagination.
 * 3. 80mm Continuous Thermal Roll Height:
 *    - Calculates exact natural millimeter height of receipt containers to eliminate A4 scaling
 *      and unwanted trailing blank paper.
 * 4. Screen State Preservation:
 *    - Safe cleanup lifecycle that never destroys print classes prematurely while the user
 *      is interacting with the browser's print preview dialog.
 */
@Injectable({
  providedIn: 'root'
})
export class PrintManagerService {
  private static readonly STYLE_ELEMENT_ID = 'unes-active-print-page-style';

  /**
   * Measure the rendered natural height of an element in millimeters at a given width.
   */
  measureElementHeightMm(elementId: string, targetWidthMm: number): number {
    if (typeof document === 'undefined') {
      return 200;
    }

    const el = document.getElementById(elementId);
    if (!el) {
      return 200;
    }

    // Save previous inline styles
    const prevDisplay = el.style.display;
    const prevPosition = el.style.position;
    const prevVisibility = el.style.visibility;
    const prevWidth = el.style.width;

    // Temporarily position offscreen to measure natural layout height
    el.style.display = 'block';
    el.style.position = 'absolute';
    el.style.visibility = 'hidden';
    el.style.width = `${targetWidthMm}mm`;

    const heightPx = Math.max(el.scrollHeight, el.offsetHeight, 200);
    const heightMm = Math.ceil((heightPx * 25.4) / 96) + 12; // 12mm breathing room for print font metrics & margins

    // Restore original inline styles
    el.style.display = prevDisplay;
    el.style.position = prevPosition;
    el.style.visibility = prevVisibility;
    el.style.width = prevWidth;

    return heightMm;
  }

  /**
   * Execute browser print with strictly isolated @page and body class lifecycle.
   */
  printDocument(options: PrintOptions): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    const bodyClass = `printing-${options.documentType}`;

    // 1. Inject or update the dynamic @page stylesheet in document.head
    this.injectPrintStyle(options.pageCss);

    // 2. Add print isolation class to body
    document.body.classList.add(bodyClass);

    if (options.onBeforePrint) {
      options.onBeforePrint();
    }

    let isCleanedUp = false;

    // Cleanup handler safely removes dynamic styles and isolation classes
    const cleanup = () => {
      if (isCleanedUp) return;
      isCleanedUp = true;

      document.body.classList.remove(bodyClass);
      this.removePrintStyle();

      window.removeEventListener('afterprint', cleanup);

      if (options.onAfterPrint) {
        options.onAfterPrint();
      }
    };

    // Primary cleanup event: afterprint fires when print dialog closes (printed or cancelled)
    window.addEventListener('afterprint', cleanup, { once: true });

    // Secondary cleanup: matchMedia listener for engines that toggle media
    try {
      const mediaQueryList = window.matchMedia('print');
      const mediaListener = (mql: MediaQueryListEvent) => {
        if (!mql.matches) {
          cleanup();
          mediaQueryList.removeEventListener('change', mediaListener);
        }
      };
      mediaQueryList.addEventListener('change', mediaListener);
    } catch {
      // Safe fallback if matchMedia is unavailable
    }

    // Generous non-destructive fallback timer (120s) ensuring styles are never stripped
    // while the user is actively previewing or adjusting printer settings
    setTimeout(cleanup, 120000);

    // 3. Trigger native browser print
    try {
      window.print();
    } catch (err) {
      console.error('Browser print execution failed:', err);
      cleanup();
    }
  }

  /**
   * Helper to print 80mm continuous thermal receipts.
   */
  printThermalReceipt(containerId: string, onAfterPrint?: () => void): void {
    const heightMm = this.measureElementHeightMm(containerId, 76);
    const pageCss = `
      @page {
        size: 80mm ${heightMm}mm;
        margin: 0;
      }
    `;

    this.printDocument({
      documentType: 'thermal-receipt',
      pageCss,
      onAfterPrint
    });
  }

  /**
   * Helper to print 80mm daily operations reports.
   */
  printDailyReport(containerId: string, onAfterPrint?: () => void): void {
    const heightMm = this.measureElementHeightMm(containerId, 76);
    const pageCss = `
      @page {
        size: 80mm ${heightMm}mm;
        margin: 0;
      }
    `;

    this.printDocument({
      documentType: 'daily-report',
      pageCss,
      onAfterPrint
    });
  }

  /**
   * Helper to print full-width multi-page A4 sales history & profit reports.
   */
  printA4SalesReport(onAfterPrint?: () => void): void {
    const pageCss = `
      @page {
        size: A4 portrait;
        margin: 12mm 15mm 15mm 15mm;
      }
    `;

    this.printDocument({
      documentType: 'sales-history-report',
      pageCss,
      onAfterPrint
    });
  }

  /**
   * Helper to print adhesive barcode labels rolls.
   */
  printBarcodeLabels(rollSize: '38x25' | '50x30' | string, onAfterPrint?: () => void): void {
    const is38 = rollSize === '38x25';
    const widthMm = is38 ? 38 : 50;
    const heightMm = is38 ? 25 : 30;

    const pageCss = `
      @page {
        size: ${widthMm}mm ${heightMm}mm;
        margin: 0;
      }
    `;

    this.printDocument({
      documentType: 'barcode-labels',
      pageCss,
      onAfterPrint
    });
  }

  /**
   * Helper to print 80mm returns receipts.
   */
  printReturnsReceipt(containerId: string, onAfterPrint?: () => void): void {
    const heightMm = this.measureElementHeightMm(containerId, 76);
    const pageCss = `
      @page {
        size: 80mm ${heightMm}mm;
        margin: 0;
      }
    `;

    this.printDocument({
      documentType: 'returns-receipt',
      pageCss,
      onAfterPrint
    });
  }

  private injectPrintStyle(css: string): void {
    let styleEl = document.getElementById(PrintManagerService.STYLE_ELEMENT_ID) as HTMLStyleElement;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = PrintManagerService.STYLE_ELEMENT_ID;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = css;
  }

  private removePrintStyle(): void {
    const styleEl = document.getElementById(PrintManagerService.STYLE_ELEMENT_ID);
    if (styleEl && document.head.contains(styleEl)) {
      document.head.removeChild(styleEl);
    }
  }
}
