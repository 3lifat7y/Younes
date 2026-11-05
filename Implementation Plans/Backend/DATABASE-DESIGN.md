# Database Design Plan — POS System Backend
**Store Business Identity**: Younes Perfumes & Cosmetics — يونس للعطور ومستحضرات التجميل
**Target Framework Baseline**: .NET 10 LTS (`net10.0`) | Entity Framework Core 10.0

## 1. Overview & Architectural Principles

This document serves as the authoritative architectural blueprint for the relational database schema of the **POS and Inventory Management System** for **Younes Perfumes & Cosmetics** (**يونس للعطور ومستحضرات التجميل**). The database schema is designed to enforce strict referential integrity, historical financial auditability, high-throughput point-of-sale transactions, partial and subsequent payment tracking, and bulletproof inventory consistency.

The schema design incorporates all **12 Authoritative Business Decisions** and the **Three Refinements**:
1. **Barcode Label Price (Decision 01)**: Barcode labels display strictly the product's **Selling Price** alongside Product Name, Barcode Image, and Barcode Number. Purchase Price is strictly excluded.
2. **Barcode Symbology (Decision 02)**: Standardized on **Code 128** for all internally generated barcodes.
3. **Sequential Barcode Generation & Unified Reservation (Decisions 03 & 10 + Correction 2)**: Generated sequentially via `BarcodeSequence` (starting at `100001`). All barcode numbers ever generated or assigned are permanently registered in a dedicated **`BarcodeReservations`** table. Barcode numbers can **never** be reassigned to any other product, eliminating cross-table reuse at the database constraint level.
4. **Sales Draft Persistence & Subsequent Payments (Decision 04 + Correction 1)**: Incomplete sales invoices are persisted with `Status = 'Draft'`. Drafts do **not** deduct inventory, do **not** record payments, and are **not** treated as completed sales. Once completed, invoices support initial and **subsequent payments** (`POST /api/v1/pos/invoices/{id}/payments`), atomically updating `PaidAmount`, `RemainingAmount`, and `PaymentStatus` (`PartiallyPaid` $\to$ `Paid`).
5. **Global Purchase Invoice Number Uniqueness (Decision 05)**: `PurchaseInvoices.InvoiceNumber` is enforced as **globally unique** across all suppliers via a database unique index (`UX_PurchaseInvoices_InvoiceNumber`).
6. **Purchase Deletion vs Cancellation (Decision 06 + Correction 3)**:
   - `Draft` purchase invoices can be deleted (`DELETE /api/v1/purchases/{id}`).
   - `Received` purchase invoices **cannot be deleted** (hard-deleted or soft-deleted). Attempting to delete a received invoice returns HTTP 400 Bad Request with: *"Received invoices cannot be deleted; use POST /api/v1/purchases/{id}/cancel instead."*
   - Received purchase invoices must be cancelled through `POST /api/v1/purchases/{id}/cancel`, which reverses stock atomically inside a database transaction and rejects the operation if resulting stock would become negative.
7. **Simple Sales Receipt Layout (Decision 07)**: Receipts output strictly 9 elements: Store Name, Invoice Number, Date/Time, Product Names, Quantities, Unit Selling Prices, Total Amount, Paid Amount, and Remaining Amount. Cashier details, customer details, and payment method breakdowns are omitted from the simple receipt.
8. **Customer Outstanding Balance Decoupling (Decision 08)**: `Customers.OutstandingBalance` is maintained independently through dedicated manual adjustment operations. Sales invoice remaining amounts do not automatically modify customer balances.
9. **Role-Based Purchase Permissions (Decision 09)**: Editing or cancelling received purchase invoices is restricted to **Admin** users at the API and domain authorization level.
10. **Inventory Initialization (Decision 11)**: Product creation does **not** create an `InventoryItem` record. The inventory record is initialized strictly upon the first confirmed purchase receiving. Subsequent receiving increases stock; completed sales decrease stock. Negative inventory is strictly prevented.
11. **Zero Sales Tax**: System does not apply sales tax. Invoice total is purely the sum of selling prices and quantities.
12. **Target Framework (Decision 12)**: Designed for **.NET 10 LTS** (`net10.0`) and EF Core 10.0.

---

