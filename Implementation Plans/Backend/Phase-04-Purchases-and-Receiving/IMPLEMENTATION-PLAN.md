# Phase 04 — Purchases & Goods Receiving Workflow
`Implementation Plans/Backend/Phase-04-Purchases-and-Receiving/IMPLEMENTATION-PLAN.md`
**Store Business Identity**: Younes Perfumes & Cosmetics — يونس للعطور ومستحضرات التجميل
**Target Framework Baseline**: .NET 10 LTS (`net10.0`) | Entity Framework Core 10.0

## 1. Phase Overview
Phase 04 implements the **Purchases** module for **Younes Perfumes & Cosmetics**. It handles supplier purchase invoice intake, line item entry (via product search, catalog selection, or Code 128 scanner lookup), actual cost preservation, and stock receiving confirmation. In accordance with approved Decisions 05, 06, 09, 11, and 12:
- **Global Invoice Number Uniqueness (Decision 05)**: Purchase invoice numbers must be globally unique across all suppliers.
- **First-Receiving Initialization (Decision 11)**: Initial confirmation of a purchase invoice initializes inventory records for newly received products.
- **Admin-Only Received Invoice Reversals & Cancellation (Decisions 06 & 09)**: **Only Admin users** are authorized to edit or cancel `Received` purchase invoices. Operations execute atomically inside a database transaction, reversing stock and rejecting any operation that would result in negative stock.

---

## 2. Objectives
1. Implement Purchase Invoice creation under **.NET 10 LTS** enforcing **global invoice number uniqueness**.
2. Provide 3 item selection methods: Product Name search, Catalog list, and Code 128 scanner lookup.
3. Preserve historical `ActualPurchasePricePerUnit` frozen on every line item.
4. Implement `Confirm Receiving` workflow: initializes inventory records on first receipt or increments existing stock.
5. Implement **Admin-Only Cancellation of Received Invoices**: support cancelling received invoices with atomic stock reversal, negative stock rejection, and cancellation audit logging (`CancelledAtUtc`, `CancelledByUserId`, `CancellationReason`).
6. Implement **Admin-Only Editing of Received Invoices**: recalculate stock deltas with negative stock protection.
7. Provide purchase invoice listing, filtering (by Supplier, Invoice Number, and Date), and details inspection.

---

## 3. Scope

### Included Work
- Domain entities: `PurchaseInvoice`, `PurchaseInvoiceItem`, `PurchaseInvoiceStatus` enum (`Draft`, `Received`, `Cancelled`).
- Global uniqueness constraint on `InvoiceNumber` (`UX_PurchaseInvoices_InvoiceNumber`).
- First-receiving inventory initialization logic (`InitializeOrIncrementStockAsync`).
- Admin-only authorization filter (`[Authorize(Roles = "Admin")]`) for received purchase modifications.
- Reversible purchase adjustment and cancellation engine:
  - `CancelReceivedPurchaseInvoiceCommand` (Reverses received stock; validates non-negative stock; records cancellation audit).
  - `UpdateReceivedPurchaseInvoiceCommand` (Calculates net stock deltas; validates non-negative stock; updates atomically).
- Draft purchase deletion workflow (`DeleteDraftPurchaseInvoiceCommand`): allows deletion of `Draft` invoices only; rejects deletion of `Received` invoices with `400 Bad Request` directing users to cancellation.
- Standard draft editing and creation commands.
- Code 128 barcode scanning integration for line item intake.
- API Controller: `PurchasesController`.
- Database Migration: `20261105_AddPurchasesModule`.

### Excluded Work
- Non-admin users editing or cancelling received invoices (strictly denied with 403 Forbidden).
- Deleting received or cancelled purchase invoices (hard or soft deletion of received invoices is strictly prohibited; callers must invoke cancellation).
- Supplier accounts payable or debt collection vouchers (unrequested).

### Modules Affected
- **Purchases (المشتريات)** (Section 5 of Requirements Report).
- Interacts directly with **Inventory (المخزون)**.

---

