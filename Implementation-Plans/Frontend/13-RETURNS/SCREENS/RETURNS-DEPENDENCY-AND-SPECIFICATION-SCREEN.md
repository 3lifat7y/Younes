# Screen Implementation Plan: Returns Workflow & Dependency Specification Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/13-RETURNS/SCREENS/RETURNS-DEPENDENCY-AND-SPECIFICATION-SCREEN.md`  
**Module:** Returns & Refunds (`13-RETURNS`)  
**Screen Name:** Sales Returns & Customer Refunds Console (Backend Dependency)  
**Route:** `/returns`  
**Author:** Senior Frontend Architect & Systems Analyst  
**Date:** November 5, 2026  
**Status:** BLOCKED / BACKEND DEPENDENCY  

---

## A. Screen Overview

- **Screen Name**: Returns Workflow & Dependency Specification Screen (`ReturnsWorkflowComponent` — `returns-workflow.component.ts`)
- **Module:** Returns & Refunds
- **Current Status**: **BLOCKED ON BACKEND IMPLEMENTATION**. The existing backend has no `ReturnsController` or return database entities.
- **Purpose**: Defines the comprehensive target user interface for processing customer returns once backend support is deployed. In the interim, displays an informative architectural dependency banner.
- **Route**: `/returns`
- **User Roles**: Authenticated POS Operator (System role `Admin`).
- **Requirement References**: `REQ-RET-01` (Gap), `DEC-12`.

---

## B. Target Screen Structure (Post-Unblocking)

```text
+-----------------------------------------------------------------------------------------+
| [RETURNS CONSOLE HEADER]                                                                |
| - Title: مرتجعات المبيعات واسترداد المبالغ (Sales Returns & Refunds)                    |
| - Status Badge: [⚠️ في انتظار اكتمال واجهات السيرفر - Backend Dependency]               |
+-----------------------------------------------------------------------------------------+
| [STEP 1: LOOKUP ORIGINAL COMPLETED SALES INVOICE]                                       |
|  أدخل رقم فاتورة المبيعات الأصلية أو امسح باركود الإيصال:                               |
|  [ ||||| INV-20261105-0042                                          ]  [ زر فحص الفاتورة]|
+-----------------------------------------------------------------------------------------+
| [STEP 2: SELECT RETURNABLE LINE ITEMS] (Table of items on original invoice)             |
| +-------------------------------------------------------------------------------------+ |
| | اختر | اسم المنتج          | الكمية المباعة | المرتجع سابقاً | كمية الإرجاع | سعر الوحدة| الإجمالي | |
| |------+---------------------+----------------+----------------+--------------+-----------+----------| |
| | [X]  | عطر رويال عود 100مل | 2              | 0              | [-] [ 1 ] [+]| 850.00 ج.م| 850.00 ج | |
| | [ ]  | مسك الختام 50مل     | 1              | 0              | [-] [ 0 ] [+]| 450.00 ج.م|   0.00 ج | |
| +-------------------------------------------------------------------------------------+ |
+-----------------------------------------------------------------------------------------+
| [STEP 3: REFUND METHOD & REASON]                                                        |
|                                                                                         |
|  إجمالي المبلغ المسترد للعميل: 850.00 ج.م                                               |
|                                                                                         |
|  طريقة استرداد المبلغ:                                                                  |
|  ( o ) نقداً من الخزينة (Cash)   (   ) محفظة إلكترونية   (   ) إضافة لرصيد حساب العميل  |
|                                                                                         |
|  سبب الإرجاع: [ عيب في بخاخ العبوة / استبدال بناء على رغبة العميل                     ] |
|                                                                                         |
|  [ تأكيد عملية الإرجاع واستعادة المخزون وطباعة إيصال المرتجع ]                          |
+-----------------------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Dependency Banner (Current State)**: Deep Indigo background (`#1E1B4B`) with Warm Gold border (`#F2BE45`), displaying explicit notice:
  > "قسم المرتجعات قيد التطوير التقني: في انتظار ربط واجهات السيرفر (POST /api/v1/returns). هذا النموذج التفاعلي يوضح مسار العمل المتوافق مع متطلبات المتجر."
- **Return Table**: Dark Purple surface (`#1C1426`), Muted Purple header (`#30213D`).

---

## D. User Interactions (Target Design)

1. **Inputting Original Invoice Number**: Cashier types or scans receipt barcode.
2. **Item Selection**: Checkbox activates line item for return.
3. **Quantity Selector**: Restricts return quantity strictly to $\text{ReturnQty} \le (\text{SoldQty} - \text{PreviouslyReturnedQty})$.
4. **Selecting Refund Tender**: Cash, ElectronicWallet, or Credit to Customer Balance.
5. **Submitting Return**: Will call `POST /api/v1/returns` once implemented.

---

## E. Data Requirements (Target Contracts Required)

```typescript
// Target Request Contract needed from Backend
export interface ProcessSaleReturnRequest {
  salesInvoiceId: number;
  reason: string;
  refundMethod: 'Cash' | 'ElectronicWallet' | 'CustomerCredit';
  items: Array<{
    productId: number;
    quantityReturned: number;
  }>;
}

// Target Response Contract needed from Backend
export interface SaleReturnResultDto {
  returnInvoiceId: number;
  returnInvoiceNumber: string;
  salesInvoiceNumber: string;
  totalRefundAmount: decimal;
  refundMethod: string;
  returnedAtUtc: string;
  restoredItemsCount: number;
}
```

---

## F. Validation Rules (Target Design)

- **Original Invoice Status**: Must be `Completed`. Returns cannot be processed against `Draft` invoices.
- **Quantity Bounds**: Cannot return 0 items. Quantity returned cannot exceed quantity sold.
- **Stock Restoration Invariant**: Backend must increment `InventoryItems.AvailableQuantity` atomically upon confirmation.

---

## G. Screen States

1. **Current State (Blocked Dependency)**: Renders architectural explanation card with link to `RETURNS-MASTER-PLAN.md`.
2. **Target State (Unblocked)**: Full three-step stepper wizard (Lookup $\rightarrow$ Select Items $\rightarrow$ Confirm Refund).

---

## H. Dependencies

- **Backend Dependency**: Requires backend team to implement `ReturnsController` and schema (GAP-01).
- **Components**: `<app-data-table>`, `<app-button>`, `<app-input>`, `<app-badge>`.
- **Services**: `ReturnsService` (stubbed pending backend GAP-01), `SalesService`.

---

## I. Implementation Tasks

1. **Task 13-01-01**: Build `ReturnsWorkflowComponent` (`returns-workflow.component.ts`) displaying the current Backend Dependency notification.
2. **Task 13-01-02**: Scaffold target three-step return UI components ready for endpoint binding.
3. **Task 13-01-03**: Integrate with `SalesService.getSalesInvoiceDetails` to test original invoice lookup.

---

## J. Acceptance Criteria

- Dependency gap is documented transparently without mock or fake endpoints.
- UI components reflect approved retail returns workflow.
- System is prepared for immediate endpoint integration once backend is extended.
