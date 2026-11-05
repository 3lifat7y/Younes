# Phase 07 — Home Cashier & Sales Execution
`Implementation Plans/Backend/Phase-07-Home-Cashier-and-Sales-Execution/IMPLEMENTATION-PLAN.md`
**Store Business Identity**: Younes Perfumes & Cosmetics — يونس للعطور ومستحضرات التجميل
**Target Framework Baseline**: .NET 10 LTS (`net10.0`) | Entity Framework Core 10.0

## 1. Phase Overview
Phase 07 implements the **Home (Cashier)** workspace for **Younes Perfumes & Cosmetics**. It orchestrates active sales invoice draft persistence, Code 128 scanner intake, duplicate line aggregation, zero-tax total calculations, multi-tender partial payments, atomic inventory deduction, and simple thermal receipt generation. In strict accordance with approved Decisions 04, 05, 07, 08, 11, and 12:
- **Sales Draft Persistence (Decision 04)**: Incomplete sales invoices can be saved as `Draft` in the database. Cashiers can reopen and continue editing their drafts. Drafts do **not** deduct inventory, do **not** record payments, and are **not** treated as completed sales. Stock deduction and payment recording occur strictly upon successful completion (`Status = 'Completed'`).
- **Simple Sales Receipt (Decision 07)**: Receipts output strictly 9 agreed items: Store Name ("Younes Perfumes & Cosmetics"), Invoice Number, Date/Time, Product Names, Quantities, Unit Selling Prices, Total Amount, Paid Amount, and Remaining Amount. Cashier details, customer details, and payment method breakdowns are strictly omitted from the simple receipt.
- **No Sales Tax**: System does not apply sales tax ($\text{TotalAmount} = \sum(\text{Qty} \times \text{SellingPrice})$).
- **Multi-Tender Partial Payments**: Supports full or partial payments across `Cash` and `ElectronicWallet`.
- **Decoupled Customer Balance (Decision 08)**: Invoice `RemainingAmount` does not modify `Customers.OutstandingBalance`.

---

## 2. Objectives
1. Provide server-side **Sales Draft Persistence**: save, reopen, edit, and delete draft invoices without touching inventory or payments (Decision 04).
2. Support instant line item intake via Code 128 scanner or name search.
3. Aggregate duplicate product lines prior to inventory deduction (Decision 05).
4. Calculate invoice totals purely from product selling prices and quantities without tax.
5. Record multiple payment transactions across `Cash` and `ElectronicWallet` via `SalePayments` upon completion.
6. Deduct inventory atomically within a single database transaction with zero overselling.
7. Deliver **Simple Sales Receipts** containing strictly the 9 approved elements (Decision 07).
8. Provide Today's Invoices and Daily Dashboard Summary bounded by Cairo local time (`Africa/Cairo`).

---

## 3. Scope

### Included Work
- Domain entities: `SalesInvoice`, `SalesInvoiceItem`, `SalePayment`.
- Status enum: `SalesInvoiceStatus` (`Draft`, `Completed`).
- Payment status enum: `SalesInvoicePaymentStatus` (`Unpaid`, `PartiallyPaid`, `Paid`).
- Draft persistence pipeline:
  - `SaveSalesDraftCommand` (Creates or updates draft; no inventory or payment effect).
  - `GetActiveDraftsQuery` (List drafts for cashier terminal).
  - `GetDraftByIdQuery` (Reopen draft for editing).
- Checkout completion pipeline:
  - `CompleteSaleCommand` (Transitions draft to `Completed`, aggregates lines, executes atomic conditional stock deduction, records initial payments).
- Subsequent payment pipeline:
  - `AddPaymentToInvoiceCommand` (Allows recording additional payments against completed unpaid or partially paid invoices; rejects overpayment, draft invoices, and fully paid invoices; transitions status atomically without touching customer balance).
- `GetSimpleReceiptQuery` returning strictly the 9 simple receipt fields.
- Daily summaries bounded by `Africa/Cairo` calendar intervals.
- API Controllers: `PosController`, `DashboardController`.
- Database Migration: `20261105_AddSalesAndPaymentsModule`.

### Excluded Work
- Stock deduction or payment recording on draft creation (strictly prohibited by Decision 04).
- Adding cashier details, customer details, or payment breakdown to the simple receipt (prohibited by Decision 07).
- Sales tax calculations.

### Modules Affected
- **Home (الصفحة الرئيسية)** (Section 1 of Requirements Report).
- Interacts with Inventory (Phase 05) and Customers (Phase 06).

---

## 4. Prerequisites and Dependencies
- **Required Completed Phases**: Phase 03 (Barcodes), Phase 05 (Inventory Management), Phase 06 (Customers).

