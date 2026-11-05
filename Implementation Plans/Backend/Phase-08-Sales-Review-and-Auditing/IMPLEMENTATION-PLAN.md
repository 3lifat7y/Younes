# Phase 08 — Sales Review & Historical Auditing
`Implementation Plans/Backend/Phase-08-Sales-Review-and-Auditing/IMPLEMENTATION-PLAN.md`
**Store Business Identity**: Younes Perfumes & Cosmetics — يونس للعطور ومستحضرات التجميل
**Target Framework Baseline**: .NET 10 LTS (`net10.0`) | Entity Framework Core 10.0

## 1. Phase Overview
Phase 08 implements the **Sales** review module for **Younes Perfumes & Cosmetics**. It provides store managers with historical auditing capabilities across completed sales invoices (`Status = 'Completed'`) over defined chronological intervals (Daily, Weekly, Monthly, and Custom Date Range), aggregate period sales totals, detailed item breakdowns, and simple receipt reprinting. In strict accordance with approved Decisions 04, 07, and 12:
- **Exclusion of Draft Invoices (Decision 04)**: Queries filter exclusively for completed sales invoices (`Status == 'Completed'`). Incomplete drafts are strictly excluded from sales reports and aggregate revenues.
- **Simple Receipt Reprinting (Decision 07)**: Reprinting outputs strictly the 9 simple receipt fields, excluding cashier, customer, and payment breakdown details.
- **Store Time Zone Normalization**: All period filters evaluate boundaries based on Egyptian local time (**`Africa/Cairo`**), converting local dates to half-open UTC intervals ($[\text{StartUtc}, \text{EndUtc})$).

---

## 2. Objectives
1. Implement chronological filtering for completed sales invoices across 4 modes: Daily, Weekly, Monthly, and Custom Date Range under **.NET 10 LTS**.
2. Convert Cairo calendar dates to half-open UTC intervals ($[\text{StartUtc}, \text{EndUtc})$).
3. Calculate the aggregate monetary value (`TotalSalesAmount`) for completed sales in any selected period without tax.
4. Expose the Invoices List displaying: Invoice Number, Cairo Local DateTime, Total Amount, Paid Amount, Remaining Amount, and Payment Status.
5. Expose the Invoice Details action displaying strictly: Product Name, Quantity Sold, and Selling Price Per Unit.
6. Provide **Simple Receipt Reprinting** with strictly the 9 approved fields (Decision 07).
7. Verify historical price immutability: product catalog edits do not mutate past invoice details.

---

## 3. Scope

### Included Work
- Application Queries & DTOs in `PosSystem.Application`:
  - `GetSalesInvoicesQuery` filtering `Status == 'Completed'` and Cairo local intervals.
  - `ITimeZoneService` converting `Africa/Cairo` dates to UTC half-open ranges.
  - `GetSalesPeriodSummaryQuery` (Aggregate gross sales for completed invoices).
  - `GetSalesInvoiceDetailsQuery` (Item breakdown with frozen product snapshots).
  - `ReprintSimpleSalesInvoiceQuery` (Strictly 9-field simple receipt format).
- API Controller: `SalesController`.

### Excluded Work
- Including draft sales in historical reports (prohibited by Decision 04).
- Adding cashier or customer details to simple receipt reprints (prohibited by Decision 07).
- Profit, cost-of-goods-sold (COGS), or margin calculations.

### Modules Affected
- **Sales (المبيعات)** (Section 2 of Requirements Report).

---

## 4. Prerequisites and Dependencies
- **Required Completed Phases**: Phase 07 (Home Cashier & Sales Execution).

---

## 5. Technical Analysis & Architectural Decisions