## 4. Prerequisites and Dependencies
- **Required Completed Phases**: Phase 02 (Suppliers), Phase 03 (Products & Barcode Lookup).

---

## 5. Technical Analysis & Architectural Decisions

### Reversible & Cancellable Purchase Lifecycle (Decisions 06 & 09)
```mermaid
stateDiagram-v2
    [*] --> Draft : Create Purchase Invoice
    Draft --> Draft : Edit Items / Scan Code 128
    Draft --> Received : Confirm Receiving (Admin/Manager Action)
    Draft --> Deleted : Delete Draft

    state Received {
        [*] --> InStock
        InStock --> InStock : Edit Invoice [Admin Only] (Stock + Delta >= 0)
        InStock --> Cancelled : Cancel Invoice [Admin Only] (Stock - Qty >= 0)
    }

    Cancelled --> [*] : Locked (Audit Preserved)
```

- **Stock Reversal Invariant (Decision 06)**:
  When cancelling a `Received` invoice:
  $$\text{Required Condition}: \quad \text{AvailableQuantity}_i - Q_{\text{received}, i} \ge 0 \quad \forall i$$
  If any item violates this condition, the cancellation command throws `NegativeStockPreventedException` and aborts.
- **Admin Authorization (Decision 09)**: Enforced via `[Authorize(Roles = "Admin")]` on `/cancel` and `PUT` endpoints.

### Purchase Invoice Deletion vs. Cancellation Architecture
A critical architectural separation exists between draft removal and received invoice cancellation:
1. **Draft Invoices (`Status == 'Draft'`)**:
   - Have never incremented inventory or finalized supplier payables.
   - May be deleted directly via `DELETE /api/v1/purchases/{id}` by authorized inventory operators.
   - Removing a draft deletes the draft invoice header and its unreceived line items cleanly without stock adjustments.
2. **Received Invoices (`Status == 'Received'`)**:
   - Have physically incremented stock and committed supplier procurement records.
   - **CANNOT be deleted** under any circumstance (neither hard deletion nor soft deletion `IsDeleted = 1`).
   - Any invocation of `DELETE /api/v1/purchases/{id}` on an invoice with `Status == 'Received'` is strictly intercepted and rejected with **HTTP 400 Bad Request** returning the explicit message:
     `"Received invoices cannot be deleted; use POST /api/v1/purchases/{id}/cancel instead."`
   - Received invoices must be cancelled exclusively via `POST /api/v1/purchases/{id}/cancel` by users in the `Admin` role. Cancellation executes inside a database transaction, verifies that stock reversal will not result in negative inventory ($AvailableQuantity_i \ge ReceivedQuantity_i$), reverses the inventory quantities, and sets `Status = 'Cancelled'` along with cancellation audit metadata.

---

## 6. Database Changes

### Entities Involved
- `PurchaseInvoices`
- `PurchaseInvoiceItems`

### Entity Schema: `PurchaseInvoices`
| Column | Type | Constraints | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `Id` | `INT` | PK, Identity(1,1) | — | Primary Key |
| `InvoiceNumber` | `NVARCHAR(100)` | NOT NULL, Unique | — | **Globally unique** invoice ref (Decision 05) |
| `SupplierId` | `INT` | NOT NULL, FK to `Suppliers(Id)` | — | Vendor reference |
| `InvoiceDate` | `DATETIME2(7)` | NOT NULL | — | Invoice date |
| `TotalAmount` | `DECIMAL(18,4)`| NOT NULL, Check `>= 0` | `0` | Calculated sum of line totals |
| `Status` | `NVARCHAR(30)` | NOT NULL | `'Draft'` | `Draft`, `Received`, `Cancelled` |
| `ReceivedAtUtc` | `DATETIME2(7)` | NULL | NULL | Confirmation timestamp |
| `CancelledAtUtc`| `DATETIME2(7)` | NULL | NULL | Cancellation timestamp (Decision 06) |
| `CancelledByUserId`| `INT` | NULL, FK to `AppUsers(Id)` | NULL | Admin who cancelled invoice |
| `CancellationReason`| `NVARCHAR(250)`| NULL | NULL | Cancellation reason text |
| `IsDeleted` | `BIT` | NOT NULL | `0` | Soft delete flag |
| `CreatedAtUtc` | `DATETIME2(7)` | NOT NULL | `GETUTCDATE()` | Audit timestamp |
| `LastModifiedAtUtc`| `DATETIME2(7)` | NULL | NULL | Audit timestamp |

