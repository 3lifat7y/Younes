# Phase 05 — Inventory Management & Consistency
`Implementation Plans/Backend/Phase-05-Inventory-Management/IMPLEMENTATION-PLAN.md`
**Store Business Identity**: Younes Perfumes & Cosmetics — يونس للعطور ومستحضرات التجميل
**Target Framework Baseline**: .NET 10 LTS (`net10.0`) | Entity Framework Core 10.0

## 1. Phase Overview
Phase 05 implements the central **Inventory** management engine for **Younes Perfumes & Cosmetics**. It tracks physical stock quantities, enforces strict overselling prevention, and supports dynamic stock reversals from cancelled or edited purchases. In strict accordance with approved Decisions 05, 06, 11, and 12:
- **First-Receiving Initialization (Decision 11)**: Creating a product does **not** create an inventory record or initialize stock. An inventory record is provisioned exclusively upon the first confirmed purchase receiving operation with the received quantity.
- **Stock Movement Invariants (Decision 11)**: Subsequent confirmed receiving increases existing stock; completed sales decrease stock; received purchase cancellations or reductions decrease/reverse stock. Negative inventory is strictly prevented at all times.
- **Atomic Conditional Updates**: Stock deductions execute via atomic conditional SQL updates (`WHERE AvailableQuantity >= @AggregatedQty`) across aggregated duplicate lines inside explicit transactions.

---

## 2. Objectives
1. Implement the `InventoryItems` entity under **.NET 10 LTS** with `RowVersion` concurrency tokens and `AvailableQuantity >= 0` check constraints.
2. Ensure products without purchase receiving have no inventory records and are excluded from stock listings until received.
3. Handle first-receiving provisioning and incremental additions triggered by purchase confirmation.
4. Implement **Atomic Conditional Stock Deductions** preventing overselling during concurrent cashier sales.
5. Aggregate duplicate product lines in sales drafts prior to stock deduction.
6. Provide stock reversal services for cancelled and edited received purchase invoices (Decision 06).
7. Expose multi-criteria inventory querying by Barcode, Product Name, Category, and Supplier.

---

## 3. Scope

### Included Work
- Domain entity: `InventoryItem` (1-to-1 with `Product`).
- First-receiving provisioning routine (`InitializeOrIncrementStockAsync`).
- Atomic conditional deduction routine (`DeductStockAtomicAsync`).
- Stock reversal routine for purchase cancellations (`ReverseStockOnCancellationAsync`).
- Duplicate line aggregation pipeline.
- Multi-criteria inventory queries.
- API Controller: `InventoryController`.
- Database Migration: `20261105_AddInventoryModule`.

### Excluded Work
- Direct stock creation at product insertion time (prohibited by Decision 11).
- Allowing negative inventory or overselling under any circumstances.

### Modules Affected
- **Inventory (المخزون)** (Section 4 of Requirements Report).
- Interacts directly with Purchases (Phase 04) and Home Cashier (Phase 07).

---

## 4. Prerequisites and Dependencies
- **Required Completed Phases**: Phase 03 (Products & Barcodes), Phase 04 (Purchases & Receiving).

---

## 5. Technical Analysis & Architectural Decisions

### Inventory Lifecycle & Mutation Invariants (Decisions 05, 06, 11)
```mermaid
flowchart TD
    PROD["Product Created"] -->|Decision 11: NO Inventory Record Created| UNTRACKED["Untracked in Inventory"]
    
    PUR1["First Purchase Confirmed"] -->|Decision 11: Initialize InventoryItem| INIT["InventoryItem Created<br>AvailableQuantity = ReceivedQty"]
    
    PUR2["Subsequent Purchase Confirmed"] -->|Increment Stock| ADD["AvailableQuantity += InvoicedQty"]
    
    SALE["Completed Sale"] -->|Atomic Conditional Update| SUB["AvailableQuantity -= AggregatedQty<br>WHERE AvailableQuantity >= AggregatedQty"]
    
    CANCEL["Received Purchase Cancelled [Admin Only]"] -->|Atomic Reversal| REV["Check: AvailableQuantity - InvoicedQty >= 0<br>AvailableQuantity -= InvoicedQty"]

    INIT --> ADD
    ADD --> SUB
    INIT --> SUB
    SUB --> CANCEL
    ADD --> CANCEL
```

---

## 6. Database Changes