---

## 5. Technical Analysis & Architectural Decisions

### Sales Draft vs Completion Lifecycle (Decision 04)
```mermaid
stateDiagram-v2
    [*] --> Draft : Save Sales Draft (POST /pos/drafts)
    
    state Draft {
        [*] --> Incomplete
        Incomplete --> Incomplete : Reopen & Edit Draft (PUT /pos/drafts/{id})
        note right of Draft
            Draft Invariants:
            - Stock is NOT deducted
            - Payments are NOT recorded
            - Excluded from sales metrics
        end note
    }

    Draft --> Completed : Complete Sale (POST /pos/drafts/{id}/complete)
    
    state Completed {
        [*] --> AtomicOperations
        AtomicOperations --> AggregateLines
        AggregateLines --> ConditionalStockDeduction
        ConditionalStockDeduction --> RecordSalePayments
        RecordSalePayments --> EmitSimpleReceipt
    }

    Completed --> [*] : Permanent Record
```

### Subsequent Payment Workflow & State Machine
Invoices can be completed with partial payment (`PaymentStatus = PartiallyPaid`, `RemainingAmount > 0`) or without payment (`PaymentStatus = Unpaid`). Subsequent payments allow cashiers to settle unpaid balances over time:

```mermaid
stateDiagram-v2
    [*] --> Unpaid : Completed with 0 payment
    [*] --> PartiallyPaid : Completed with partial payment
    
    Unpaid --> PartiallyPaid : POST /pos/invoices/{id}/payments (Amount < Remaining)
    Unpaid --> Paid : POST /pos/invoices/{id}/payments (Amount == Remaining)
    
    PartiallyPaid --> PartiallyPaid : POST /pos/invoices/{id}/payments (Amount < Remaining)
    PartiallyPaid --> Paid : POST /pos/invoices/{id}/payments (Amount == Remaining)
    
    Paid --> [*] : Fully Settled (Further payments rejected)
```

- **Invariant Rules for Subsequent Payments**:
  1. **Only Completed Invoices**: If `Status == 'Draft'`, payment is rejected (`400 Bad Request: "Cannot add payment to a draft invoice; complete the sale first."`).
  2. **No Overpayments**: If `PaymentAmount > RemainingAmount`, the request is rejected with `400 Bad Request` (`"Payment amount exceeds remaining balance."`).
  3. **No Payments on Paid Invoices**: If `PaymentStatus == 'Paid'`, further payments are rejected with `400 Bad Request` (`"Invoice is already fully paid."`).
  4. **Atomic Balance Updates**: Each subsequent payment inserts a new record in `SalePayments`, adds to `SalesInvoices.PaidAmount`, decrements `SalesInvoices.RemainingAmount`, and transitions `PaymentStatus` to `'Paid'` if `RemainingAmount == 0`.
  5. **Customer Balance Decoupling**: In strict accordance with Decision 08, subsequent invoice payments do **NOT** modify `Customers.OutstandingBalance`. Customer balance is managed solely through dedicated manual adjustment operations.

---

## 6. Database Changes

### Entities Involved
- `SalesInvoices`
- `SalesInvoiceItems`
- `SalePayments`

### Entity Schema: `SalesInvoices`
| Column | Type | Constraints | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `Id` | `INT` | PK, Identity(1,1) | — | Primary Key |
| `InvoiceNumber` | `NVARCHAR(100)` | NOT NULL, Unique | — | Formatted sales receipt ID |
| `CustomerId` | `INT` | NULL, FK to `Customers(Id)` | NULL | Optional customer association |
| `CashierUserId` | `INT` | NOT NULL, FK to `AppUsers(Id)` | — | Cashier who created invoice |
| `InvoiceDate` | `DATETIME2(7)` | NOT NULL | `GETUTCDATE()` | Creation timestamp (UTC) |
| `TotalAmount` | `DECIMAL(18,4)`| NOT NULL, Check `>= 0` | — | Total (Pure sum of line items; No tax) |
| `PaidAmount` | `DECIMAL(18,4)`| NOT NULL, Check `>= 0` | `0` | Sum of payments received |
| `RemainingAmount`| `DECIMAL(18,4)`| NOT NULL, Check `>= 0` | — | TotalAmount - PaidAmount |
| `Status` | `NVARCHAR(30)` | NOT NULL | `'Draft'` | `Draft`, `Completed` (Decision 04) |
| `PaymentStatus` | `NVARCHAR(30)` | NOT NULL | `'Unpaid'` | `Unpaid`, `PartiallyPaid`, `Paid` |
| `CreatedAtUtc` | `DATETIME2(7)` | NOT NULL | `GETUTCDATE()` | Audit timestamp |
| `CompletedAtUtc`| `DATETIME2(7)` | NULL | NULL | Completion timestamp |

