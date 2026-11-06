import { Injectable, inject, signal } from '@angular/core';
import { Observable, throwError, tap, finalize } from 'rxjs';
import { SalesService } from './sales.service';
import { SalesInvoiceDetailsDto } from '../models/sales.models';
import { ProcessSaleReturnRequest, SaleReturnResultDto } from '../models/returns.models';

/**
 * Returns & Customer Refunds Service
 * Younes Perfumes & Cosmetics POS System
 * Reference: Implementation-Plans/Frontend/13-RETURNS/RETURNS-MASTER-PLAN.md
 * Status: Formally Blocked on Backend Dependency GAP-01 (No ReturnsController).
 * Reuses existing SalesService to lookup original invoices.
 */
@Injectable({
  providedIn: 'root'
})
export class ReturnsService {
  private readonly salesService = inject(SalesService);

  readonly isBackendReady = signal<boolean>(false);
  readonly selectedInvoice = signal<SalesInvoiceDetailsDto | null>(null);
  readonly isLoading = signal<boolean>(false);
  readonly error = signal<string | null>(null);
  readonly backendGapNotice = signal<string>(
    'قسم المرتجعات في انتظار ربط واجهات السيرفر (POST /api/v1/returns). هذا النموذج يوضح مسار العمل المتوافق مع متطلبات المتجر (GAP-01).'
  );

  /**
   * Lookup original sales invoice using existing SalesService (GET /api/v1/sales/{id}/details)
   */
  lookupOriginalInvoice(invoiceId: number): Observable<SalesInvoiceDetailsDto> {
    this.isLoading.set(true);
    this.error.set(null);

    return this.salesService.getSalesInvoiceDetails(invoiceId).pipe(
      tap((invoice) => {
        this.selectedInvoice.set(invoice);
      }),
      finalize(() => this.isLoading.set(false))
    );
  }

  /**
   * Placeholder for future returns execution once backend provides ReturnsController (GAP-01).
   * Refuses execution with educational error notice instead of inventing fake endpoints.
   */
  processReturn(request: ProcessSaleReturnRequest): Observable<SaleReturnResultDto> {
    return throwError(() => ({
      status: 501,
      detail: 'واجهة السيرفر لتنفيذ المرتجعات (POST /api/v1/returns) غير متوفرة بعد — في انتظار اكتمال واجهات الباك إند (GAP-01).'
    }));
  }

  clearSelection(): void {
    this.selectedInvoice.set(null);
    this.error.set(null);
  }
}