### Indexes
- `UX_PurchaseInvoices_InvoiceNumber` (Unique non-clustered, global uniqueness).
- `IX_PurchaseInvoices_SupplierId_InvoiceDate` (Composite non-clustered).
- `IX_PurchaseInvoiceItems_PurchaseInvoiceId` (Non-clustered).

---

## 7. Business Logic

### Confirmed Business Rules
1. **Creation & Intake (Decision 05)**:
   - Invoice numbers must be **globally unique** across all suppliers. Duplicate numbers are rejected with `409 Conflict`.
   - Items added via name search, catalog, or Code 128 scanner. Actual purchase prices are captured and frozen.
2. **Confirm Receiving (Decision 11)**:
   - Initializes inventory record if not present, or increments stock.
   - Status updates to `Received`.
3. **Admin-Only Cancellation (Decisions 06 & 09)**:
   - Only users with `Admin` role can invoke cancellation.
   - Reverses received stock quantities inside an explicit database transaction.
   - If reversing causes `AvailableQuantity < 0` for any product, operation is aborted.
   - Records `CancelledAtUtc`, `CancelledByUserId`, and `CancellationReason`.
4. **Admin-Only Editing (Decisions 06 & 09)**:
   - Only `Admin` users can edit received invoices. Re-evaluates stock deltas; rejected if any item drops below zero.
5. **Purchase Invoice Deletion vs. Cancellation**:
   - `DELETE /api/v1/purchases/{id}` is strictly restricted to `Draft` invoices (`Status == 'Draft'`).
   - Calling `DELETE /api/v1/purchases/{id}` on a `Received` invoice is strictly rejected with **400 Bad Request** and error message:
     `"Received invoices cannot be deleted; use POST /api/v1/purchases/{id}/cancel instead."`
   - Calling `DELETE /api/v1/purchases/{id}` on a `Cancelled` invoice is rejected with **400 Bad Request** (`"Cancelled invoices cannot be deleted."`).
   - Received invoices cannot be deleted (hard or soft delete); they must be cancelled via `POST /api/v1/purchases/{id}/cancel` by Admin users.

---

## 8. API Design

### 8.1 Create Purchase Invoice (REQ-PUR-01, Decision 05)
- **Route**: `POST /api/v1/purchases`
- **Response 201 Created**: If invoice number already exists under any supplier, returns `409 Conflict`.

### 8.2 Confirm Purchase Receiving (REQ-PUR-11, Decision 11)
- **Route**: `POST /api/v1/purchases/{id}/confirm-receiving`
- **Response 200 OK**: Transitions status to `Received`; initializes or increments stock.

### 8.3 Cancel Received Purchase Invoice (Decisions 06 & 09)
- **Route**: `POST /api/v1/purchases/{id}/cancel`
- **Auth**: `[Authorize(Roles = "Admin")]`
- **Request Body**:
  ```json
  {
    "cancellationReason": "Defective shipment - returned to vendor"
  }
  ```
- **Status Codes**: 200 OK, 400 Bad Request (Negative stock prevented), 403 Forbidden (Non-admin), 404 Not Found.

### 8.4 Edit Received Purchase Invoice (Decisions 06 & 09)
- **Route**: `PUT /api/v1/purchases/{id}`
- **Auth**: `[Authorize(Roles = "Admin")]`
- **Status Codes**: 200 OK, 400 Bad Request (Negative stock prevented), 403 Forbidden (Non-admin), 404 Not Found.

