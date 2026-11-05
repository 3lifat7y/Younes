# Phase 09 — Integration Hardening & Verification
`Implementation Plans/Backend/Phase-09-Integration-Hardening-and-Verification/IMPLEMENTATION-PLAN.md`
**Store Business Identity**: Younes Perfumes & Cosmetics — يونس للعطور ومستحضرات التجميل
**Target Framework Baseline**: .NET 10 LTS (`net10.0`) | Entity Framework Core 10.0

## 1. Phase Overview
Phase 09 represents the final quality gate of the backend implementation lifecycle for **Younes Perfumes & Cosmetics** (**يونس للعطور ومستحضرات التجميل**). It executes comprehensive end-to-end integration test suites under **.NET 10 LTS**, verifies database transaction boundaries under concurrent cashier load, tests Admin-only reversible purchase workflows with negative stock safeguards, validates sales draft persistence and simple receipt formatting, asserts permanent barcode reservation, and certifies compliance with all 12 Approved Business Decisions.

---

## 2. Objectives
1. Execute full cross-module integration test suites targeting **.NET 10 LTS (`net10.0`)**.
2. Verify sales draft persistence: drafts do not deduct stock or record payments, and are excluded from completed sales metrics (Decision 04).
3. Validate atomic conditional updates under concurrent sales load to guarantee zero overselling.
4. Verify global purchase invoice number uniqueness across all suppliers (Decision 05).
5. Verify Admin-only purchase cancellation and editing, asserting rejection if resulting stock is negative (Decisions 06 & 09).
6. Verify barcode generation uses Code 128 (Decision 02), generates numbers sequentially (`100001`...) (Decision 03), permanently reserves historical codes (Decision 10), and displays Selling Price (Decision 01).
7. Verify simple sales receipt outputs strictly the 9 approved items without cashier, customer, or payment breakdowns (Decision 07).
8. Verify independent customer balance management decoupled from sales invoices (Decision 08).
9. Verify inventory is initialized upon first confirmed receiving, not upon product creation (Decision 11).

---

## 3. Scope

### Included Work
- Automated End-to-End (E2E) integration test suites utilizing `WebApplicationFactory` and SQL Server targeting `net10.0`.
- Concurrency stress testing harness verifying atomic conditional updates.
- Transaction rollback fault-injection tests.
- Reversible purchase receiving and cancellation test suite.
- Draft persistence and simple receipt layout test suite.
- Final code coverage analysis (>85% target across Domain and Application layers).

### Excluded Work
- Writing new application business features or expanding scope.
- Frontend UI development.

### Modules Affected
- All modules across the entire backend solution.

### Deliverables
- Comprehensive automated integration test suite (`PosSystem.IntegrationTests`) targeting `net10.0`.
- Stress test report verifying inventory concurrency invariants.
- Final Backend Verification Report certifying implementation readiness.

---

## 4. Prerequisites and Dependencies
- **Required Completed Phases**: Phases 00 through 08.

---

## 5. Technical Analysis & Architectural Decisions

### End-to-End Test Execution under .NET 10 LTS
```mermaid
flowchart TD
    SETUP["1. Environment Check<br>Verify net10.0 SDK & EF Core 10 migrations"]
    MASTER["2. Master Data & Catalog<br>Create Supplier, Category, Product (No stock created)"]
    BARCODE["3. Code 128 Engine<br>Sequential generation 100001..., Selling Price on label, no reuse"]
    PURCHASE["4. Globally Unique Purchase<br>Unique invoice number, First receiving confirms stock"]
    DRAFT["5. Sales Draft Session<br>Save draft, verify no stock deduction, reopen & edit"]
    CHECKOUT["6. Atomic Checkout<br>Aggregate lines, conditional stock decrement, record SalePayments"]
    RECEIPT["7. Simple Receipt<br>Verify strictly 9 items, no cashier/customer breakdown"]
    CANCEL["8. Admin-Only Purchase Cancellation<br>Reverse stock atomically, assert negative stock rejection"]
    SALES["9. Sales Review<br>Audit Cairo time zone completed sales, assert draft exclusion"]
    SETTINGS["10. Settings<br>Change username & password"]

    SETUP --> MASTER --> BARCODE --> PURCHASE --> DRAFT --> CHECKOUT --> RECEIPT --> CANCEL --> SALES --> SETTINGS
```

