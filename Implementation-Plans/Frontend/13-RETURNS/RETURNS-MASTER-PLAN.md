# Returns & Refunds Master Implementation Plan (Backend Dependency)
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/13-RETURNS/RETURNS-MASTER-PLAN.md`  
**Module:** Returns & Refunds (`13-RETURNS`)  
**Author:** Senior Frontend Architect & Systems Analyst  
**Date:** November 5, 2026  
**Status:** BLOCKED / BACKEND DEPENDENCY (Formal Gap Audit)  

---

## 1. Executive Status & Formal Backend Gap Audit

> [!WARNING]
> **CRITICAL ARCHITECTURAL FINDING:**  
> During repository discovery and API contract inspection, it was determined that the existing .NET 10 backend **currently contains NO implementation for sales returns or customer refunds**:
> - There is NO `ReturnsController` in `Backend/src/PosSystem.Api/Controllers/`.
> - There is NO `ReturnInvoice` or `SaleReturn` domain entity in `Backend/src/PosSystem.Domain/Entities/`.
> - There are NO EF Core migrations, MediatR commands, validators, or database tables for returns.

### Non-Negotiable Architectural Policy:
In accordance with project rules:
1. The frontend planning team will **NOT invent fake API endpoints** or mock contracts.
2. The frontend planning team will **NOT modify backend code**.
3. The Returns Module is formally classified as a **CRITICAL BACKEND DEPENDENCY (GAP)**.
4. The workflow specification below outlines the approved retail business requirements so backend engineers can implement the matching domain entities, endpoints, and database schema, after which the frontend can be implemented.

---

## 2. Intended Target Business Workflow (Requirements Specification)

Once supported by backend capabilities, the customer sales return workflow will function as follows:

```mermaid
sequenceDiagram
    autonumber
    actor Customer
    actor Cashier
    participant UI as Returns Screen (/returns)
    participant API as PosSystem.Api (Pending)
    participant DB as SQL Server (Pending)

    Customer->>Cashier: Brings perfume item to return with receipt
    Cashier->>UI: Enters original Invoice Number (e.g. INV-20261105-0014)
    UI->>API: GET /api/v1/sales/{invoiceNumber}/returnable-items (Required Endpoint)
    API-->>UI: Returns invoice items, sold quantities, and previously returned quantities
    Cashier->>UI: Selects item to return and enters Return Quantity (<= Sold Quantity)
    Cashier->>UI: Selects Refund Tender (Cash, ElectronicWallet, or Customer Balance Credit)
    Cashier->>UI: Confirms Return
    UI->>API: POST /api/v1/returns (Required Endpoint)
    API->>DB: Atomic Transaction:
    Note over API,DB: 1. Creates ReturnInvoice record<br>2. Restores inventory quantity (+ReturnedQty)<br>3. Records financial refund transaction
    API-->>UI: 200 OK + ReturnReceiptPayload
    UI->>Cashier: Prints Return Thermal Receipt
```

---

## 3. Required Backend Contracts (Pending Deliverables)

To unblock the frontend implementation of Returns, the backend must supply the following endpoints:

| Required Endpoint | HTTP Method | Expected Responsibility |
| :--- | :--- | :--- |
| `/api/v1/sales/{invoiceNumber}/returnable-items` | `GET` | Fetches original completed sales invoice line items, verifying quantities eligible for return. |
| `/api/v1/returns` | `POST` | Processes the return: atomically restores physical inventory stock, generates a return record, and logs the refund method. |
| `/api/v1/returns` | `GET` | Historical list of customer returns with date filtering in Cairo local time. |
| `/api/v1/returns/{id}` | `GET` | Detailed line item snapshot of a historical return invoice. |
| `/api/v1/returns/{id}/receipt` | `GET` | Printable return thermal receipt payload. |

---

## 4. Frontend Screen Plans in This Module

1. **[Returns Dependency & Workflow Specification Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/13-RETURNS/SCREENS/RETURNS-DEPENDENCY-AND-SPECIFICATION-SCREEN.md)**: Architectural holding screen rendering the dependency notice in Development, and detailing the full UI layout when unblocked.

---

## 5. Acceptance Criteria for Unblocking

- Backend implements domain entity `SaleReturn` and `ReturnsController`.
- Database migration establishes `ReturnInvoices` and `ReturnInvoiceItems` tables.
- Integration tests verify atomic inventory restoration and refund tracking.
- Once certified, the frontend implementation phase can proceed without redesigning the UX.