### Indexes
- `IX_SalesInvoices_InvoiceNumber` (Unique non-clustered).
- `IX_SalesInvoices_Status` (Non-clustered).
- `IX_SalesInvoices_InvoiceDate` (Non-clustered).

---

## 7. Business Logic

### Confirmed Business Rules
1. **Sales Draft Invariants (Decision 04)**:
   - Incomplete sales can be saved as `Draft`.
   - Cashiers can reopen, edit, or delete their drafts.
   - While `Status == 'Draft'`:
     * Inventory stock is **NOT** deducted.
     * Payments are **NOT** recorded.
     * Invoices are **NOT** included in daily dashboard sales totals or historical sales reports.
2. **Completion Invariants (Decision 04 & 05)**:
   - Completing a sale transitions status to `Completed`.
   - Duplicate product lines are aggregated.
   - Inventory stock is deducted atomically using conditional SQL (`WHERE AvailableQuantity >= @AggregatedQty`).
   - Payment transactions are recorded in `SalePayments`.
3. **Simple Receipt Content (Decision 07)**:
   - Contains strictly:
     1. Store Name: "Younes Perfumes & Cosmetics"
     2. Invoice Number
     3. Date and Time (Cairo Local Time)
     4. Product Names
     5. Quantities
     6. Unit Selling Prices
     7. Total Amount
     8. Paid Amount
     9. Remaining Amount
   - Cashier name, customer name, and payment method breakdown are strictly omitted.
4. **Subsequent Payment Business Rules**:
   - Only `Completed` invoices can receive subsequent payments.
   - Payments against `Draft` invoices are rejected (`400 Bad Request`).
   - Reject payments against fully `Paid` invoices (`RemainingAmount == 0`).
   - Reject any payment amount greater than `RemainingAmount` (no overpayment allowed).
   - Allow multiple subsequent payments against the same invoice until fully paid.
   - Support `Cash` and `ElectronicWallet` payment methods.
   - Record every payment as a separate entry in `SalePayments`.
   - Update `PaidAmount`, `RemainingAmount`, and `PaymentStatus` atomically inside a single transaction.
   - Transition `PaymentStatus` from `PartiallyPaid` (or `Unpaid`) to `Paid` when `RemainingAmount` reaches zero.
   - Strictly do not modify `Customers.OutstandingBalance` (Decision 08).

---

## 8. API Design

### 8.1 Save / Update Sales Draft (Decision 04)
- **Route**: `POST /api/v1/pos/drafts` & `PUT /api/v1/pos/drafts/{id}`
- **Request Body**:
  ```json
  {
    "customerId": 14,
    "items": [
      { "productId": 105, "quantitySold": 2 },
      { "productId": 105, "quantitySold": 1 }
    ]
  }
  ```
- **Response 200 OK**: Returns draft invoice. Status is `Draft`, `PaidAmount = 0`, stock untouched.

### 8.2 Complete Sale (Decision 04 & 05)
- **Route**: `POST /api/v1/pos/drafts/{id}/complete`
- **Request Body**:
  ```json
  {
    "payments": [
      { "amount": 900.00, "paymentMethod": "Cash" },
      { "amount": 450.00, "paymentMethod": "ElectronicWallet" }
    ]
  }
  ```
- **Response 200 OK**: Transitions status to `Completed`, deducts stock, records payments.

### 8.3 Get Simple Sales Receipt (Decision 07)
- **Route**: `GET /api/v1/pos/invoices/{id}/receipt`
- **Response 200 OK**:
  ```json
  {
    "storeName": "Younes Perfumes & Cosmetics",
    "invoiceNumber": "INV-20261105-0001",
    "dateTimeLocal": "2026-11-05 03:56 AM",
    "items": [
      {
        "productName": "Oud Royal EDP 100ml",
        "quantity": 3,
        "unitSellingPrice": 450.00
      }
    ],
    "totalAmount": 1350.00,
    "paidAmount": 1350.00,
    "remainingAmount": 0.00
  }
  ```
  *(Note: Exactly the 9 specified fields. No cashier, no customer, no payment breakdown).*

### 8.4 Add Subsequent Payment to Invoice
- **Route**: `POST /api/v1/pos/invoices/{id}/payments`
- **Command**: `AddPaymentToInvoiceCommand`
- **Request Body (`AddPaymentDto`)**:
  ```json
  {
    "amount": 450.00,
    "paymentMethod": "Cash"
  }
  ```