### 8.5 Delete Draft Purchase Invoice (REQ-PUR-09)
- **Route**: `DELETE /api/v1/purchases/{id}`
- **Auth**: `[Authorize(Roles = "Admin,Inventory")]`
- **Status Codes**:
  - `204 No Content`: Invoice is in `Draft` status; draft invoice and line items successfully deleted.
  - `400 Bad Request`: If invoice `Status == 'Received'`, returns ProblemDetails:
    ```json
    {
      "type": "https://tools.ietf.org/html/rfc7807",
      "title": "Bad Request",
      "status": 400,
      "detail": "Received invoices cannot be deleted; use POST /api/v1/purchases/{id}/cancel instead."
    }
    ```
    If invoice `Status == 'Cancelled'`, returns `400 Bad Request` ("Cancelled invoices cannot be deleted.").
  - `404 Not Found`: Purchase invoice ID does not exist.

---

## 9. Implementation Tasks and Subtasks
- `TASK-04-01`: Implement `PurchaseInvoice` entity with global unique index `UX_PurchaseInvoices_InvoiceNumber`.
- `TASK-04-02`: Migration generation `AddPurchasesModule` targeting EF Core 10.
- `TASK-04-03`: Create Purchase Invoice handler with uniqueness check.
- `TASK-04-04`: Code 128 scanner intake handler.
- `TASK-04-05`: Confirm Receiving handler with first-receiving stock initialization.
- `TASK-04-06`: Cancel Received Purchase handler with `[Authorize(Roles = "Admin")]` and stock reversal.
- `TASK-04-07`: Edit Received Purchase handler with Admin authorization and delta check.
- `TASK-04-08`: Delete Draft Purchase handler (`DeleteDraftPurchaseInvoiceCommand`) enforcing `Draft`-only deletion and `400 Bad Request` rejection with explicit cancellation redirect message on received invoices.

---

## 10. Validation and Error Handling
- Duplicate invoice number across any supplier $\to$ `409 Conflict`.
- Non-admin attempting to edit or cancel received invoice $\to$ `403 Forbidden`.
- Attempting to delete a received invoice $\to$ `400 Bad Request` (`"Received invoices cannot be deleted; use POST /api/v1/purchases/{id}/cancel instead."`).
- Attempting to delete a cancelled invoice $\to$ `400 Bad Request` (`"Cancelled invoices cannot be deleted."`).
- Cancellation or reduction causing negative stock $\to$ `400 Bad Request` ("Stock cannot be reversed: resulting inventory would be negative.").

---

## 11. Security Considerations
- Admin role strictly required for received purchase modifications and cancellations.
- User ID and cancellation reason captured in audit trail.

---

## 12. Testing Strategy
- Integration tests:
  - Global invoice number collision returns 409 Conflict.
  - Cashier attempting cancellation returns 403 Forbidden.
  - Admin cancelling purchase with 0 sold reverses stock to 0.
  - Admin cancelling purchase with sold items drops below zero $\to$ rejected with 400 Bad Request.
  - `DELETE /api/v1/purchases/{id}` on `Draft` purchase invoice succeeds and returns 204 No Content.
  - `DELETE /api/v1/purchases/{id}` on `Received` purchase invoice returns 400 Bad Request with message `"Received invoices cannot be deleted; use POST /api/v1/purchases/{id}/cancel instead."`.

---

## 13. Acceptance Criteria
1. Global purchase invoice number uniqueness enforced at database level.
2. Only Admin users can cancel or edit received purchase invoices.
3. Cancellation reverses inventory atomically; negative stock is strictly prevented.
4. Cancellation audit details are permanently recorded.
5. Deletion of received purchase invoices is strictly prevented with a 400 Bad Request error message directing users to cancellation.
6. Draft purchase invoices can be deleted cleanly without stock side-effects.
4. Cancellation audit details are permanently recorded.

---

## 14. Definition of Done
Phase 04 is complete when purchase intake, receiving initialization, and Admin-only cancellable workflows pass all integration tests.

---

## 15. Next Phase Handoff
Phase 04 delivers the receiving and cancellation triggers required by **Phase 05: Inventory Management & Consistency**.
