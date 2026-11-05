# Screen Implementation Plan: Subsequent Payment Collection Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/09-SALES-CREDIT/SCREENS/OUTSTANDING-PAYMENT-COLLECTION-SCREEN.md`  
**Module:** Sales Credit (`09-SALES-CREDIT`)  
**Screen Name:** Invoice Subsequent Payment Collection  
**Route:** `/sales/credit/:id/pay` (or Modal / Slide-Over Drawer)  
**Author:** Senior Frontend Architect & Business Analyst  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Subsequent Payment Collection Screen / Modal (`OutstandingPaymentCollectionComponent` — `outstanding-payment-collection.component.ts`)
- **Module:** Sales Credit / Outstanding Payments
- **Purpose**: Enables a cashier to collect a subsequent partial or full payment against an existing, completed unpaid or partially paid sales invoice. Displays original invoice total, current paid amount, exact remaining amount, previous payment history, payment entry form (`Cash` or `ElectronicWallet`), and triggers updated thermal receipt reprinting upon completion.
- **Route**: `/sales/credit/:id/pay` (accessible via modal or dedicated route).
- **User Roles**: Single system role `Admin` assigned to all authenticated sessions.
- **Requirement References**: `REQ-CRD-02`, `REQ-CRD-03`, `DEC-04`, `DEC-07`, `DEC-08`, `DEC-12`.

---

## B. Screen Structure

```text
+-------------------------------------------------------------------------+
| [DRAWER / MODAL HEADER]                                                 |
| - Title: تحصيل دفعة على فاتورة مبيعات: INV-20261102-0018                |
| - Close Button: [X]                                                     |
+-------------------------------------------------------------------------+
| [INVOICE FINANCIAL STATUS CARD]                                         |
|                                                                         |
|  العميل المرتبط: طارق محمد (01122334455)                                |
|                                                                         |
|  إجمالي الفاتورة:         3,500.00 ج.م                                  |
|  المدفوع سابقاً:           2,000.00 ج.م                                  |
|  المتبقي للتحصيل:          1,500.00 ج.م  [مظلل بالذهب والأصفر]          |
+-------------------------------------------------------------------------+
| [PREVIOUS PAYMENTS AUDIT HISTORY] (Table of recorded payments)          |
|  - 02/11/2026 04:30م | دفعة أولى عند البيع (Cash)    | 2,000.00 ج.م     |
+-------------------------------------------------------------------------+
| [PAYMENT ENTRY FORM]                                                    |
|                                                                         |
|  المبلغ المراد تحصيله الآن (ج.م):                                       |
|  [ 1500.00                                   ]  [ زر سداد كامل المبلغ ] |
|                                                                         |
|  طريقة التحصيل:                                                         |
|  ( o ) نقداً (Cash)          (   ) محفظة إلكترونية (ElectronicWallet)   |
|                                                                         |
|  [ ! تنبيه نظام (DEC-08) ]:                                             |
|  هذه الدفعة تخص الفاتورة المحددة فقط وتخفض متبقي الفاتورة،             |
|  ولا تعدل رصيد حساب العميل المستقل تلقائياً.                            |
|                                                                         |
|  [ تأكيد تحصيل الدفعة وطباعة الإيصال المحّدث (Confirm Payment) ]         |
+-------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Surface**: Muted Purple background (`#30213D`), Purple Border (`#453157`), rounded $16\text{ px}$.
- **Remaining Amount Highlight**: Bold $28\text{ px}$ Golden Yellow text (`#F2BE45`).
- **Full Pay Quick Button**: Small Warm Gold outline pill (`border-[#D99B32] text-[#F2BE45]`). Clicking auto-fills the exact `RemainingAmount`.
- **System Invariant Alert**: Soft Amber banner (`bg-[#78350F]/40 border border-[#F59E0B]/50 text-[#FCD34D]`).
- **Submit Button**: Golden Yellow (`#F2BE45`) with Dark Purple text (`#1C1426`), size `lg`.

---

## D. User Interactions

1. **Auto-Fill Full Settle**: Clicking "سداد كامل المبلغ" immediately sets input to current `RemainingAmount`.
2. **Custom Partial Amount**: Typing a custom amount (e.g. `500.00`).
3. **Select Payment Method**: Radio toggle between `Cash` and `ElectronicWallet`.
4. **Submitting Payment**: Pressing confirm sends `POST /api/v1/pos/invoices/{id}/payments`.
5. **Success Handling**:
   - Updates invoice state: if remaining is now $0.00$, status becomes `Paid`.
   - Triggers updated 9-field thermal receipt printing (`GET /api/v1/pos/invoices/{id}/receipt`).
   - Displays success modal with updated balances and closes drawer.

---

## E. Data Requirements

### API Contract:
- **HTTP Method**: `POST`
- **Endpoint**: `/api/v1/pos/invoices/{id}/payments`
- **Request Body (`AddPaymentDto`)**:
  ```json
  {
    "amount": 1500.00,
    "paymentMethod": "Cash"
  }
  ```
- **Response Body (`PaymentResultDto`)**:
  ```json
  {
    "paymentId": 89,
    "invoiceId": 18,
    "amount": 1500.00,
    "paymentMethod": "Cash",
    "paidAmount": 3500.00,
    "remainingAmount": 0.00,
    "paymentStatus": "Paid"
  }
  ```

---

## F. Validation & Invariants

- **Overpayment Prohibition**: `Amount` must be $> 0$ and $\le \text{RemainingAmount}$. If user enters an amount greater than remaining, button is disabled with error: "المبلغ المدفوع يتجاوز المبلغ المتبقي على الفاتورة".
- **Payment Method Invariant**: Must be strictly `"Cash"` or `"ElectronicWallet"`.
- **Decoupled Customer Balance Invariant (DEC-08)**: The screen explicitly informs the cashier that customer balance is not modified.

---

## G. Screen States

1. **Initial**: Form loaded with remaining balance and preselected `Cash`.
2. **Submitting**: Spinner on submit button: "جاري تسجيل الدفعة وتحديث الفاتورة...".
3. **Success**: Toast: "تم تسجيل الدفعة بنجاح (المتبقي الجديد: 0.00 ج.م)". Thermal receipt dialog opens.
4. **Error (Overpayment / Conflict)**: Red banner with RFC 7807 error message from backend.

---

## H. Dependencies

- **Components**: `<app-button>`, `<app-input>`, `<app-modal>`, `<app-simple-receipt-preview>`.
- **Services**: `SalesCreditService`, `ThermalPrinterService`.

---

## I. Implementation Tasks

1. **Task 09-02-01**: Build `OutstandingPaymentCollectionComponent` (`outstanding-payment-collection.component.ts`) with financial summary panel and Reactive Form.
2. **Task 09-02-02**: Implement quick "سداد كامل المبلغ" auto-fill shortcut.
3. **Task 09-02-03**: Integrate `POST /api/v1/pos/invoices/{id}/payments` via `SalesCreditService`.
4. **Task 09-02-04**: Trigger automatic updated receipt generation and thermal print via `ThermalPrinterService`.

---

## J. Acceptance Criteria

- Subsequent payment updates the existing invoice without creating a new sale invoice.
- Invoices transition to `Paid` when remaining reaches zero.
- Customer `OutstandingBalance` is verified unchanged.
- Overpayments are rejected by both client validation and backend.