- **Response 200 OK (`PaymentResultDto`)**:
  ```json
  {
    "paymentId": 88,
    "invoiceId": 12,
    "amount": 450.00,
    "paymentMethod": "Cash",
    "paidAmount": 1350.00,
    "remainingAmount": 0.00,
    "paymentStatus": "Paid"
  }
  ```
- **Status Codes**:
  - `200 OK`: Payment recorded successfully; invoice amounts and payment status updated.
  - `400 Bad Request`:
    - If invoice `Status == 'Draft'` (`"Cannot add payment to a draft invoice; complete the sale first."`).
    - If invoice `PaymentStatus == 'Paid'` (`"Invoice is already fully paid."`).
    - If `Amount > RemainingAmount` (`"Payment amount exceeds remaining balance."`).
    - If `Amount <= 0` or unsupported payment method.
  - `404 Not Found`: Invoice ID does not exist.

---

## 9. Implementation Tasks and Subtasks
- `TASK-07-01`: Implement `SalesInvoice` with `Status` (`Draft`/`Completed`), `SalesInvoiceItem`, and `SalePayment` entities under `net10.0`.
- `TASK-07-02`: Migration generation `AddSalesAndPaymentsModule`.
- `TASK-07-03`: Draft save, reopen, and update handlers (no stock or payment impact).
- `TASK-07-04`: Duplicate line aggregation pipeline.
- `TASK-07-05`: Complete sale handler with atomic conditional stock deduction and `SalePayments` recording.
- `TASK-07-06`: Simple receipt formatter with strictly the 9 approved fields (Decision 07).
- `TASK-07-06b`: Implement `AddPaymentToInvoiceCommand` and endpoint `POST /api/v1/pos/invoices/{id}/payments` enforcing completed-only check, overpayment rejection, atomic invoice payment updates, `PartiallyPaid` to `Paid` transition, and customer balance decoupling.
- `TASK-07-07`: Cairo local time zone today's invoices feed and dashboard summary (filtering `Status = 'Completed'`).

---

## 10. Validation and Error Handling
- Attempting to complete sale with insufficient stock $\to$ `400 Bad Request` (`InsufficientStockException`).
- PaidAmount > TotalAmount $\to$ `400 Bad Request`.
- Subsequent payment on Draft invoice $\to$ `400 Bad Request` ("Cannot add payment to a draft invoice; complete the sale first.").
- Subsequent payment on fully Paid invoice $\to$ `400 Bad Request` ("Invoice is already fully paid.").
- Subsequent payment with Amount > RemainingAmount $\to$ `400 Bad Request` ("Payment amount exceeds remaining balance.").

---

## 11. Security Considerations
- Cashier ID resolved securely from JWT claims.
- Completed sales cannot be altered.

---

## 12. Testing Strategy
- Integration tests:
  - Draft persistence: saving draft does NOT deduct stock, does NOT record payments, does NOT appear in completed metrics.
  - Reopening and editing draft.
  - Completion atomically deducts stock and records payments.
  - Receipt payload verification asserts strictly the 9 simple fields.
  - **Subsequent payment reduces `RemainingAmount`**: Partially paid invoice receives payment; `RemainingAmount` decreases and `PaidAmount` increases.
  - **Multiple payments complete the same invoice**: Multiple incremental payments against the same invoice transition status from `PartiallyPaid` to `Paid` when `RemainingAmount` reaches zero.
  - **Fully paid invoice rejects further payments**: Incurring a subsequent payment against a `Paid` invoice returns `400 Bad Request`.
  - **Overpayment is rejected**: Attempting to pay an amount greater than `RemainingAmount` returns `400 Bad Request`.
  - **Draft invoice rejects payment**: Attempting to add a payment to a `Draft` invoice returns `400 Bad Request`.
  - **Customer `OutstandingBalance` remains unchanged**: Adding subsequent payments against an invoice linked to a customer does not alter `Customers.OutstandingBalance`.

---

## 13. Acceptance Criteria
1. Draft sales invoices can be saved and reopened without inventory or financial impact.
2. Completed sales deduct stock and record payments atomically.
3. Simple receipt payload contains strictly the 9 agreed items.
4. Subsequent payments against completed invoices correctly reduce `RemainingAmount` and transition to `Paid` upon full settlement.
5. Overpayments, payments against draft invoices, and payments against fully paid invoices are strictly rejected with 400 Bad Request.
6. Customer `OutstandingBalance` remains decoupled and untouched by all invoice payments.
7. All integration tests pass under .NET 10.

---

## 14. Definition of Done
Phase 07 is complete when draft persistence, multi-tender payments, atomic stock deduction, and simple receipt generation pass all tests.

---

## 15. Next Phase Handoff
Phase 07 provides the completed sales invoices required by **Phase 08: Sales Review & Historical Auditing**.