### Entities Involved
- `InventoryItems`

### Entity Schema: `InventoryItems`
| Column | Type | Constraints | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `Id` | `INT` | PK, Identity(1,1) | — | Primary Key |
| `ProductId` | `INT` | NOT NULL, FK to `Products(Id)`, Unique | — | 1-to-1 with Product |
| `AvailableQuantity`| `INT` | NOT NULL, Check `>= 0` | — | Current physical stock |
| `LastUpdatedUtc` | `DATETIME2(7)` | NOT NULL | `GETUTCDATE()` | Timestamp of last stock change |
| `RowVersion` | `ROWVERSION` | NOT NULL | — | Optimistic concurrency token |

### Indexes
- `IX_InventoryItems_ProductId` (Unique non-clustered).

---

## 7. Business Logic

### Confirmed Business Rules
1. **First-Receiving Initialization (Decision 11)**:
   - Creating a product does NOT insert an `InventoryItems` record.
   - On the first confirmed purchase receiving, the system inserts the `InventoryItems` record with `AvailableQuantity = receivedQuantity`.
   - Subsequent confirmed receiving increases existing stock.
2. **Sales Stock Deductions (Decision 05)**:
   - Duplicate lines are aggregated prior to deduction.
   - Deductions execute atomically: `UPDATE InventoryItems SET AvailableQuantity = AvailableQuantity - @AggregatedQty WHERE ProductId = @ProductId AND AvailableQuantity >= @AggregatedQty`.
   - If affected rows == 0, transaction rolls back and throws `InsufficientStockException`.
3. **Purchase Cancellation & Edit Reversals (Decision 06)**:
   - Reversing purchase stock evaluates $\text{AvailableQuantity} - Q_{\text{received}} \ge 0$.
   - If stock would become negative, operation is rejected.
4. **Absolute Non-Negative Invariant**:
   - `AvailableQuantity` must never drop below 0.

---

## 8. API Design

### 8.1 Get Inventory List with Filters
- **Route**: `GET /api/v1/inventory?barcode={code}&productName={name}&categoryId={catId}&supplierId={supId}&page=1&pageSize=20`

### 8.2 Get Stock by Product ID
- **Route**: `GET /api/v1/inventory/by-product/{productId}`
- **Response 200 OK**: Returns current available quantity. If product has not yet been received, returns `404 Not Found`.

---

## 9. Implementation Tasks and Subtasks
- `TASK-05-01`: Implement `InventoryItem` entity with `RowVersion` and check constraint targeting EF Core 10.
- `TASK-05-02`: First-receiving initialization service (`InitializeOrIncrementStockAsync`).
- `TASK-05-03`: Atomic conditional deduction service (`DeductStockAtomicAsync`).
- `TASK-05-04`: Duplicate line aggregation pipeline for POS drafts.
- `TASK-05-05`: Stock reversal service for purchase cancellations and edits.
- `TASK-05-06`: Multi-criteria inventory query.

---

## 10. Validation and Error Handling
- Deduction request exceeding available stock $\to$ `400 Bad Request` (`InsufficientStockException`).
- Purchase reversal causing negative stock $\to$ `400 Bad Request` (`NegativeStockPreventedException`).

---

## 11. Security Considerations
- Direct stock mutation methods are internal; triggered solely by purchase confirmation, purchase cancellation, and POS sale completion.

---

## 12. Testing Strategy
- Integration tests:
  - Product creation creates no inventory record.
  - First receiving initializes inventory record with exact received quantity.
  - Concurrent sales test: 2 cashiers attempting to sell 1 available unit $\to$ exactly 1 succeeds, 1 fails.
  - Purchase cancellation reverses stock or rejects if stock drops below zero.

---

## 13. Acceptance Criteria
1. Initial stock is absent upon product creation.
2. First confirmed receiving provisions inventory record.
3. Concurrent sales cannot oversell stock under load.
4. Duplicate lines in draft are aggregated before stock deduction.
5. All inventory movements maintain `AvailableQuantity >= 0`.

---

## 14. Definition of Done
Phase 05 is complete when inventory initialization, overselling prevention, and purchase reversal operations pass all integration tests under .NET 10.

---

## 15. Next Phase Handoff
Phase 05 provides the concurrency-safe stock deduction engine required by **Phase 07: Home Cashier & Sales Execution**.
