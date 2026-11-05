# Phase 06 — Customers Management & Balance Invariants
`Implementation Plans/Backend/Phase-06-Customers-Management/IMPLEMENTATION-PLAN.md`
**Store Business Identity**: Younes Perfumes & Cosmetics — يونس للعطور ومستحضرات التجميل
**Target Framework Baseline**: .NET 10 LTS (`net10.0`) | Entity Framework Core 10.0

## 1. Phase Overview
Phase 06 implements the **Customers** module for **Younes Perfumes & Cosmetics**. It provides client registry management, contact reference, and independent customer balance tracking. In strict accordance with approved Decision 08:
- **Independent Balance Management**: `Customers.OutstandingBalance` is maintained independently through dedicated manual adjustment operations (`CustomerBalanceAdjustments`).
- It is **never** automatically increased or decreased when sales invoices are created, partially paid, or completed.
- Invoice `RemainingAmount` belongs strictly to the sales invoice and is kept completely separate from customer `OutstandingBalance`.

---

## 2. Objectives
1. Implement the `Customer` entity under **.NET 10 LTS** capturing strictly: Customer Name, Phone Number, and Outstanding Balance.
2. Deliver full CRUD APIs for Customer registration, listing, editing, and soft deletion.
3. Enforce domain uniqueness constraints on customer phone numbers.
4. Implement customer search/lookup endpoints for the POS cashier screen.
5. Implement dedicated **Manual Balance Adjustment** operations with complete audit history (`CustomerBalanceAdjustments`).
6. Guarantee that unpaid invoice remaining amounts do not modify customer balances.

---

## 3. Scope

### Included Work
- Domain entities: `Customer`, `CustomerBalanceAdjustment` inheriting from `AuditableEntity`.
- Unique index on `PhoneNumber` (filtered for active records).
- Application CQRS Commands & Queries:
  - `CreateCustomerCommand`
  - `UpdateCustomerCommand`
  - `DeleteCustomerCommand` (Soft delete)
  - `AdjustCustomerBalanceCommand` (Dedicated manual operation - Decision 08)
  - `GetCustomerBalanceHistoryQuery`
  - `GetCustomersQuery` (Paginated list & search)
  - `LookupCustomersQuery` (For cashier autocomplete)
- API Controller: `CustomersController`.
- Database Migration: `20261105_AddCustomersModule`.

### Excluded Work
- Automatic balance adjustments from sales invoice checkout or partial payments (strictly prohibited by Decision 08).
- Loyalty points, reward cards, promotional tiers (strictly prohibited).

### Modules Affected
- **Customers (العملاء)** (Section 6 of Requirements Report).
- Interacts with Home Cashier checkout (Phase 07).

---

## 4. Prerequisites and Dependencies
- **Required Completed Phases**: Phase 01 (Database Infrastructure & Identity Foundation).

---

## 5. Technical Analysis & Architectural Decisions

### Independent Balance Management Architecture (Decision 08)
```mermaid
flowchart TD
    SALE["Sales Invoice Completed<br>Total: 600, Paid: 400<br>RemainingAmount: 200"]
    CUST["Customer Record<br>Khaled Taha<br>OutstandingBalance: 500.00"]

    SALE -.->|Strictly Prohibited: Does NOT Mutate| CUST

    MANUAL["Admin/Cashier Manual Operation<br>POST /customers/{id}/balance-adjustment<br>AdjustmentAmount: -200, Reason: 'Cash receipt #404'"]
    ADJ["CustomerBalanceAdjustments Record<br>Old: 500.00, Delta: -200.00, New: 300.00"]

    MANUAL -->|Dedicated Manual Update| CUST
    MANUAL -->|Audit Log| ADJ
```

---

## 6. Database Changes

### Entities Involved
- `Customers`
- `CustomerBalanceAdjustments`

### Entity Schema: `Customers`
| Column | Type | Constraints | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `Id` | `INT` | PK, Identity(1,1) | — | Primary Key |
| `Name` | `NVARCHAR(150)` | NOT NULL | — | Customer full name |
| `PhoneNumber` | `NVARCHAR(20)` | NOT NULL, Unique | — | Mobile / phone contact |
| `OutstandingBalance`| `DECIMAL(18,4)`| NOT NULL | `0.0000` | Manually tracked balance (Decision 08) |
| `IsDeleted` | `BIT` | NOT NULL | `0` | Soft delete flag |
| `CreatedAtUtc` | `DATETIME2(7)` | NOT NULL | `GETUTCDATE()` | Audit timestamp |
| `LastModifiedAtUtc`| `DATETIME2(7)` | NULL | NULL | Audit timestamp |