---

## 6. Database Changes
*No database schema changes. Verifies existing schema and indexes under realistic query workloads.*

---

## 7. Business Logic

### Confirmed Verification Scenarios (All 12 Decisions Mapped)
1. **Decision 01**: Barcode label displays product's Selling Price. Purchase Price is absent.
2. **Decision 02**: Barcode symbology is strictly Code 128.
3. **Decision 03**: Barcode number generation is sequential (`100001`...). Uniqueness guaranteed.
4. **Decision 04**: Incomplete sales invoices saved as Draft; no stock deduction or payment recording until completed; drafts excluded from completed sales history. Completed invoices support subsequent payments via `AddPaymentToInvoiceCommand` reducing `RemainingAmount` and transitioning to `Paid` without altering customer balance.
5. **Decision 05**: Purchase invoice numbers are globally unique across all suppliers. Duplicate numbers return 409 Conflict.
6. **Decision 06**: Received purchase invoices can be cancelled by Admin, reversing stock atomically. Reversing is rejected if stock would become negative. Received invoices cannot be deleted (returns 400 Bad Request directing to cancellation); draft purchases can be deleted cleanly.
7. **Decision 07**: Simple sales receipt contains strictly the 9 specified fields. No cashier, customer, or payment breakdowns.
8. **Decision 08**: Customer outstanding balance is managed independently via dedicated manual operations; decoupled from sales invoices.
9. **Decision 09**: Only Admin users may edit or cancel received purchase invoices. Cashiers receive 403 Forbidden.
10. **Decision 10**: Assigned barcode numbers are permanently registered in `BarcodeReservations`; historical codes can never be reassigned across products or tables.
11. **Decision 11**: Product creation creates no stock or inventory record. First confirmed receiving creates inventory item with received quantity. Negative stock prevented.
12. **Decision 12**: Solution builds cleanly and all tests pass targeting **.NET 10 LTS (`net10.0`)**.

---

## 8. Implementation Tasks and Subtasks
- `TASK-09-01`: End-to-end integration test suite targeting `net10.0`.
- `TASK-09-02`: Concurrency race condition test verifying atomic conditional stock updates.
- `TASK-09-03`: Sales draft persistence lifecycle test suite.
- `TASK-09-03b`: Subsequent payments integration test suite (`POST /api/v1/pos/invoices/{id}/payments`): verifies `RemainingAmount` reduction, multi-payment completion, fully paid rejection, overpayment rejection, draft invoice payment rejection, and customer balance non-mutation.
- `TASK-09-04`: Global purchase invoice uniqueness test suite.
- `TASK-09-05`: Admin-only purchase cancellation & negative stock protection test suite, including assertion that `DELETE /api/v1/purchases/{id}` on received invoices returns 400 Bad Request directing to `/cancel`, and draft purchase deletion returns 204 No Content.
- `TASK-09-06`: Sequential Code 128 barcode generation & `BarcodeReservations` master reservation table uniqueness test suite preventing cross-table reuse.
- `TASK-09-07`: Simple sales receipt layout reflection audit (asserting strictly 9 fields).
- `TASK-09-08`: Independent customer balance adjustment test suite.

---

## 9. Validation and Error Handling
- Verifies that all 4xx and 5xx errors conform strictly to RFC 7807 `ProblemDetails` with correlation IDs.

---

## 10. Security Considerations
- Validate JWT authentication, Admin vs Cashier role enforcement (Decision 09), and token expiry.

---

## 11. Testing Strategy
- Automated integration test execution via `dotnet test Backend/tests/PosSystem.IntegrationTests`.
- Target: 100% pass rate and >85% code coverage across Domain and Application layers.

---

## 12. Acceptance Criteria
1. All 12 decision test scenarios pass with zero failures under .NET 10.
2. Concurrent checkouts prevent overselling under parallel execution.
3. Reversing purchase receiving prevents negative stock.
4. Receipts display store identity: Younes Perfumes & Cosmetics with strictly 9 agreed items.
5. All negative constraints verified.

---

## 13. Definition of Done
Phase 09 is complete when the entire backend test suite passes under `net10.0` and the backend is certified for production deployment and frontend integration.

---

## 14. Next Phase Handoff
Phase 09 completes the entire backend implementation lifecycle. All artifacts and verification results are handed off to the frontend development team.
