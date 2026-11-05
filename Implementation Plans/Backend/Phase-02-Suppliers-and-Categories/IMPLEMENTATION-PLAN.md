# Phase 02 — Suppliers & Categories Management
`Implementation Plans/Backend/Phase-02-Suppliers-and-Categories/IMPLEMENTATION-PLAN.md`
**Store Business Identity**: Younes Perfumes & Cosmetics — يونس للعطور ومستحضرات التجميل
**Target Framework Baseline**: .NET 10 LTS (`net10.0`) | Entity Framework Core 10.0

## 1. Phase Overview
Phase 02 implements the foundational master data management for **Suppliers** and **Categories** for **Younes Perfumes & Cosmetics**. These two domain entities form the relational backbone for cataloging products and receiving supplier purchases. Per the authoritative requirements, all supplier interactions are centralized under the `Supplier` entity; no `Brand` entity or brand-based concept exists. All dropdowns and lookups are dynamically retrieved from the database with zero hardcoding.

---

## 2. Objectives
1. Implement full CRUD operations for `Suppliers` and `Categories` under **.NET 10 LTS**.
2. Enforce domain uniqueness constraints (Unique Name) and soft-deletion rules.
3. Expose dynamic, lightweight lookup endpoints (`/api/v1/suppliers/lookup`, `/api/v1/categories/lookup`) for frontend dropdowns.
4. Guarantee that newly created suppliers and categories are immediately available for product creation and purchase intake.
5. Strictly eliminate any `Brand` entity, table, or property from the codebase.

---

## 3. Scope

### Included Work
- Domain entities: `Supplier`, `Category` inheriting from `AuditableEntity`.
- EF Core 10 configurations with unique indexes on `Name` (filtered by `IsDeleted = false`).
- Application layer CQRS Commands, Queries, DTOs, and FluentValidation rules:
  - Create, Update, Delete (Soft), GetAll, GetById, and GetLookup for Suppliers.
  - Create, Update, Delete (Soft), GetAll, GetById, and GetLookup for Categories.
- API Controllers: `SuppliersController`, `CategoriesController`.
- Database Migration: `20261105_AddSuppliersAndCategories`.

### Excluded Work
- Brand management or Brand workflows (strictly prohibited).
- Store identity registration as a Supplier (store identity is Younes Perfumes & Cosmetics).

### Modules Affected
- **Suppliers & Categories (الموردون والأصناف)** (Section 7 of Requirements Report).
- Dynamic data feed for Products and Purchases modules.

### Deliverables
- Fully functional CRUD APIs for Suppliers and Categories.
- Lightweight lookup endpoints for dynamic UI binding.
- Unit and integration tests covering CRUD and soft-deletion invariants under .NET 10.

---

## 4. Prerequisites and Dependencies
- **Required Completed Phases**: Phase 01 (Database Infrastructure & Identity Foundation).

---

## 5. Technical Analysis & Architectural Decisions
- **Zero Brand Rule**: The specification states: *"الاعتماد في التوريد والشراء يكون على Supplier وليس Brand. لا يوجد حقل Brand في دورة العمل المتفق عليها"*. No Brand table or column will be introduced. Store identity is Younes Perfumes & Cosmetics (not a Supplier).
- **Dynamic Lookup Optimization**: Lightweight endpoints (`/lookup`) return strictly `{ id, name }` projections of active (`IsDeleted == false`) records.
- **Soft Deletion & Referential Integrity**: When a Supplier or Category is deleted, `IsDeleted` is set to `true`. EF Core global query filters exclude them from lookups while preserving historical referential integrity.

---

## 6. Database Changes

### Entities Involved
- `Suppliers`
- `Categories`

### Entity Schema: `Suppliers`
| Column | Type | Constraints | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `Id` | `INT` | PK, Identity(1,1) | — | Primary Key |
| `Name` | `NVARCHAR(150)` | NOT NULL, Unique | — | Supplier business name |
| `ContactPerson` | `NVARCHAR(100)` | NULL | NULL | Primary contact person |
| `PhoneNumber` | `NVARCHAR(20)` | NULL | NULL | Contact phone |
| `Address` | `NVARCHAR(250)` | NULL | NULL | Physical/business address |
| `IsDeleted` | `BIT` | NOT NULL | `0` | Soft delete flag |
| `CreatedAtUtc` | `DATETIME2(7)` | NOT NULL | `GETUTCDATE()` | Audit timestamp |
| `LastModifiedAtUtc`| `DATETIME2(7)` | NULL | NULL | Audit timestamp |

### Entity Schema: `Categories`
| Column | Type | Constraints | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `Id` | `INT` | PK, Identity(1,1) | — | Primary Key |
| `Name` | `NVARCHAR(100)` | NOT NULL, Unique | — | Category name |
| `Description` | `NVARCHAR(500)` | NULL | NULL | Category description |
| `IsDeleted` | `BIT` | NOT NULL | `0` | Soft delete flag |
| `CreatedAtUtc` | `DATETIME2(7)` | NOT NULL | `GETUTCDATE()` | Audit timestamp |
| `LastModifiedAtUtc`| `DATETIME2(7)` | NULL | NULL | Audit timestamp |

### Indexes
- `IX_Suppliers_Name` (Unique, filtered `WHERE IsDeleted = 0`).
- `IX_Categories_Name` (Unique, filtered `WHERE IsDeleted = 0`).

---

## 7. Business Logic
- Supplier name unique among active suppliers.
- Category name unique among active categories.
- Newly added records appear immediately in lookup endpoints without caching staleness.

---

## 8. API Design
- `POST, GET, PUT, DELETE /api/v1/suppliers` & `/api/v1/suppliers/lookup`
- `POST, GET, PUT, DELETE /api/v1/categories` & `/api/v1/categories/lookup`

---

## 9. Implementation Tasks and Subtasks
- `TASK-02-01`: Domain entities and EF Core 10 mappings.
- `TASK-02-02`: Migration generation `AddSuppliersAndCategories`.
- `TASK-02-03`: Supplier CRUD and lookup handlers.
- `TASK-02-04`: Category CRUD and lookup handlers.
- `TASK-02-05`: Controllers and Swagger integration.

---

## 10. Validation and Error Handling
- Duplicate name $\to$ `409 Conflict`.
- Missing required fields $\to$ `400 Bad Request`.

---

## 11. Security Considerations
- JWT Bearer authentication required.

---

## 12. Testing Strategy
- Unit tests for command validators.
- Integration tests verifying dynamic appearance in lookups.

---

## 13. Acceptance Criteria
1. Full CRUD for Suppliers and Categories operational under .NET 10.
2. Dynamic lookup endpoints return active records in $<50\text{ms}$.
3. Zero references to `Brand` exist anywhere in the code.

---

## 14. Definition of Done
Phase 02 is complete when all Supplier and Category endpoints are active and passing all tests.

---

## 15. Next Phase Handoff
Phase 02 delivers the foreign key foundations required by **Phase 03: Products & Barcode Generation Engine**.