### Entity Schema: `CustomerBalanceAdjustments`
| Column | Type | Constraints | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `Id` | `INT` | PK, Identity(1,1) | — | Primary Key |
| `CustomerId` | `INT` | NOT NULL, FK to `Customers(Id)` | — | Customer reference |
| `AdjustmentAmount` | `DECIMAL(18,4)`| NOT NULL | — | Credit/Debit adjustment delta |
| `BalanceBefore` | `DECIMAL(18,4)`| NOT NULL | — | Snapshot balance prior to change |
| `BalanceAfter` | `DECIMAL(18,4)`| NOT NULL | — | Snapshot balance post change |
| `Reason` | `NVARCHAR(250)`| NOT NULL | — | Mandatory explanation |
| `AdjustedAtUtc` | `DATETIME2(7)` | NOT NULL | `GETUTCDATE()` | Adjustment timestamp |
| `AdjustedByUserId`| `INT` | NOT NULL, FK to `AppUsers(Id)` | — | User who executed adjustment |

### Indexes
- `IX_Customers_PhoneNumber` (Unique, filtered `WHERE IsDeleted = 0`).
- `IX_CustomerBalanceAdjustments_CustomerId` (Non-clustered).

---

## 7. Business Logic

### Confirmed Business Rules
1. **Attributes & Identity**:
   - Customer must have a Name and unique Phone Number.
2. **Independent Balance Management (Decision 08)**:
   - `OutstandingBalance` is modified exclusively through dedicated manual adjustment calls.
   - Sales invoices, whether unpaid, partially paid, or fully paid, have **zero** effect on `OutstandingBalance`.
   - Every manual adjustment requires a mandatory reason and records full audit trail into `CustomerBalanceAdjustments`.

---

## 8. API Design

### 8.1 Create Customer (REQ-CST-02)
- **Route**: `POST /api/v1/customers`
- **Request Body**:
  ```json
  {
    "name": "Khaled Taha",
    "phoneNumber": "+201088776655",
    "initialBalance": 0.00
  }
  ```

### 8.2 Adjust Customer Balance Manually (Decision 08)
- **Route**: `POST /api/v1/customers/{id}/balance-adjustment`
- **Request Body**:
  ```json
  {
    "adjustmentAmount": -200.00,
    "reason": "Payment receipt #508 settled in showroom"
  }
  ```
- **Response 200 OK**:
  ```json
  {
    "customerId": 14,
    "balanceBefore": 500.00,
    "adjustmentAmount": -200.00,
    "balanceAfter": 300.00,
    "adjustedAtUtc": "2026-11-05T02:30:00Z"
  }
  ```

### 8.3 Customer Lookup for POS Screen (REQ-HOM-06)
- **Route**: `GET /api/v1/customers/lookup?query={term}`

---

## 9. Implementation Tasks and Subtasks
- `TASK-06-01`: Customer and CustomerBalanceAdjustment entities under `net10.0`.
- `TASK-06-02`: Migration generation `AddCustomersModule`.
- `TASK-06-03`: Customer CRUD handlers.
- `TASK-06-04`: Dedicated manual balance adjustment handler with audit logging.
- `TASK-06-05`: Customer lookup autocomplete query.

---

## 10. Validation and Error Handling
- Duplicate phone number $\to$ `409 Conflict`.
- Missing reason on balance adjustment $\to$ `400 Bad Request`.

---

## 11. Security Considerations
- Balance adjustment endpoint captures authenticated `UserId` for audit history.

---

## 12. Testing Strategy
- Integration tests:
  - Partial sales invoice checkout does not mutate customer `OutstandingBalance`.
  - Manual balance adjustment updates balance and logs history.

---

## 13. Acceptance Criteria
1. Customer phone uniqueness enforced.
2. Sales invoices never mutate customer balance.
3. Balance adjustments execute via dedicated manual operations with full audit trails.

---

## 14. Definition of Done
Phase 06 is complete when customer records, lookups, and manual balance adjustment operations pass all integration tests under .NET 10.

---

## 15. Next Phase Handoff
Phase 06 provides the customer selection data required by **Phase 07: Home Cashier & Sales Execution**.
