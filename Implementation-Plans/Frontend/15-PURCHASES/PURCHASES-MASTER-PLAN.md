# Purchases & Receiving Master Implementation Plan
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/15-PURCHASES/PURCHASES-MASTER-PLAN.md`  
**Module:** Purchases & Receiving Intake (`15-PURCHASES`)  
**Author:** Senior Frontend Architect & Inventory Specialist  
**Date:** November 5, 2026  
**Status:** Approved Master Plan  

---

## 1. Overview & Operational Lifecycle

The Purchases Module manages supplier invoice intake, physical goods receiving, and stock initialization for Younes Perfumes & Cosmetics.

```mermaid
stateDiagram-v2
    [*] --> DraftPurchase: Create Invoice (/purchases/create)<br>Globally Unique InvoiceNumber (DEC-05)<br>Actual Purchase Prices Captured
    
    DraftPurchase --> DraftDeleted: DELETE /api/v1/purchases/{id}<br>(Clean deletion permitted for drafts - DEC-06)
    DraftPurchase --> DraftEdited: PUT /api/v1/purchases/{id}<br>(Add / modify items & actual prices)
    
    DraftPurchase --> ReceivedPurchase: Confirm Receiving Action<br>(POST /purchases/{id}/confirm-receiving)
    
    state ReceivedPurchase {
        [*] --> StockInitialization
        StockInitialization --> InitOrIncrement: First Receiving initializes InventoryItem (DEC-11)<br>Subsequent Receiving increments AvailableQuantity
    }
    
    ReceivedPurchase --> DeletionAttempt: DELETE /api/v1/purchases/{id}
    DeletionAttempt --> Error400: REJECTED with 400 Bad Request!<br>"Received invoices cannot be deleted;<br>use POST cancel instead" (DEC-06)
    
    ReceivedPurchase --> CancelledPurchase: POST /purchases/{id}/cancel<br>(Authenticated Admin - DEC-09)<br>Atomically reverses stock (DEC-06)
    
    state CancelledPurchase {
        [*] --> ReversalCheck: Checks if stock - receivedQty < 0
        ReversalCheck --> RejectIfNegative: If negative: REJECT cancellation!
        ReversalCheck --> DecrementStock: If valid: Atomically decrements stock
    }
```

---

## 2. Approved Business Invariants & Decisions

1. **Global Invoice Number Uniqueness (DEC-05)**: `PurchaseInvoices.InvoiceNumber` must be globally unique across all suppliers in the entire system. Duplicate invoice numbers are rejected with 409 Conflict.
2. **Actual Purchase Prices Frozen (REQ-PUR-03)**: Actual invoiced unit purchase costs are captured in line items and frozen as historical records. Mutating a product's default catalog purchase price has zero impact on past purchase invoice records.
3. **First-Receiving Stock Initialization (DEC-11)**: First confirmed receiving of a product initializes its `InventoryItem` record with the received quantity. Subsequent confirmed receiving increments stock.
4. **Draft Deletion vs. Received Cancellation (DEC-06)**:
   - `Draft` invoices can be deleted cleanly via `DELETE /api/v1/purchases/{id}` (204 No Content).
   - `Received` invoices CANNOT be deleted. Calling `DELETE` on a received invoice returns **400 Bad Request**: `"Received invoices cannot be deleted; use POST /api/v1/purchases/{id}/cancel instead."`
5. **Authenticated Cancellation & Reversible Stock (DEC-06 & DEC-09)**:
   - All authenticated POS operators hold the single system role `Admin` and have permission to edit or cancel received purchase invoices. Unauthenticated requests are rejected with **401 Unauthorized**.
   - Cancellation requires a mandatory reason, reverses previously received stock atomically, and is **strictly rejected if resulting stock would become negative** ($\text{Stock} < 0$).

---

## 3. Screens in This Module

1. **[Purchases List Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/15-PURCHASES/SCREENS/PURCHASES-LIST-SCREEN.md)**: Search, supplier filter, status filter, and contextual row actions (Edit Draft, Confirm Receiving, Cancel).
2. **[Create / Edit Purchase Draft Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/15-PURCHASES/SCREENS/PURCHASE-CREATE-EDIT-DRAFT-SCREEN.md)**: Multi-line invoice intake with barcode scanner lookup and actual price entry.
3. **[Purchase Invoice Details Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/15-PURCHASES/SCREENS/PURCHASE-DETAILS-SCREEN.md)**: Frozen invoice snapshot view showing line items, received timestamps, and cancellation audit trails.
4. **[Purchase Cancellation Modal](file:///d:/Projects/Unes/Implementation-Plans/Frontend/15-PURCHASES/SCREENS/PURCHASE-CANCEL-MODAL.md)**: Guard modal enforcing Decisions 06 & 09 before reversing inventory.

---

## 4. Implementation Tasks

1. **Task 15-00-01**: Implement `PurchasesService` (`purchases.service.ts`) covering CRUD, receiving confirmation, and cancellation via `HttpClient`.
2. **Task 15-00-02**: Build `PurchasesListComponent` with status-aware action buttons using Signals.
3. **Task 15-00-03**: Build `PurchaseCreateEditDraftComponent` supporting Code 128 barcode scanning for rapid product addition via `BarcodeScannerService`.
4. **Task 15-00-04**: Build `PurchaseCancelModalComponent` displaying inventory reversal risk warnings (DEC-06, DEC-09).

---

## 5. Acceptance Criteria

- Invoice number uniqueness is strictly enforced across all suppliers.
- Confirming receiving initializes physical inventory records (Decision 11).
- Received invoices cannot be deleted; DELETE returns 400 Bad Request.
- Cancellation is strictly restricted to authenticated sessions holding the `Admin` system role, reversing inventory without negative stock.
