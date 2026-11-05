# Master Implementation Plan — POS System Backend
**Store Business Identity**: Younes Perfumes & Cosmetics — يونس للعطور ومستحضرات التجميل
**Target Framework Baseline**: .NET 10 LTS (`net10.0`) | C# 13

## 1. Project Overview

This document serves as the central architectural reference and execution roadmap for the backend of the **Point of Sale (POS) and Inventory Management System** designed specifically for **Younes Perfumes & Cosmetics** (**يونس للعطور ومستحضرات التجميل**). The system provides a fast, resilient, and auditable retail solution covering cashier sales with server-side draft persistence, multi-tender partial payments, inventory control with strict overselling prevention, supplier purchase intake with reversible and cancellable receiving lifecycles, product cataloging with sequential Code 128 barcode generation and replacement auditing, independent customer balance tracking, and administrative settings.

The functional requirements and business rules described herein are derived strictly from the authoritative **POS System Final Requirements Report** (*التقرير النهائي لنظام إدارة المبيعات والمخزون*) and fully aligned with the **12 Approved Business Decisions** (Decisions 01 through 12).

---

## 2. Complete Requirements Summary & Approved Business Decisions

| Module | Core Responsibility | Approved Workflows & Invariants |
| :--- | :--- | :--- |
| **1. Home (Cashier)** | Rapid, single-screen sales execution and daily operational overview. | • **Sales Draft Persistence (Decision 04)**: Cashiers can save incomplete sales as `Draft`, reopen, and continue editing. Drafts do **not** deduct inventory, do **not** record payments, and are **not** counted in completed sales metrics.<br>• Product selection via name search or barcode scan.<br>• Quantity controls with duplicate product line aggregation prior to checkout (Decision 05).<br>• **No Sales Tax**: In accordance with Decision 01, the system does not apply sales tax ($\text{TotalAmount} = \sum(\text{Qty} \times \text{SellingPrice})$).<br>• **Multi-Tender & Partial Payments**: Invoices support full, partial, and multiple payment transactions using `Cash` and `ElectronicWallet`. Invoice tracks `TotalAmount`, `PaidAmount`, `RemainingAmount`, and derived `PaymentStatus` (`Unpaid`, `PartiallyPaid`, `Paid`). Paid amount cannot exceed total.<br>• **Subsequent Payments**: Completed unpaid or partially paid invoices can receive subsequent payments via `POST /api/v1/pos/invoices/{id}/payments` (`AddPaymentToInvoiceCommand`) reducing `RemainingAmount` and transitioning `PaymentStatus` to `Paid` when zero. Overpayments, payments on draft invoices, and payments on fully paid invoices are rejected; customer balance remains unchanged.<br>• **Customer Linkage (Decision 08)**: Optional customer assignment. Invoice `RemainingAmount` does **NOT** automatically modify `Customers.OutstandingBalance`.<br>• **Simple Sales Receipt (Decision 07)**: Receipt outputs strictly: Store Name ("Younes Perfumes & Cosmetics"), Invoice Number, Date/Time, Product Names, Quantities, Unit Selling Prices, Total Amount, Paid Amount, and Remaining Amount. (No cashier, customer, or payment breakdown on simple receipt).<br>• Atomic conditional stock deduction. Today's feed and daily summary evaluated using **Africa/Cairo** local calendar boundaries. |
| **2. Sales** | Historical sales auditing and period filtering. | • Review finalized completed sales invoices (`Status = 'Completed'`) over intervals: Daily, Weekly, Monthly, and Custom Date Range. Drafts are excluded.<br>• **Store Time Zone**: Evaluates intervals based on Egypt local time (**`Africa/Cairo`**), converting local calendar boundaries to UTC half-open intervals ($[\text{StartUtc}, \text{EndUtc})$).<br>• Aggregate period sales total calculation ($\sum \text{TotalAmount}$).<br>• Invoice list view (Invoice Number, Cairo Local Timestamp, Total Amount).<br>• Detailed item breakdown (Product Name, Quantity Sold, Unit Selling Price).<br>• Simple receipt reprinting support.<br>• **Strict rule**: No profit calculations or broad financial reporting; historical unit prices are immutable. |
| **3. Products** | Master product catalog and barcode engine. | • Product creation captures strictly: Name, Supplier, Category, Default Purchase Price, and Selling Price.<br>• **Strict rule (Decision 11)**: Product creation does NOT capture stock quantity, does NOT create an inventory record, and does NOT auto-generate a barcode.<br>• **Code 128 Symbology (Decision 02)**: All generated product barcodes use Code 128 exclusively.<br>• **Sequential Barcode Generation (Decision 03)**: Barcode numbers are generated sequentially (e.g. `100001`, `100002`). Every assigned barcode is globally unique.<br>• **Unified Barcode Reservation (Decision 10)**: Barcode numbers are permanently registered in a dedicated `BarcodeReservations` master table (PK `BarcodeNumber`). Once assigned, numbers can never be reassigned across products or tables. Replaced barcodes are archived in `BarcodeHistories`.<br>• **Barcode Label Price (Decision 01)**: Barcode label displays strictly: Product Name, **Selling Price**, Barcode Image, and Barcode Number. Purchase Price and Supplier Name are strictly excluded.<br>• Multi-copy barcode label printing payload. Catalog management: list, search, edit, soft-delete. |
| **4. Inventory** | Central warehouse quantity tracking & consistency. | • Real-time tracking of available stock quantities per product.<br>• **First-Receiving Initialization (Decision 11)**: Creating a product does NOT create an `InventoryItem` record. An inventory record is initialized strictly upon the first confirmed purchase receiving operation with the received quantity.<br>• Subsequent confirmed receiving increases existing stock.<br>• Completed sales decrease stock.<br>• **Overselling Prevention**: Stock deductions execute via atomic conditional updates (`WHERE AvailableQuantity >= @AggregatedQty`) inside a single database transaction across aggregated line items. Absolute prevention of negative inventory.<br>• Multi-criteria search and filter by Barcode, Product Name, Category, and Supplier. |
| **5. Purchases** | Supplier purchase invoice intake and stock receiving. | • Record supplier invoices with Supplier Invoice Number, Supplier selection, Invoice Date, and Line Items.<br>• **Global Invoice Number Uniqueness (Decision 05)**: `PurchaseInvoices.InvoiceNumber` must be globally unique across all suppliers.<br>• Line items capture: Product, Quantity, Actual Unit Purchase Price, and Line Total.<br>• First receiving confirmation initializes inventory records; subsequent receiving increases stock.<br>• **Purchase Invoice Deletion vs. Cancellation (Decision 06)**: Draft purchase invoices can be deleted (`DELETE /api/v1/purchases/{id}`). Received purchase invoices CANNOT be deleted (returns 400 Bad Request: "Received invoices cannot be deleted; use POST /api/v1/purchases/{id}/cancel instead."); received invoices must be cancelled by Admin users via `POST /api/v1/purchases/{id}/cancel`, which atomically reverses stock and prevents negative inventory.<br>• **Received Purchase Cancellation & Editing (Decisions 06 & 09)**: Only **Admin users** may edit or cancel received purchase invoices. Cancellation/editing reverses previous stock movements atomically inside a database transaction, rejecting the operation if resulting stock would become negative.<br>• Historical unit purchase prices remain frozen in line items. |
| **6. Customers** | Client registry and balance tracking. | • Customer entity captures: Customer Name, Phone Number, and Outstanding Balance.<br>• Standard CRUD operations and POS customer lookup.<br>• **Independent Balance Management (Decision 08)**: `Customers.OutstandingBalance` is managed independently through dedicated manual operations. It is **never** automatically increased or decreased when sales invoices are created, partially paid, or completed.<br>• Strict rule: No marketing campaigns, loyalty points, or promotional tiers. |
| **7. Suppliers & Categories**| Relational metadata management. | • Supplier CRUD (used across Products and Purchases).<br>• Category CRUD (used across Products and Inventory filtering).<br>• Dynamic database retrieval for all dropdowns (zero hardcoded values).<br>• **Strict rule**: Sourcing relies exclusively on `Supplier`. No `Brand` entity or brand relationships exist anywhere in the system. Store identity is Younes Perfumes & Cosmetics (not a Supplier). |
| **8. Settings** | Administrative account maintenance. | • Limited strictly to changing the current authenticated user's Username and Password.<br>• No unrequested application configuration or peripheral settings. |

