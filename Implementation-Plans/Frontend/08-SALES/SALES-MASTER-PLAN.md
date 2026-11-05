# Sales & Cashier Register Master Implementation Plan
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/08-SALES/SALES-MASTER-PLAN.md`  
**Module:** Sales & Cashier POS Workspace (`08-SALES`)  
**Author:** Senior Frontend Architect & POS Systems Engineer  
**Date:** November 5, 2026  
**Status:** Approved Master Plan  

---

## 1. Overview & Operational Lifecycle

The Sales Module represents the high-frequency operational core of Younes Perfumes & Cosmetics. It separates checkout execution from historical sales auditing, distinguishing clearly between **Draft Sales Invoices** and **Completed Sales Invoices** per **Decision 04**.

```mermaid
stateDiagram-v2
    [*] --> NewSale: Cashier opens POS (/pos)
    
    NewSale --> DraftSaved: "Save Draft" Clicked<br>(POST /api/v1/pos/drafts)
    DraftSaved --> DraftReopened: Reopen Draft<br>(GET /api/v1/pos/drafts/{id})
    DraftSaved --> DraftDeleted: Delete Draft<br>(DELETE /api/v1/pos/drafts/{id})
    
    DraftReopened --> CheckoutModal: "Proceed to Checkout"
    NewSale --> CheckoutModal: "Proceed to Checkout"<br>(Auto-persists Draft)
    
    CheckoutModal --> CompletedSale: "Complete Sale"<br>(POST /api/v1/pos/drafts/{id}/complete)
    
    state CompletedSale {
        [*] --> InvariantCheck
        InvariantCheck --> DeductStock: Atomic stock decrement
        InvariantCheck --> RecordPayments: Cash / ElectronicWallet splits
        InvariantCheck --> SetPaymentStatus: Unpaid / PartiallyPaid / Paid
    }
    
    CompletedSale --> ThermalReceipt: 9-Field Simple Receipt Print (DEC-07)
    CompletedSale --> SalesHistory: Appears in /sales & Cairo daily summary
```

---

## 2. Approved Business Rules & Invariants

1. **Sales Draft Persistence (DEC-04)**: Cashiers can save an in-progress cart as a `Draft` in the database. Drafts do NOT deduct inventory, do NOT record payments, and are NOT counted in sales totals. Cashiers can reopen, edit, or discard drafts at any time.
2. **Duplicate Product Line Aggregation (DEC-05 / REQ-POS-03)**: Scanning or selecting the same product multiple times automatically increments the line item's quantity rather than creating separate rows.
3. **Zero Sales Tax (DEC-01 Prior / REQ-POS-04)**: Total invoice amount is calculated purely as:
   $$\text{TotalAmount} = \sum (\text{Quantity} \times \text{SellingPrice})$$
   Zero sales tax or VAT is added.
4. **Multi-Tender Payments**: Cashiers can split payment across `Cash` and `ElectronicWallet`. Overpayments are strictly rejected ($\text{PaidAmount} \le \text{TotalAmount}$). Incomplete payments record a remaining amount ($\text{RemainingAmount} = \text{TotalAmount} - \text{PaidAmount}$) and transition the invoice to `PartiallyPaid` or `Unpaid`.
5. **Decoupled Customer Balance (DEC-08)**: Linking a customer to an invoice does NOT alter the customer's independent balance (`Customers.OutstandingBalance`).
6. **Strict 9-Field Simple Receipt (DEC-07)**: Receipts output strictly 9 items: Store Name, Invoice Number, Cairo Date/Time, Products, Quantities, Unit Selling Prices, Total Amount, Paid Amount, and Remaining Amount. No cashier, customer, or payment method details appear on the simple receipt.
7. **Cairo Time Auditing**: Sales filtering (Daily, Weekly, Monthly, Custom) evaluates half-open intervals in `Africa/Cairo` Egypt local time.

---

## 3. Screens in This Module

1. **[Cashier POS Register Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/08-SALES/SCREENS/POS-CASHIER-REGISTER-SCREEN.md)**: The primary single-screen sales register for scanning products, managing cart lines, saving drafts, splitting tenders, and completing checkout.
2. **[Sales History & Interval Filtering Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/08-SALES/SCREENS/SALES-HISTORY-LIST-SCREEN.md)**: Auditing screen for reviewing completed invoices filtered by Daily, Weekly, Monthly, and Custom Cairo ranges.
3. **[Completed Sales Invoice Details Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/08-SALES/SCREENS/SALES-INVOICE-DETAILS-SCREEN.md)**: Full line item snapshot view with frozen historical pricing and thermal receipt reprinting.

---

## 4. Implementation Tasks

1. **Task 08-00-01**: Build `PosTerminalStoreService` (`pos-terminal-store.service.ts`) using Angular Signals to manage in-memory cart, active draft ID, and tender splits.
2. **Task 08-00-02**: Implement `PosService` (`pos.service.ts`) calling all drafts, checkout completion, and simple receipt endpoints via `HttpClient`.
3. **Task 08-00-03**: Implement `SalesService` (`sales.service.ts`) calling historical interval filtering and frozen invoice details.
4. **Task 08-00-04**: Build hardware barcode scanner service (`BarcodeScannerService`) with event capture outside NgZone and automatic product addition.

---

## 5. Acceptance Criteria

- Adding products via barcode scan or search executes instantaneously with zero UI lag.
- Duplicate product scans aggregate on the same line.
- Saving draft persists to database without deducting inventory.
- Sale completion atomically records multi-tender payments, deducts stock, and generates the 9-field thermal receipt.
