import { TestBed } from '@angular/core/testing';
import { ReturnsService } from './returns.service';
import { SalesService } from './sales.service';
import { of } from 'rxjs';
import { SalesInvoiceDetailsDto } from '../models/sales.models';
import { ProcessSaleReturnRequest } from '../models/returns.models';

describe('ReturnsService (GAP-01 Backend Dependency Audit)', () => {
  let service: ReturnsService;
  let salesServiceSpy: jasmine.SpyObj<SalesService>;

  const mockInvoiceDetails: SalesInvoiceDetailsDto = {
    id: 101,
    invoiceNumber: 'INV-20261106-0001',
    invoiceDateTimeLocal: '2026-11-06 12:00:00',
    totalAmount: 1500.0,
    paidAmount: 1500.0,
    remainingAmount: 0.0,
    status: 'Completed',
    paymentStatus: 'Paid',
    customerName: 'عميل نقدي',
    items: [
      {
        productId: 10,
        productName: 'عطر يونس مسك',
        quantitySold: 2,
        sellingPricePerUnit: 750.0,
        lineTotal: 1500.0
      }
    ]
  };

  beforeEach(() => {
    salesServiceSpy = jasmine.createSpyObj('SalesService', ['getSalesInvoiceDetails']);
    salesServiceSpy.getSalesInvoiceDetails.and.returnValue(of(mockInvoiceDetails));

    TestBed.configureTestingModule({
      providers: [
        ReturnsService,
        { provide: SalesService, useValue: salesServiceSpy }
      ]
    });

    service = TestBed.inject(ReturnsService);
  });

  it('should be created and document GAP-01 dependency status', () => {
    expect(service).toBeTruthy();
    expect(service.isBackendReady()).toBeFalse();
    expect(service.backendGapNotice()).toContain('GAP-01');
    expect(service.selectedInvoice()).toBeNull();
  });

  it('should lookup original completed invoice via SalesService', () => {
    service.lookupOriginalInvoice(101).subscribe((invoice) => {
      expect(invoice).toEqual(mockInvoiceDetails);
      expect(service.selectedInvoice()).toEqual(mockInvoiceDetails);
    });

    expect(salesServiceSpy.getSalesInvoiceDetails).toHaveBeenCalledWith(101);
  });

  it('should reject processReturn with 501 Not Implemented per GAP-01', (done) => {
    const request: ProcessSaleReturnRequest = {
      salesInvoiceId: 101,
      reason: 'عيب تصنيع في العبوة',
      refundMethod: 'Cash',
      items: [{ productId: 10, quantityReturned: 1 }]
    };

    service.processReturn(request).subscribe({
      next: () => fail('Should have rejected'),
      error: (err) => {
        expect(err.status).toBe(501);
        expect(err.detail).toContain('GAP-01');
        done();
      }
    });
  });

  it('should clear selected invoice and error', () => {
    service.lookupOriginalInvoice(101).subscribe();
    expect(service.selectedInvoice()).not.toBeNull();

    service.clearSelection();
    expect(service.selectedInvoice()).toBeNull();
  });
});