### Egypt Local Time (`Africa/Cairo`) Query Normalization Matrix
| Filter Mode | Client Input (Cairo Time) | Half-Open Cairo Local Boundary | SQL Query Evaluation Boundary (UTC) |
| :--- | :--- | :--- | :--- |
| **Daily** | `date=2026-11-05` | `[2026-11-05 00:00:00, 2026-11-06 00:00:00)` | `WHERE Status = 'Completed' AND InvoiceDate >= @StartUtc AND InvoiceDate < @EndUtc` |
| **Weekly** | `startDate=2026-11-01` | `[2026-11-01 00:00:00, 2026-11-08 00:00:00)` (7 full days) | `WHERE Status = 'Completed' AND InvoiceDate >= @StartUtc AND InvoiceDate < @EndUtc` |
| **Monthly** | `year=2026&month=11` | `[2026-11-01 00:00:00, 2026-12-01 00:00:00)` | `WHERE Status = 'Completed' AND InvoiceDate >= @StartUtc AND InvoiceDate < @EndUtc` |
| **Custom Range** | `startDate=2026-10-15&endDate=2026-11-05` | `[2026-10-15 00:00:00, 2026-11-06 00:00:00)` | `WHERE Status = 'Completed' AND InvoiceDate >= @StartUtc AND InvoiceDate < @EndUtc` |

---

## 6. Database Changes
*No database schema changes in Phase 08. Queries `SalesInvoices` and `SalesInvoiceItems` provisioned in Phase 07.*

---

## 7. Business Logic

### Confirmed Business Rules
1. **Invoice List Columns**:
   - Displays strictly completed invoices (`Status == 'Completed'`).
   - Fields: `InvoiceNumber`, `InvoiceDateTimeLocal` (formatted in `Africa/Cairo`), `TotalAmount`, `PaidAmount`, `RemainingAmount`, `PaymentStatus`.
2. **Invoice Details Content**:
   - Displays strictly: `ProductName` (from snapshot), `QuantitySold`, `SellingPricePerUnit` (from snapshot).
3. **Period Total Calculation**:
   - Sums `TotalAmount` across completed invoices in the filtered range.
4. **Simple Receipt Reprinting (Decision 07)**:
   - Outputs strictly the 9 simple receipt elements.
5. **Historical Price Immutability**:
   - Past invoice details remain frozen across master catalog price modifications.

---

## 8. API Design

### 8.1 Filter Historical Sales (REQ-SAL-01 through REQ-SAL-06)
- **Route**: `GET /api/v1/sales?period={daily|weekly|monthly|custom}&date={dt}&startDate={dt}&endDate={dt}&page=1&pageSize=20`

### 8.2 Invoice Details View (REQ-SAL-07)
- **Route**: `GET /api/v1/sales/{id}/details`

### 8.3 Reprint Simple Receipt (REQ-SAL-08, Decision 07)
- **Route**: `GET /api/v1/sales/{id}/print`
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

---

## 9. Implementation Tasks and Subtasks
- `TASK-08-01`: Filtered sales query with Cairo time conversion and `Status = 'Completed'` predicate under `net10.0`.
- `TASK-08-02`: Period total sales aggregator.
- `TASK-08-03`: Sales invoice details query reading frozen snapshot values.
- `TASK-08-04`: Simple receipt reprint query with strictly 9 agreed items.
- `TASK-08-05`: Historical price immutability integration test suite.

---

## 10. Validation and Error Handling
- Invalid period string or date range $\to$ `400 Bad Request`.
- Non-existent invoice $\to$ `404 Not Found`.

---

## 11. Security Considerations
- Read-only historical access for authenticated users.

---

## 12. Testing Strategy
- Unit tests: verify draft invoices are excluded from sales totals.
- Integration tests: verify daily/weekly/monthly filters return completed invoices matching Cairo local boundaries.

---

## 13. Acceptance Criteria
1. Egypt local date filters (`Africa/Cairo`) map cleanly to half-open UTC intervals.
2. Incomplete draft invoices are strictly excluded from sales reports.
3. Simple receipt reprint payload contains strictly the 9 approved items.
4. Historical prices remain frozen across catalog edits.

---

## 14. Definition of Done
Phase 08 is complete when historical sales auditing, Cairo time zone filtering, and simple receipt reprinting pass all tests under .NET 10.

---

## 15. Next Phase Handoff
Phase 08 hands off the completed system to **Phase 09: Integration Hardening & Verification**.