## 2. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    CATEGORIES ||--o{ PRODUCTS : categorizes
    SUPPLIERS ||--o{ PRODUCTS : supplies
    SUPPLIERS ||--o{ PURCHASE_INVOICES : bills
    PURCHASE_INVOICES ||--|{ PURCHASE_INVOICE_ITEMS : contains
    PRODUCTS ||--o{ PURCHASE_INVOICE_ITEMS : referenced_in
    PRODUCTS ||--o{ BARCODE_RESERVATIONS : owns_reserved_codes
    BARCODE_RESERVATIONS ||--o| BARCODES : active_code
    BARCODE_RESERVATIONS ||--o{ BARCODE_HISTORIES : historical_code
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
        nvarchar(500) Description
        bit IsDeleted
        datetime2 CreatedAtUtc
        datetime2 LastModifiedAtUtc
    }

    SUPPLIERS {
        int Id PK
        nvarchar(150) Name UK
        nvarchar(100) ContactPerson
        nvarchar(20) PhoneNumber
        nvarchar(250) Address
        bit IsDeleted
        datetime2 CreatedAtUtc
        datetime2 LastModifiedAtUtc
    }

    PRODUCTS {
        int Id PK
        nvarchar(200) Name
        int CategoryId FK
        int SupplierId FK
        decimal(18_4) DefaultPurchasePrice
        decimal(18_4) SellingPrice
        bit IsDeleted
        datetime2 CreatedAtUtc
        datetime2 LastModifiedAtUtc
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
        datetime2 GeneratedAtUtc
        datetime2 LastModifiedAtUtc
    }

    BARCODE_HISTORIES {
        int Id PK
        int ProductId FK
        varchar(50) OldBarcodeNumber FK
        varchar(50) NewBarcodeNumber
        nvarchar(250) Reason
        datetime2 ReplacedAtUtc
        int ReplacedByUserId FK
    }

    INVENTORY_ITEMS {
        int Id PK
        int ProductId FK, UK
        int AvailableQuantity "Check >= 0"
        datetime2 LastUpdatedUtc
        rowversion RowVersion
    }

    PURCHASE_INVOICES {
        int Id PK
        nvarchar(100) InvoiceNumber UK "Global Uniqueness"
        int SupplierId FK
        datetime2 InvoiceDate
        decimal(18_4) TotalAmount
        nvarchar(30) Status "Draft | Received | Cancelled"
        datetime2 ReceivedAtUtc
        datetime2 CancelledAtUtc
        int CancelledByUserId FK
        nvarchar(250) CancellationReason
        bit IsDeleted
        datetime2 CreatedAtUtc
        datetime2 LastModifiedAtUtc
    }

    PURCHASE_INVOICE_ITEMS {
        int Id PK
        int PurchaseInvoiceId FK
        int ProductId FK
        nvarchar(200) ProductNameSnapshot
        int Quantity
        decimal(18_4) ActualPurchasePricePerUnit
        decimal(18_4) LineTotal
    }

    CUSTOMERS {
        int Id PK
        nvarchar(150) Name
        nvarchar(20) PhoneNumber UK
        decimal(18_4) OutstandingBalance
        bit IsDeleted
        datetime2 CreatedAtUtc
        datetime2 LastModifiedAtUtc
    }

    CUSTOMER_BALANCE_ADJUSTMENTS {
        int Id PK
        int CustomerId FK
        decimal(18_4) AdjustmentAmount
        decimal(18_4) BalanceBefore
        decimal(18_4) BalanceAfter
        nvarchar(250) Reason
        datetime2 AdjustedAtUtc
        int AdjustedByUserId FK
    }

    SALES_INVOICES {
        int Id PK
        nvarchar(100) InvoiceNumber UK
        int CustomerId FK "nullable"
        int CashierUserId FK
        datetime2 InvoiceDate
        decimal(18_4) TotalAmount
        decimal(18_4) PaidAmount
        decimal(18_4) RemainingAmount
        nvarchar(30) Status "Draft | Completed"
        nvarchar(30) PaymentStatus "Unpaid | PartiallyPaid | Paid"
        datetime2 CreatedAtUtc
        datetime2 CompletedAtUtc
    }

    SALES_INVOICE_ITEMS {
        int Id PK
        int SalesInvoiceId FK
        int ProductId FK
        nvarchar(200) ProductNameSnapshot
        int QuantitySold
        decimal(18_4) SellingPricePerUnit
        decimal(18_4) LineTotal
    }

    SALE_PAYMENTS {
        int Id PK
        int SalesInvoiceId FK
        decimal(18_4) Amount "Check > 0"
        nvarchar(50) PaymentMethod "Cash | ElectronicWallet"
        datetime2 PaymentDateTimeUtc
        int CollectedByUserId FK
    }

    APP_USERS {
        int Id PK
        nvarchar(100) Username UK
        nvarchar(500) PasswordHash
        nvarchar(50) Role "Admin | Cashier"
        bit IsActive
        datetime2 CreatedAtUtc
        datetime2 LastModifiedAtUtc
    }
```

---

## 3. Entity Dictionaries & Data Specifications

### 3.1 `Categories`
- **Responsibility**: Commercial grouping of perfumes, cosmetics, and accessories for cataloging and inventory filtering.
- **Attributes**:
  - `Id`: `INT`, Primary Key, Identity(1,1).
  - `Name`: `NVARCHAR(100)`, NOT NULL, Unique constraint.
  - `Description`: `NVARCHAR(500)`, NULL.
  - `IsDeleted`: `BIT`, NOT NULL, Default `0`.
  - `CreatedAtUtc`: `DATETIME2(7)`, NOT NULL.
  - `LastModifiedAtUtc`: `DATETIME2(7)`, NULL.
- **Indexes**: `IX_Categories_Name` (Unique, filtered `WHERE IsDeleted = 0`).

### 3.2 `Suppliers`
- **Responsibility**: Central vendor registry representing parties from whom goods are purchased.
- **Attributes**:
  - `Id`: `INT`, Primary Key, Identity(1,1).
  - `Name`: `NVARCHAR(150)`, NOT NULL, Unique constraint.
  - `ContactPerson`: `NVARCHAR(100)`, NULL.
  - `PhoneNumber`: `NVARCHAR(20)`, NULL.
  - `Address`: `NVARCHAR(250)`, NULL.
  - `IsDeleted`: `BIT`, NOT NULL, Default `0`.
  - `CreatedAtUtc`: `DATETIME2(7)`, NOT NULL.
  - `LastModifiedAtUtc`: `DATETIME2(7)`, NULL.
- **Indexes**: `IX_Suppliers_Name` (Unique, filtered `WHERE IsDeleted = 0`).

### 3.3 `Products`
- **Responsibility**: Master catalog containing product titles and reference pricing.
- **Attributes**:
  - `Id`: `INT`, Primary Key, Identity(1,1).
  - `Name`: `NVARCHAR(200)`, NOT NULL.
  - `CategoryId`: `INT`, NOT NULL, FK to `Categories(Id)`.
  - `SupplierId`: `INT`, NOT NULL, FK to `Suppliers(Id)`.
  - `DefaultPurchasePrice`: `DECIMAL(18,4)`, NOT NULL (Check: `DefaultPurchasePrice >= 0`). Reference purchase cost.
  - `SellingPrice`: `DECIMAL(18,4)`, NOT NULL (Check: `SellingPrice >= 0`). Standard store retail price.
  - `IsDeleted`: `BIT`, NOT NULL, Default `0`.
  - `CreatedAtUtc`: `DATETIME2(7)`, NOT NULL.
  - `LastModifiedAtUtc`: `DATETIME2(7)`, NULL.
- **Invariants**:
  - Product creation does **NOT** capture or accept stock quantity (Decision 11).
  - Product creation does **NOT** insert an `InventoryItems` record (Decision 11).
  - Product creation does **NOT** capture or auto-generate a barcode (Decision 03).
  - Contains strictly NO `Brand` property or foreign key.
- **Indexes**:
  - `IX_Products_CategoryId` (Non-clustered).
  - `IX_Products_SupplierId` (Non-clustered).
  - `IX_Products_Name` (Non-clustered).

### 3.4 `BarcodeReservations`, `Barcodes` & `BarcodeHistories` (Decisions 01, 02, 03, 10 + Correction 2)
- **Responsibility**: Houses active Code 128 barcodes and preserves historical barcodes against reassignment via a unified master reservation registry.
- **Attributes (`BarcodeReservations`)**:
  - `BarcodeNumber`: `VARCHAR(50)`, Primary Key (Clustered). Enforces global uniqueness across all active and historical codes.
  - `ProductId`: `INT`, NOT NULL, FK to `Products(Id)`.
  - `Status`: `VARCHAR(20)`, NOT NULL (`'Active'`, `'Historical'`).
  - `ReservedAtUtc`: `DATETIME2(7)`, NOT NULL.
  - `CreatedByUserId`: `INT`, NOT NULL, FK to `AppUsers(Id)`.
- **Attributes (`Barcodes`)**:
  - `Id`: `INT`, Primary Key, Identity(1,1).
  - `ProductId`: `INT`, NOT NULL, FK to `Products(Id)`, Unique constraint (1-to-1).
  - `BarcodeNumber`: `VARCHAR(50)`, NOT NULL, Unique constraint, Foreign Key to `BarcodeReservations(BarcodeNumber)`.
  - `BarcodeFormat`: `VARCHAR(20)`, NOT NULL, Default `'CODE_128'` (Decision 02).
  - `GeneratedAtUtc`: `DATETIME2(7)`, NOT NULL.
  - `LastModifiedAtUtc`: `DATETIME2(7)`, NULL.
- **Attributes (`BarcodeHistories`)**:
  - `Id`: `INT`, Primary Key, Identity(1,1).
  - `ProductId`: `INT`, NOT NULL, FK to `Products(Id)`.
  - `OldBarcodeNumber`: `VARCHAR(50)`, NOT NULL, Foreign Key to `BarcodeReservations(BarcodeNumber)`.
  - `NewBarcodeNumber`: `VARCHAR(50)`, NOT NULL.
  - `Reason`: `NVARCHAR(250)`, NULL.
  - `ReplacedAtUtc`: `DATETIME2(7)`, NOT NULL.
  - `ReplacedByUserId`: `INT`, NOT NULL, FK to `AppUsers(Id)`.
- **Invariants**:
  - **Symbology**: Strictly **Code 128** (Decision 02).
  - **Generation**: Sequential numeric generation (`100001`, `100002`...) via database sequence `BarcodeSequence` (Decision 03).
  - **Unified Permanent Reservation**: Every number ever generated or assigned is permanently registered in `BarcodeReservations`. Replacing a barcode updates its status in `BarcodeReservations` to `'Historical'` and inserts the new barcode as `'Active'`. An old barcode number can **never** be reassigned to any other product because its primary key in `BarcodeReservations` permanently binds it to the original product (Decision 10 + Correction 2).
  - **Barcode Label**: Displays strictly Product Name, **Selling Price** (`Products.SellingPrice`), Barcode Image, and Barcode Number (Decision 01). Purchase Price and Supplier Name are strictly excluded.
- **Indexes**:
  - `PK_BarcodeReservations` (Clustered PK on `BarcodeNumber`).
  - `IX_BarcodeReservations_ProductId` (Non-clustered).
  - `UX_Barcodes_ProductId` (Unique non-clustered).
  - `UX_Barcodes_BarcodeNumber` (Unique non-clustered).
  - `IX_BarcodeHistories_ProductId` (Non-clustered).

### 3.5 `InventoryItems`
- **Responsibility**: Tracks available physical stock quantities per product.
- **Attributes**:
  - `Id`: `INT`, Primary Key, Identity(1,1).
  - `ProductId`: `INT`, NOT NULL, FK to `Products(Id)`, Unique constraint.
  - `AvailableQuantity`: `INT`, NOT NULL (Check: `AvailableQuantity >= 0`).
  - `LastUpdatedUtc`: `DATETIME2(7)`, NOT NULL.
  - `RowVersion`: `ROWVERSION`, NOT NULL (Optimistic concurrency token).
- **Invariants (Decision 11)**:
  - **No record exists upon product creation**. The record is initialized exclusively when the first confirmed purchase receiving occurs with the received quantity.
  - Subsequent confirmed receiving increases existing stock.
  - Completed sales decrease stock.
  - Cancelled purchase receiving or edits decrease/reverse stock.
  - Check constraint `AvailableQuantity >= 0` enforces absolute protection against negative stock.
  - Deductions execute via atomic conditional updates: `WHERE AvailableQuantity >= @AggregatedQty`.
- **Indexes**: `IX_InventoryItems_ProductId` (Unique non-clustered).

### 3.6 `PurchaseInvoices` & `PurchaseInvoiceItems` (Decisions 05, 06, 09 + Correction 3)
- **Responsibility**: Manages supplier purchase invoices and intake line items with distinct deletion and cancellation rules.
- **Attributes (`PurchaseInvoices`)**:
  - `Id`: `INT`, Primary Key, Identity(1,1).
  - `InvoiceNumber`: `NVARCHAR(100)`, NOT NULL, Unique constraint across the entire system (Decision 05).
  - `SupplierId`: `INT`, NOT NULL, FK to `Suppliers(Id)`.
  - `InvoiceDate`: `DATETIME2(7)`, NOT NULL.
  - `TotalAmount`: `DECIMAL(18,4)`, NOT NULL, Check `>= 0`.
  - `Status`: `NVARCHAR(30)`, NOT NULL, Default `'Draft'` (`Draft`, `Received`, `Cancelled`).
  - `ReceivedAtUtc`: `DATETIME2(7)`, NULL.
  - `CancelledAtUtc`: `DATETIME2(7)`, NULL (Decision 06).
  - `CancelledByUserId`: `INT`, NULL, FK to `AppUsers(Id)`.
  - `CancellationReason`: `NVARCHAR(250)`, NULL.
  - `IsDeleted`: `BIT`, NOT NULL, Default `0`.
  - `CreatedAtUtc`: `DATETIME2(7)`, NOT NULL.
  - `LastModifiedAtUtc`: `DATETIME2(7)`, NULL.
- **Attributes (`PurchaseInvoiceItems`)**:
  - `Id`: `INT`, Primary Key, Identity(1,1).
  - `PurchaseInvoiceId`: `INT`, NOT NULL, FK to `PurchaseInvoices(Id)`.
  - `ProductId`: `INT`, NOT NULL, FK to `Products(Id)`.
  - `ProductNameSnapshot`: `NVARCHAR(200)`, NOT NULL.
  - `Quantity`: `INT`, NOT NULL, Check `> 0`.
  - `ActualPurchasePricePerUnit`: `DECIMAL(18,4)`, NOT NULL, Check `>= 0`.
  - `LineTotal`: `DECIMAL(18,4)`, NOT NULL (Computed: `Quantity * ActualPurchasePricePerUnit`).
- **Lifecycle & Deletion Invariants (Correction 3)**:
  - `Draft` invoices can be deleted (`DELETE /api/v1/purchases/{id}`).
  - `Received` invoices **cannot be deleted**, whether hard-deleted or soft-deleted. Calling `DELETE /api/v1/purchases/{id}` on an invoice whose status is not `Draft` is rejected with `400 Bad Request` ("Received invoices cannot be deleted; use POST /api/v1/purchases/{id}/cancel instead.").
  - `Received` invoices must be cancelled via `POST /api/v1/purchases/{id}/cancel`.
  - **Only Admin users** may edit or cancel received purchase invoices (Decision 09).
  - Cancellation reverses received quantities inside a database transaction; rejected if resulting stock would be negative.
- **Indexes**:
  - `UX_PurchaseInvoices_InvoiceNumber` (Unique non-clustered, global uniqueness).
  - `IX_PurchaseInvoices_SupplierId_InvoiceDate` (Composite non-clustered).
  - `IX_PurchaseInvoiceItems_PurchaseInvoiceId` (Non-clustered).

### 3.7 `Customers` & `CustomerBalanceAdjustments`
- **Responsibility**: Registered store clients and contact reference with independent manual balance audit logging.
- **Attributes (`Customers`)**:
  - `Id`: `INT`, Primary Key, Identity(1,1).
  - `Name`: `NVARCHAR(150)`, NOT NULL.
  - `PhoneNumber`: `NVARCHAR(20)`, NOT NULL, Unique constraint.
  - `OutstandingBalance`: `DECIMAL(18,4)`, NOT NULL, Default `0.0000` (Decision 08).
  - `IsDeleted`: `BIT`, NOT NULL, Default `0`.
  - `CreatedAtUtc`: `DATETIME2(7)`, NOT NULL.
  - `LastModifiedAtUtc`: `DATETIME2(7)`, NULL.
- **Attributes (`CustomerBalanceAdjustments`)**:
  - `Id`: `INT`, Primary Key, Identity(1,1).
  - `CustomerId`: `INT`, NOT NULL, FK to `Customers(Id)`.
  - `AdjustmentAmount`: `DECIMAL(18,4)`, NOT NULL.
  - `BalanceBefore`: `DECIMAL(18,4)`, NOT NULL.
  - `BalanceAfter`: `DECIMAL(18,4)`, NOT NULL.
  - `Reason`: `NVARCHAR(250)`, NOT NULL.
  - `AdjustedAtUtc`: `DATETIME2(7)`, NOT NULL.
  - `AdjustedByUserId`: `INT`, NOT NULL, FK to `AppUsers(Id)`.
- **Invariants (Decision 08)**:
  - `OutstandingBalance` is managed **exclusively through dedicated manual operations** (`CustomerBalanceAdjustments`).
  - Sales invoices, whether unpaid, partially paid, or fully paid, have **zero** effect on `OutstandingBalance`.
- **Indexes**:
  - `IX_Customers_PhoneNumber` (Unique, filtered `WHERE IsDeleted = 0`).
  - `IX_CustomerBalanceAdjustments_CustomerId` (Non-clustered).

### 3.8 `SalesInvoices`, `SalesInvoiceItems` & `SalePayments` (Decisions 04, 07 + Correction 1)
- **Responsibility**: Header, line items, and tender transactions for sales checkout, draft sessions, and subsequent payments.
- **Attributes (`SalesInvoices`)**:
  - `Id`: `INT`, Primary Key, Identity(1,1).
  - `InvoiceNumber`: `NVARCHAR(100)`, NOT NULL, Unique constraint.
  - `CustomerId`: `INT`, NULL, FK to `Customers(Id)`.
  - `CashierUserId`: `INT`, NOT NULL, FK to `AppUsers(Id)`.
  - `InvoiceDate`: `DATETIME2(7)`, NOT NULL.
  - `TotalAmount`: `DECIMAL(18,4)`, NOT NULL, Check `>= 0` (Sum of line items, zero tax).
  - `PaidAmount`: `DECIMAL(18,4)`, NOT NULL, Default `0`, Check `>= 0`.
  - `RemainingAmount`: `DECIMAL(18,4)`, NOT NULL, Check `>= 0` (TotalAmount - PaidAmount).
  - `Status`: `NVARCHAR(30)`, NOT NULL, Default `'Draft'` (`Draft`, `Completed`) (Decision 04).
  - `PaymentStatus`: `NVARCHAR(30)`, NOT NULL, Default `'Unpaid'` (`Unpaid`, `PartiallyPaid`, `Paid`).
  - `CreatedAtUtc`: `DATETIME2(7)`, NOT NULL.
  - `CompletedAtUtc`: `DATETIME2(7)`, NULL.
- **Attributes (`SalesInvoiceItems`)**:
  - `Id`: `INT`, Primary Key, Identity(1,1).
  - `SalesInvoiceId`: `INT`, NOT NULL, FK to `SalesInvoices(Id)`.
  - `ProductId`: `INT`, NOT NULL, FK to `Products(Id)`.
  - `ProductNameSnapshot`: `NVARCHAR(200)`, NOT NULL.
  - `QuantitySold`: `INT`, NOT NULL, Check `> 0`.
  - `SellingPricePerUnit`: `DECIMAL(18,4)`, NOT NULL, Check `>= 0`.
  - `LineTotal`: `DECIMAL(18,4)`, NOT NULL (QuantitySold * SellingPricePerUnit).
- **Attributes (`SalePayments`)**:
  - `Id`: `INT`, Primary Key, Identity(1,1).
  - `SalesInvoiceId`: `INT`, NOT NULL, FK to `SalesInvoices(Id)`.
  - `Amount`: `DECIMAL(18,4)`, NOT NULL, Check `> 0`.
  - `PaymentMethod`: `NVARCHAR(50)`, NOT NULL (`'Cash'`, `'ElectronicWallet'`).
  - `PaymentDateTimeUtc`: `DATETIME2(7)`, NOT NULL.
  - `CollectedByUserId`: `INT`, NOT NULL, FK to `AppUsers(Id)`.
- **Invariants (Correction 1)**:
  - **Draft Invoices**: When `Status == 'Draft'`, `PaidAmount = 0`, no `SalePayments` exist, and stock is **not** deducted. Drafts are excluded from completed sales history.
  - **Initial Payments**: Recorded upon completion (`Status = 'Completed'`).
  - **Subsequent Payments**: Only `Completed` invoices with `PaymentStatus != 'Paid'` can receive additional payments via `POST /api/v1/pos/invoices/{id}/payments`.
  - Each payment records a new row in `SalePayments`.
  - `PaidAmount` increments, `RemainingAmount` decrements. When `RemainingAmount == 0`, `PaymentStatus` transitions to `Paid`.
  - Overpayment (`Amount > RemainingAmount`) is rejected with 400 Bad Request.
  - Customer `OutstandingBalance` is never modified.
- **Indexes**:
  - `IX_SalesInvoices_InvoiceNumber` (Unique non-clustered).
  - `IX_SalesInvoices_InvoiceDate` (Non-clustered).
  - `IX_SalesInvoices_Status` (Non-clustered).
  - `IX_SalePayments_SalesInvoiceId` (Non-clustered).

### 3.9 `AppUsers`
- **Responsibility**: System users, cashier tracking, role authorization (Admin vs Cashier), and Settings module.
- **Attributes**:
  - `Id`: `INT`, Primary Key, Identity(1,1).
  - `Username`: `NVARCHAR(100)`, NOT NULL, Unique constraint.
  - `PasswordHash`: `NVARCHAR(500)`, NOT NULL.
  - `Role`: `NVARCHAR(50)`, NOT NULL, Default `'Cashier'` (`'Admin'`, `'Cashier'`).
  - `IsActive`: `BIT`, NOT NULL, Default `1`.
  - `CreatedAtUtc`: `DATETIME2(7)`, NOT NULL.
  - `LastModifiedAtUtc`: `DATETIME2(7)`, NULL.
- **Indexes**: `IX_AppUsers_Username` (Unique non-clustered).

---

## 4. Referential Integrity & Delete Behaviors

| Parent Entity | Dependent Entity | Relationship | Delete Behavior | Justification |
| :--- | :--- | :--- | :--- | :--- |
| `Categories` | `Products` | 1-to-Many | `Restrict` | Soft delete category; prevents orphaned catalog products. |
| `Suppliers` | `Products` | 1-to-Many | `Restrict` | Soft delete supplier; prevents orphaned catalog products. |
| `Suppliers` | `PurchaseInvoices` | 1-to-Many | `Restrict` | Preserves historical purchase bills. |
| `Products` | `BarcodeReservations` | 1-to-Many | `Restrict` | Permanent preservation: Product deletion must never cascade-delete barcode reservation history. |
| `BarcodeReservations` | `Barcodes` | 1-to-1 | `Restrict` | Active barcode cannot reference non-reserved number. |
| `BarcodeReservations` | `BarcodeHistories` | 1-to-Many | `Restrict` | Historical barcodes reference permanent reservation. |
| `Products` | `InventoryItems` | 1-to-1 | `Cascade` | Deleting product removes inventory tracker. |
| `Products` | `PurchaseInvoiceItems`| 1-to-Many | `Restrict` | Product cannot be deleted if referenced in purchase history. |
| `Products` | `SalesInvoiceItems` | 1-to-Many | `Restrict` | Product cannot be deleted if referenced in sales history. |
| `PurchaseInvoices (Draft)` | `PurchaseInvoiceItems`| 1-to-Many | `Cascade` | Deleting draft purchase removes staged line items. |
| `PurchaseInvoices (Received)` | Line Items / Status | 1-to-Many | **No Deletion** | **Received invoices cannot be deleted (Correction 3)**. Must be Cancelled. |
| `SalesInvoices (Draft)` | `SalesInvoiceItems` | 1-to-Many | `Cascade` | Deleting draft sales invoice cleans up draft lines. |
| `SalesInvoices (Completed)` | `SalesInvoiceItems` | 1-to-Many | `Restrict` | Completed sales are permanent legal records. |
| `SalesInvoices` | `SalePayments` | 1-to-Many | `Restrict` | Payment records are permanent accounting entries. |
| `Customers` | `SalesInvoices` | 1-to-Many | `SetNull` | Soft delete customer preserves historical sales invoices. |
| `Customers` | `CustomerBalanceAdjustments`| 1-to-Many| `Cascade` | Deleting customer cleans up audit trail. |

---

## 5. Transaction Boundaries & Concurrency Control

### 5.1 Cashier Sales Finalization Transaction
```sql
BEGIN TRANSACTION;
  -- 1. Aggregate duplicate product lines in the draft:
  --    e.g. Line 1: Item A (qty 2) + Line 2: Item A (qty 3) -> Item A (qty 5)
  -- 2. Deduct inventory atomically using conditional update:
  --    UPDATE InventoryItems
  --    SET AvailableQuantity = AvailableQuantity - @AggregatedQty,
  --        LastUpdatedUtc = GETUTCDATE()
  --    WHERE ProductId = @ProductId AND AvailableQuantity >= @AggregatedQty;
  --    IF @@ROWCOUNT = 0 -> THROW InsufficientStockException and ROLLBACK!
  -- 3. Transition SalesInvoice from 'Draft' to 'Completed':
  --    UPDATE SalesInvoices SET Status = 'Completed', CompletedAtUtc = GETUTCDATE(),
  --                             TotalAmount = @TotalAmount, PaidAmount = @InitialPaidAmount,
  --                             RemainingAmount = @RemainingAmount, PaymentStatus = @PaymentStatus
  --    WHERE Id = @InvoiceId;
  -- 4. Insert initial SalePayments records (if tendered at checkout).
  --    Validate InitialPaidAmount <= TotalAmount.
  -- 5. Commit transaction.
COMMIT TRANSACTION;
```

### 5.2 Subsequent Payment Transaction (Correction 1)
```sql
BEGIN TRANSACTION;
  -- 1. Lock and retrieve SalesInvoice by Id:
  --    SELECT TotalAmount, PaidAmount, RemainingAmount, Status, PaymentStatus
  --    FROM SalesInvoices WITH (UPDLOCK, ROWLOCK) WHERE Id = @InvoiceId;
  -- 2. Validate:
  --    IF Status != 'Completed' -> THROW InvalidBusinessRuleException ("Draft invoices cannot receive payments.")
  --    IF PaymentStatus = 'Paid' OR RemainingAmount = 0 -> THROW InvalidBusinessRuleException ("Invoice is already fully paid.")
  --    IF @PaymentAmount > RemainingAmount -> THROW InvalidBusinessRuleException ("Payment amount exceeds remaining balance.")
  -- 3. Insert SalePayment record:
  --    INSERT INTO SalePayments (SalesInvoiceId, Amount, PaymentMethod, PaymentDateTimeUtc, CollectedByUserId)
  --    VALUES (@InvoiceId, @PaymentAmount, @PaymentMethod, GETUTCDATE(), @CashierUserId);
  -- 4. Atomically update SalesInvoice totals and status:
  --    UPDATE SalesInvoices
  --    SET PaidAmount = PaidAmount + @PaymentAmount,
  --        RemainingAmount = RemainingAmount - @PaymentAmount,
  --        PaymentStatus = CASE WHEN (RemainingAmount - @PaymentAmount) = 0 THEN 'Paid' ELSE 'PartiallyPaid' END
  --    WHERE Id = @InvoiceId;
  -- 5. Customer.OutstandingBalance is NOT modified.
COMMIT TRANSACTION;
```

### 5.3 Received Purchase Cancellation Transaction (Correction 3)
```sql
BEGIN TRANSACTION;
  -- Enforce: Caller must have Admin role!
  -- 1. Retrieve PurchaseInvoice:
  --    IF Status != 'Received' -> THROW InvalidBusinessRuleException ("Only Received invoices can be cancelled.")
  -- 2. For each item in PurchaseInvoiceItems:
  --    Verify InventoryItems.AvailableQuantity - Quantity >= 0
  --    IF deficit: THROW NegativeStockPreventedException ("Stock cannot be reversed: resulting inventory would be negative.") and ROLLBACK!
  -- 3. For each item:
  --    UPDATE InventoryItems
  --    SET AvailableQuantity = AvailableQuantity - Quantity, LastUpdatedUtc = GETUTCDATE()
  --    WHERE ProductId = @ProductId;
  -- 4. UPDATE PurchaseInvoices
  --    SET Status = 'Cancelled', CancelledAtUtc = GETUTCDATE(),
  --        CancelledByUserId = @AdminUserId, CancellationReason = @Reason
  --    WHERE Id = @PurchaseInvoiceId;
  -- 5. The invoice is NOT deleted; it remains permanently archived as 'Cancelled'.
COMMIT TRANSACTION;
```

---
*End of Database Design Plan.*
