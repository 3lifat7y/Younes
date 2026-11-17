# Sales Credit / Outstanding Payments Master Implementation Plan
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/09-SALES-CREDIT/SALES-CREDIT-MASTER-PLAN.md`  
**Module:** Sales Credit / Outstanding Sales Payments (`09-SALES-CREDIT`)  
**Author:** Senior Frontend Architect & Business Analyst  
**Date:** November 5, 2026  
**Status:** Approved Master Plan  

---

## 1. Overview & Business Invariant

In retail perfumery, customers frequently purchase high-end items with partial immediate payment, agreeing to return days or weeks later to settle the outstanding balance on the specific invoice.

```mermaid
graph TD
    COMPLETED_INV["Completed Sales Invoice<br>Status: 'Completed'<br>PaymentStatus: 'PartiallyPaid' or 'Unpaid'<br>RemainingAmount > 0"] --> LIST["Outstanding Invoices List Screen<br>(/sales/credit)"]
    
    LIST --> PAY_ACTION["Collect Payment Action<br>(/sales/credit/:id/pay)"]
    
    PAY_ACTION --> SUBMIT_PAY["POST /api/v1/pos/invoices/{id}/payments<br>(AddPaymentToInvoiceCommand)<br>Amount & PaymentMethod (Cash / Wallet)"]
    
    SUBMIT_PAY --> ATOMIC_UPDATE["Backend Execution:<br>1. Adds SalePayment record<br>2. PaidAmount += Amount<br>3. RemainingAmount -= Amount<br>4. If RemainingAmount == 0: PaymentStatus = 'Paid'"]
    
    ATOMIC_UPDATE --> INVARIANT_CHECK["INVARIANT (DEC-08):<br>Customer.OutstandingBalance is UNCHANGED!<br>No new sales invoice is created!"]
    
    ATOMIC_UPDATE --> RECEIPT_UPDATE["Reprint Updated 9-Field Receipt<br>Reflecting new Paid and Remaining amounts"]
```

### Core Approved Invariants:
1. **No New Sale Created**: Settle payments against the **original completed invoice**. It is strictly prohibited to create a new sale to record an outstanding debt payment.
2. **Subsequent Payment API**: Payments are added via `POST /api/v1/pos/invoices/{id}/payments` (`AddPaymentToInvoiceCommand`).
3. **Integrated Customer Balance (Superseding DEC-08)**: Collecting a subsequent payment on an invoice reduces `SalesInvoice.RemainingAmount` and automatically reduces `Customer.OutstandingBalance` by the amount paid. Credit sales checkout automatically increases `Customer.OutstandingBalance` by the unpaid remaining amount.
4. **Overpayment Rejection**: Backend rejects any payment where $\text{Amount} > \text{RemainingAmount}$ with 400 Bad Request.
5. **State Transition**: When `RemainingAmount` reaches $0.00$, the invoice automatically transitions to `Paid`.

---

## 2. Screens in This Module

1. **[Outstanding Invoices List Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/09-SALES-CREDIT/SCREENS/OUTSTANDING-INVOICES-LIST-SCREEN.md)**: Dedicated filterable list of all completed sales invoices with `RemainingAmount > 0`.
2. **[Subsequent Payment Collection Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/09-SALES-CREDIT/SCREENS/OUTSTANDING-PAYMENT-COLLECTION-SCREEN.md)**: Payment entry interface with previous payment history, validation against remaining balance, and instant receipt reprinting.

---

## 3. Implementation Tasks

1. **Task 09-00-01**: Build `SalesCreditService` (`sales-credit.service.ts`) wrapping `GET /api/v1/sales` (filtered for credit/unpaid) and `POST /api/v1/pos/invoices/{id}/payments`.
2. **Task 09-00-02**: Implement `OutstandingInvoicesListComponent` with remaining balance alerts.
3. **Task 09-00-03**: Build `OutstandingPaymentCollectionComponent` enforcing Reactive Form amount limits and decoupled balance warning.
4. **Task 09-00-04**: Write integration tests verifying customer balance remains untouched after subsequent payment.

---

## 4. Acceptance Criteria

- Outstanding invoices list displays all invoices with remaining balances $> 0$.
- Collecting a payment updates `PaidAmount` and `RemainingAmount` without creating a duplicate sale.
- Overpayments are prevented on both client and server.
- Decoupled customer balance invariant is strictly preserved.
