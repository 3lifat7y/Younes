/**
 * Returns & Customer Refunds Models (Backend Dependency Specification)
 * Younes Perfumes & Cosmetics POS System
 * Reference: Implementation-Plans/Frontend/13-RETURNS/RETURNS-MASTER-PLAN.md
 * Status: Blocked on Backend GAP-01 (Missing ReturnsController & Return Entity in PosSystem.Domain)
 */

export interface ReturnItemInput {
  productId: number;
  productName: string;
  quantitySold: number;
  quantityReturned: number;
  unitSellingPrice: number;
  refundTotal: number;
  selected: boolean;
}

export interface ProcessSaleReturnRequest {
  salesInvoiceId: number;
  reason: string;
  refundMethod: 'Cash' | 'ElectronicWallet' | 'CustomerCredit';
  items: Array<{
    productId: number;
    quantityReturned: number;
  }>;
}

export interface SaleReturnResultDto {
  returnInvoiceId: number;
  returnInvoiceNumber: string;
  salesInvoiceNumber: string;
  totalRefundAmount: number;
  refundMethod: string;
  returnedAtUtc: string;
  restoredItemsCount: number;
}