---

## 3. Technology Stack & Target Framework Decisions (Decision 12)

The solution is standardized on **.NET 10 LTS** across all projects:

| Component | Selected Technology | Target Framework & Technical Justification |
| :--- | :--- | :--- |
| **Runtime & SDK** | **.NET 10 LTS (C# 13)** | `net10.0` target framework across Domain, Application, Infrastructure, API, and Test projects. Verified available in environment (`10.0.402`). Enterprise LTS support, enhanced performance, and native modern language features. |
| **ORM** | Entity Framework Core 10.0 | Strongly-typed LINQ queries, schema migrations, optimistic concurrency tokens (`RowVersion`), and atomic conditional SQL update capabilities. |
| **Database** | Microsoft SQL Server | ACID compliance, row-level concurrency locking for inventory protection, and database-level unique constraints. |
| **Validation** | FluentValidation 11+ | Strongly-typed command validation, cross-property logic (`PaidAmount <= TotalAmount`). |
| **Barcode Engine** | ZXing.Net / SkiaSharp | Pure Code 128 1D linear barcode rendering without platform-specific GDI+ dependencies. |
| **Time Zone Engine** | `TimeZoneInfo` (`Africa/Cairo`) | Conversion of Egypt local calendar dates to half-open UTC query intervals ($[\text{StartUtc}, \text{EndUtc})$). |
| **Authentication & Auth** | ASP.NET Core Identity + JWT | Stateless bearer tokens with claims-based role authorization (`Admin` vs `Cashier`). |
| **Testing** | xUnit, FluentAssertions, WebApplicationFactory | Unit and integration test suites targeting `net10.0`. |

---

## 4. Backend Architecture Overview

```mermaid
graph TD
    API["PosSystem.Api (net10.0)<br>Controllers, Middleware, Swagger, Auth Filters"]
    APP["PosSystem.Application (net10.0)<br>Commands, Queries, DTOs, Validators, Interfaces"]
    DOM["PosSystem.Domain (net10.0)<br>Entities, Value Objects, Invariants, Domain Exceptions"]
    INFRA["PosSystem.Infrastructure (net10.0)<br>EF Core 10, SQL Server, Code 128 Engine, Identity"]

    API --> APP
    API --> INFRA
    APP --> DOM
    INFRA --> APP
    INFRA --> DOM
```

---

## 5. Database Architecture Overview

```mermaid
erDiagram
    CATEGORIES ||--o{ PRODUCTS : categorizes
    SUPPLIERS ||--o{ PRODUCTS : supplies
    SUPPLIERS ||--o{ PURCHASE_INVOICES : bills
    PURCHASE_INVOICES ||--|{ PURCHASE_INVOICE_ITEMS : contains
    PRODUCTS ||--o{ PURCHASE_INVOICE_ITEMS : referenced_in
    PRODUCTS ||--o{ BARCODE_RESERVATIONS : permanently_reserves
    BARCODE_RESERVATIONS ||--o| BARCODES : active_instance
    BARCODE_RESERVATIONS ||--o{ BARCODE_HISTORIES : tracks_replacements
    PRODUCTS ||--o| BARCODES : identified_by
    PRODUCTS ||--o{ BARCODE_HISTORIES : tracks_replacements
    PRODUCTS ||--o| INVENTORY_ITEMS : tracked_by
    CUSTOMERS ||--o{ SALES_INVOICES : associated_with
    CUSTOMERS ||--o{ CUSTOMER_BALANCE_ADJUSTMENTS : audit_adjustments
    SALES_INVOICES ||--|{ SALES_INVOICE_ITEMS : contains
    SALES_INVOICES ||--o{ SALE_PAYMENTS : paid_via
    PRODUCTS ||--o{ SALES_INVOICE_ITEMS : sold_in
    APP_USERS ||--o{ SALES_INVOICES : executed_by
    APP_USERS ||--o{ SALE_PAYMENTS : collected_by
    APP_USERS ||--o{ CUSTOMER_BALANCE_ADJUSTMENTS : authorized_by

    CATEGORIES {
        int Id PK
        nvarchar(100) Name UK
    }

    SUPPLIERS {
        int Id PK
        nvarchar(150) Name UK
    }

    PRODUCTS {
        int Id PK
        nvarchar(200) Name
        decimal DefaultPurchasePrice
        decimal SellingPrice
    }

    BARCODE_RESERVATIONS {
        varchar(50) BarcodeNumber PK
        int ProductId FK
        varchar(20) Status "Active | Historical"
        datetime2 ReservedAtUtc
        int CreatedByUserId FK
    }

    BARCODES {
        int Id PK
        int ProductId FK, UK
        varchar(50) BarcodeNumber FK, UK
        varchar(20) BarcodeFormat "CODE_128"
    }

    BARCODE_HISTORIES {
        int Id PK
        int ProductId FK
        varchar(50) OldBarcodeNumber FK, UK
        varchar(50) NewBarcodeNumber
    }

    INVENTORY_ITEMS {
        int Id PK
        int ProductId FK, UK
        int AvailableQuantity "Check >= 0"
        rowversion RowVersion
    }

    PURCHASE_INVOICES {
        int Id PK
        nvarchar(100) InvoiceNumber UK "Global Uniqueness"
        int SupplierId FK
        nvarchar(30) Status "Draft | Received | Cancelled"
    }

    PURCHASE_INVOICE_ITEMS {
        int Id PK
        int PurchaseInvoiceId FK
        int ProductId FK
        int Quantity
        decimal ActualPurchasePricePerUnit
    }

    CUSTOMERS {
        int Id PK
        nvarchar(150) Name
        nvarchar(20) PhoneNumber UK
        decimal OutstandingBalance
    }

    CUSTOMER_BALANCE_ADJUSTMENTS {
        int Id PK
        int CustomerId FK
        decimal AdjustmentAmount
        decimal BalanceBefore
        decimal BalanceAfter
        nvarchar(250) Reason
    }

    SALES_INVOICES {
        int Id PK
        nvarchar(100) InvoiceNumber UK
        nvarchar(30) Status "Draft | Completed"
        decimal TotalAmount "No Tax"
        decimal PaidAmount
        decimal RemainingAmount
        nvarchar(30) PaymentStatus "Unpaid | PartiallyPaid | Paid"
    }

    SALES_INVOICE_ITEMS {
        int Id PK
        int SalesInvoiceId FK
        int ProductId FK
        int QuantitySold
        decimal SellingPricePerUnit
    }

    SALE_PAYMENTS {
        int Id PK
        int SalesInvoiceId FK
        decimal Amount "Check > 0"
        nvarchar(50) PaymentMethod "Cash | ElectronicWallet"
    }

    APP_USERS {
        int Id PK
        nvarchar(100) Username UK
        nvarchar(50) Role "Admin | Cashier"
    }
```

---

## 6. Complete Phase Roadmap (Targeting .NET 10 LTS)

| Phase | Directory | Description & Deliverables | Pre-requisites |
| :--- | :--- | :--- | :--- |
| **Phase 00** | `Phase-00-Project-Setup-and-Architecture` | Solution setup under **.NET 10 LTS (`net10.0`)**, Clean Architecture layers, RFC 7807 Exception Handling, Swagger, DI. | None |
| **Phase 01** | `Phase-01-Database-and-Identity-Foundation` | EF Core 10 DbContext, initial migrations, ASP.NET Core Identity with `Admin` and `Cashier` roles, Settings Module (Change Username/Password). | Phase 00 |
| **Phase 02** | `Phase-02-Suppliers-and-Categories` | Supplier & Category master data CRUD, dynamic database lookups, zero Brand rule. | Phase 01 |
| **Phase 03** | `Phase-03-Products-and-Barcode-Engine` | Product CRUD without quantity/barcode; **Code 128 sequential barcode engine** (`100001`...) with replacement confirmation and **no number reuse** (`BarcodeHistories`); **Selling Price on label**. | Phase 02 |
| **Phase 04** | `Phase-04-Purchases-and-Receiving` | Purchase Invoice intake with **globally unique invoice numbers**; Confirm Receiving workflow; **Admin-only Reversible Edit & Cancellation** with stock reversal and negative stock checks. | Phase 03 |
| **Phase 05** | `Phase-05-Inventory-Management` | **First-Receiving stock initialization** (no stock on product creation); **Atomic conditional deductions**; duplicate line aggregation; multi-criteria filtering. | Phase 03, Phase 04 |
| **Phase 06** | `Phase-06-Customers-Management` | Customer registry CRUD; phone uniqueness; **independent manual balance adjustments** (`CustomerBalanceAdjustments`); decoupled from invoices. | Phase 01 |
| **Phase 07** | `Phase-07-Home-Cashier-and-Sales-Execution` | Cashier POS workspace; **Server-side sales draft persistence**; **No sales tax**; multi-tender partial payments (`SalePayments`); duplicate line aggregation; atomic stock deduction; **Simple Receipt layout (strictly 9 fields)**; Cairo-based daily summary. | Phase 03, Phase 05, Phase 06 |
| **Phase 08** | `Phase-08-Sales-Review-and-Auditing` | Historical sales filtering (**`Africa/Cairo`** normalized to UTC half-open intervals); period totals; detailed item snapshots; simple receipt reprinting. Drafts excluded. | Phase 07 |
| **Phase 09** | `Phase-09-Integration-Hardening-and-Verification` | End-to-end integration test suite covering all 12 decisions under `net10.0`; concurrency stress testing; transaction rollback testing; negative scope audit. | All prior phases |

---

## 7. Status of Approved Decisions

| Decision ID | Description | Approved Specification |
| :---: | :--- | :--- |
| **DEC-01** | Barcode Label Price | Barcode labels display strictly the product's **Selling Price**. Purchase Price is excluded. |
| **DEC-02** | Barcode Symbology | Standardized on **Code 128** exclusively for all generated barcodes. |
| **DEC-03** | Barcode Number Generation | Automatic sequential numeric strategy (`100001`, `100002`...). Uniqueness guaranteed. |
| **DEC-04** | Sales Draft Persistence | Incomplete sales saved as `Draft` in database; editable by cashiers; no stock or payment impact until completed. |
| **DEC-05** | Purchase Invoice Uniqueness | `PurchaseInvoices.InvoiceNumber` is **globally unique** across the entire system. |
| **DEC-06** | Received Purchase Cancellation | Received invoices may be cancelled/edited; reverses stock atomically; rejected if resulting stock is negative. |
| **DEC-07** | Sales Receipt Layout | Simple receipt containing strictly: Store Name ("Younes Perfumes & Cosmetics"), Invoice Number, Date/Time, Products, Quantities, Unit Selling Prices, Total Amount, Paid Amount, Remaining Amount. |
| **DEC-08** | Customer Outstanding Balance | Kept and managed independently via dedicated manual operations; decoupled from sales invoices. |
| **DEC-09** | Received Purchase Permissions | Only **Admin** users may edit or cancel received purchase invoices. Cashiers denied (403 Forbidden). |
| **DEC-10** | Barcode Historical Reuse | Assigned barcode numbers are permanently reserved; previously used codes are never reassigned. Old codes archived in `BarcodeHistories`. |
| **DEC-11** | Inventory Initialization | Product creation does not create inventory records. First confirmed receiving initializes inventory with received quantity. Negative stock prevented. |
| **DEC-12** | Target Framework | Standardized on **.NET 10 LTS (`net10.0`)** and EF Core 10.0 across all projects. |

---
*End of Master Implementation Plan.*
