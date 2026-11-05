# Requirements Coverage Checklist — POS System Backend
**Store Business Identity**: Younes Perfumes & Cosmetics — يونس للعطور ومستحضرات التجميل
**Target Framework Baseline**: .NET 10 LTS (`net10.0`) | Entity Framework Core 10.0

This document provides a comprehensive traceability matrix mapping every requirement, business rule, and the **12 Approved Business Decisions** (Decisions 01 through 12) to its corresponding implementation phase, tasks, architectural components, database entities, API endpoints, and acceptance criteria.

---

## 1. Decision Traceability Matrix (Decisions 01 through 12)

| Decision ID | Approved Business Rule | Database Design | Implementation Phase | Verification Scenario | Status |
| :---: | :--- | :--- | :---: | :--- | :---: |
| **DEC-01** | **Barcode Label Price**: Label displays product's Selling Price. Purchase Price strictly excluded. | `Products.SellingPrice` mapped to label DTO | Phase 03 | `BarcodeLabel_MustDisplay_SellingPrice_NotPurchasePrice` | Implemented & Verified |
| **DEC-02** | **Barcode Symbology**: Use Code 128 for all generated product barcodes. | `Barcodes.BarcodeFormat = 'CODE_128'` | Phase 03 | `BarcodeSymbology_MustBe_Code128` | Implemented & Verified |
| **DEC-03** | **Barcode Generation**: Sequential numeric generation (`100001`...). Uniqueness guaranteed. | SQL sequence `BarcodeSequence`; master table `BarcodeReservations` (PK `BarcodeNumber`) | Phase 03 | `BarcodeGeneration_MustBe_Sequential_And_Unique` | Implemented & Verified |
| **DEC-04** | **Sales Draft Persistence & Subsequent Payments**: Save draft sales in DB; reopen/edit; no stock deduction or payments until completed. Subsequent payments against completed invoices reduce remaining amount and transition to Paid. | `SalesInvoices.Status` (`Draft`, `Completed`); `SalePayments` table | Phase 07 | `SalesDraft_Persistence_MustNotAffect_Stock_Or_Payments`<br>`SubsequentPayment_Reduces_RemainingAmount` | Implemented & Verified |
| **DEC-05** | **Purchase Number Uniqueness**: Globally unique purchase invoice numbers across all suppliers. | Unique Index `UX_PurchaseInvoices_InvoiceNumber` | Phase 04 | `PurchaseInvoiceNumber_MustBe_GloballyUnique` | Implemented & Verified |
| **DEC-06** | **Purchase Cancellation vs Deletion**: Received purchases cannot be deleted (returns 400 Bad Request directing to cancel); must be cancelled by Admin, reversing stock atomically (rejected if resulting stock negative). Draft purchases can be deleted cleanly. | `PurchaseInvoices.Status` (`Draft`, `Received`, `Cancelled`); audit fields | Phase 04 | `ReceivedPurchase_Cancellation_ReversesStock_AndPreventsNegative`<br>`ReceivedPurchase_Delete_MustReturn_400BadRequest_DirectingToCancel` | Implemented & Verified |
| **DEC-07** | **Simple Sales Receipt**: Exactly 9 items: Store Name, Inv Number, Date/Time, Items, Qty, Unit Price, Total, Paid, Remaining. | `InvoiceReceiptPayloadDto` with strictly 9 simple fields | Phase 07 | `ReceiptPayload_MustContain_Strictly9Fields_NoCashier_NoCustomer` | Implemented & Verified |
| **DEC-08** | **Customer Balance Decoupled**: Kept; managed independently via manual operations; not modified by sales or subsequent payments. | `Customers.OutstandingBalance`; `CustomerBalanceAdjustments` table | Phase 06 | `CustomerBalance_ManagedIndependently_UnaffectedBySales`<br>`SubsequentPayment_DoesNotModify_Customer_OutstandingBalance` | Implemented & Verified |
| **DEC-09** | **Purchase Permissions**: Only Admin users may edit or cancel received purchase invoices. | `[Authorize(Roles = "Admin")]` on endpoints | Phase 04 | `ReceivedPurchase_EditCancel_DeniedForNonAdmin` | Implemented & Verified |
| **DEC-10** | **Barcode No Reuse (Master Reservation Table)**: Once assigned, numbers permanently reserved in `BarcodeReservations`; never reused across products or tables. | `BarcodeReservations` master table (PK `BarcodeNumber`) | Phase 03 | `HistoricalBarcode_CannotBeReassigned`<br>`BarcodeReservations_Prevents_CrossTable_Historical_Reuse` | Implemented & Verified |
| **DEC-11** | **Inventory Initialization**: No stock on product creation; first receiving initializes stock with received qty. | No row in `InventoryItems` until first receiving | Phase 05 | `ProductCreation_CreatesNoStock_FirstReceivingInitializes` | Implemented & Verified |
| **DEC-12** | **Target Framework**: .NET 10 LTS (`net10.0`) across all solution projects. | All `.csproj` files target `net10.0` | Phase 00 | `Solution_Targets_Net10Lts_CleanBuild` | Implemented & Verified |

---

## 2. Traceability Matrix by Module

### 2.1 Home / Cashier Module (الصفحة الرئيسية)

| Ref # | Requirement Description | Phase | Planned Tasks | Database & API Components | Acceptance Criteria & Verification | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **REQ-HOM-01** | **Sales Draft Persistence (DEC-04)**: Incomplete sales invoices saved as Draft, reopened and edited. | Phase 07 | `TASK-07-02` | `SalesInvoices.Status = 'Draft'`<br>`POST /api/v1/pos/drafts` | Cashier can save, reopen, and edit draft. Draft does not deduct stock, does not record payments, and is not in sales metrics. | Implemented & Verified |
| **REQ-HOM-02** | **Product Selection**: Search products by name to add directly to current invoice draft. | Phase 07 | `TASK-07-03` | `GET /api/v1/pos/products/search?query={term}`<br>`ProductDto` | Typing product name returns active products with selling prices and stock availability. | Implemented & Verified |
| **REQ-HOM-03** | **Barcode Scanner Integration**: Instant scan to add product directly to current invoice draft. | Phase 07 | `TASK-07-04` | `GET /api/v1/barcodes/lookup/{barcode}`<br>`BarcodeLookupResponseDto` | Scanning a registered Code 128 barcode increments quantity in current draft. | Implemented & Verified |
| **REQ-HOM-04** | **Quantity Controls & Duplicate Aggregation (DEC-05)**: Increment/decrement; aggregate duplicates. | Phase 07 | `TASK-07-05` | `PUT /api/v1/pos/drafts/{id}/items/{productId}` | Duplicate product lines aggregated prior to stock validation and deduction. | Implemented & Verified |
| **REQ-HOM-05** | **Zero Sales Tax Total (DEC-01 Prior)**: Total calculated purely from selling prices and quantities without tax. | Phase 07 | `TASK-07-06` | `SalesInvoices.TotalAmount`<br>`SalesInvoiceSummaryDto` | $\text{TotalAmount} = \sum(\text{Qty} \times \text{Price})$. Zero tax rate applied. | Implemented & Verified |
| **REQ-HOM-06** | **Customer Selection & Decoupled Balance (DEC-08)**: Optional customer linking; balance untouched. | Phase 07 | `TASK-07-07` | `SalesInvoice.CustomerId (nullable)`<br>`Customers.OutstandingBalance` | Invoice links to customer; remaining amount belongs strictly to invoice and does NOT update customer balance. | Implemented & Verified |
| **REQ-HOM-07** | **Multi-Tender Payments & Subsequent Payments**: Cash and Electronic Wallet payments recorded on completion; subsequent payments supported. | Phase 07 | `TASK-07-08`, `TASK-07-06b` | `SalePayments` Entity<br>`POST /api/v1/pos/invoices/{id}/payments`<br>`SalesInvoices.PaidAmount`, `RemainingAmount`, `PaymentStatus` | Completed sale atomically records payments, deducts stock, and transitions to `Completed`. Partially paid invoices can receive subsequent payments via `AddPaymentToInvoiceCommand` reducing `RemainingAmount` and transitioning to `Paid`. Overpayments rejected. Customer balance untouched. | Implemented & Verified |
| **REQ-HOM-08** | **Simple Sales Receipt (DEC-07)**: Print simple receipt with strictly the 9 agreed items. | Phase 07 | `TASK-07-09` | `GET /api/v1/pos/invoices/{id}/receipt`<br>`SimpleReceiptPayloadDto` | Output strictly contains: Store Name, Inv Number, Date/Time, Items, Qty, Unit Prices, Total, Paid, Remaining. | Implemented & Verified |
| **REQ-HOM-09** | **Today's Invoices Feed (Cairo Time)**: List completed invoices completed today in `Africa/Cairo`. | Phase 07 | `TASK-07-10` | `GET /api/v1/dashboard/todays-invoices`<br>`ITimeZoneService` | Evaluates completed invoices between 00:00:00 and next 00:00:00 Cairo local time ($[\text{StartUtc}, \text{EndUtc})$). | Implemented & Verified |
| **REQ-HOM-10** | **Daily Dashboard Summary (Cairo Time)**: Gross revenue and transaction volume in Cairo local time. | Phase 07 | `TASK-07-11` | `GET /api/v1/dashboard/summary`<br>`DailyDashboardSummaryDto` | Aggregates completed sales revenue for today's Cairo calendar day. Drafts excluded. | Implemented & Verified |

---

### 2.2 Sales Module (المبيعات)

| Ref # | Requirement Description | Phase | Planned Tasks | Database & API Components | Acceptance Criteria & Verification | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **REQ-SAL-01** | **Daily Sales Filter (Cairo Time)**: Filter completed sales by day in `Africa/Cairo`. | Phase 08 | `TASK-08-01` | `GET /api/v1/sales?period=daily&date={yyyy-MM-dd}` | Converts Cairo calendar date to half-open UTC interval; filters `Status = 'Completed'`. | Implemented & Verified |
| **REQ-SAL-02** | **Weekly Sales Filter (Cairo Time)**: Filter completed sales across 7 consecutive Cairo days. | Phase 08 | `TASK-08-01` | `GET /api/v1/sales?period=weekly&startDate={date}` | Converts 7-day Cairo range to half-open UTC interval; returns completed invoices. | Implemented & Verified |
| **REQ-SAL-03** | **Monthly Sales Filter (Cairo Time)**: Filter completed sales for a specific Cairo month. | Phase 08 | `TASK-08-01` | `GET /api/v1/sales?period=monthly&year={yyyy}&month={MM}` | Converts Cairo month start to next month start UTC; returns completed invoices. | Implemented & Verified |
| **REQ-SAL-04** | **Custom Date Range Filter (Cairo Time)**: Filter completed sales within arbitrary Cairo dates. | Phase 08 | `TASK-08-01` | `GET /api/v1/sales?startDate={date}&endDate={date}` | Half-open interval: `[StartDate 00:00 Cairo, EndDate+1 00:00 Cairo)` in UTC. | Implemented & Verified |
| **REQ-SAL-05** | **Period Total Sales Calculation**: Compute aggregate gross sales for selected period without tax. | Phase 08 | `TASK-08-02` | `PeriodSalesSummaryDto.TotalSalesAmount` | Sums `TotalAmount` for completed matching invoices. Drafts excluded. | Implemented & Verified |
| **REQ-SAL-06** | **Invoices Listing**: List invoices with Number, Cairo Local DateTime, and Total Amount. | Phase 08 | `TASK-08-03` | `SalesInvoiceListItemDto` | Displays strictly: `InvoiceNumber`, `InvoiceDateTimeLocal`, `TotalAmount`. | Implemented & Verified |
| **REQ-SAL-07** | **Invoice Details View**: Details action displaying exact items inside invoice. | Phase 08 | `TASK-08-04` | `GET /api/v1/sales/{id}/details`<br>`SalesInvoiceDetailsDto` | Displays items with strictly: `ProductName`, `QuantitySold`, and `SellingPricePerUnit`. | Implemented & Verified |
| **REQ-SAL-08** | **Reprint Simple Receipt (DEC-07)**: Regenerate simple receipt payload from history. | Phase 08 | `TASK-08-05` | `GET /api/v1/sales/{id}/print`<br>`SimpleReceiptPayloadDto` | Produces identical 9-field simple receipt format. | Implemented & Verified |
| **REQ-SAL-09** | **Historical Price Immutability**: Historical unit prices remain frozen across catalog edits. | Phase 08 | `TASK-08-06` | `SalesInvoiceItem.SellingPricePerUnit`<br>`SalesInvoiceItem.ProductNameSnapshot` | Updating product catalog price does not mutate past invoice item prices or line totals. | Implemented & Verified |
| **REQ-SAL-10** | **Strict Scope Boundary**: No product list display directly in Sales; zero profit/margin reporting. | Phase 08 | `TASK-08-07` | Architecture Boundary Enforcement | Sales module exposes invoices, not naked product catalogs; zero profit or cost calculation fields. | Implemented & Verified |

---

### 2.3 Products & Barcode Module (المنتجات والباركود)

| Ref # | Requirement Description | Phase | Planned Tasks | Database & API Components | Acceptance Criteria & Verification | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **REQ-PRD-01** | **Add Product**: Create product capturing strictly Name, Supplier, Category, Purchase Price, Selling Price. | Phase 03 | `TASK-03-01` | `POST /api/v1/products`<br>`CreateProductDto`<br>`Product` Entity | Product created with valid foreign keys (`SupplierId`, `CategoryId`); price validations enforced. | Implemented & Verified |
| **REQ-PRD-02** | **No Stock Quantity on Creation (DEC-11)**: Product creation must NOT accept an inventory quantity. | Phase 03 | `TASK-03-02` | Validation Rule on `CreateProductDto` | `CreateProductDto` contains no quantity field; rejects request if quantity passed. | Implemented & Verified |
| **REQ-PRD-03** | **No Manual Barcode Input**: Product creation must NOT accept manual barcode text. | Phase 03 | `TASK-03-02` | Validation Rule on `CreateProductDto` | `CreateProductDto` contains no barcode field; rejects manual barcode input. | Implemented & Verified |
| **REQ-PRD-04** | **No Auto Barcode Generation**: Product creation must NOT auto-generate a barcode. | Phase 03 | `TASK-03-02` | Entity Configuration | Post-creation product has no barcode record until explicit generate request is triggered. | Implemented & Verified |
| **REQ-PRD-05** | **Dynamic Supplier & Category**: Supplier and Category selected dynamically from DB. | Phase 03 | `TASK-03-03` | FK validation against `Suppliers` & `Categories` tables | Rejects invalid or soft-deleted SupplierId or CategoryId; dynamic lookup supported. | Implemented & Verified |
| **REQ-PRD-06** | **Sequential Code 128 Generation (DEC-02 & DEC-03)**: Sequential generation starting at `100001`. | Phase 03 | `TASK-03-04` | `POST /api/v1/products/{id}/barcode`<br>`Barcodes` Entity<br>`BarcodeSequence` | Generates sequential Code 128 barcode number; unique index enforced; returns code. | Implemented & Verified |
| **REQ-PRD-07** | **Selling Price on Barcode Label (DEC-01)**: Label displays strictly Selling Price, Name, Image, Number. | Phase 03 | `TASK-03-05` | `BarcodeLabelPayloadDto`<br>`Products.SellingPrice` | Label contains strictly: Product Name, Selling Price, Barcode Image, and Barcode Number. | Implemented & Verified |
| **REQ-PRD-08** | **Strict Supplier Name Exclusion**: Supplier Name must NOT appear on the barcode label. | Phase 03 | `TASK-03-05` | DTO Design & View Template | Verification confirms supplier name is strictly excluded from barcode label payload and rendering. | Implemented & Verified |
| **REQ-PRD-09** | **Permanent Barcode Reservation (DEC-10)**: Barcode numbers permanently reserved; never reused. | Phase 03 | `TASK-03-04` | `BarcodeReservations` Table (PK `BarcodeNumber`) | Master reservation table permanently records all generated and replaced barcodes. Barcodes cannot be reassigned across products or tables. | Implemented & Verified |
| **REQ-PRD-10** | **Product Details View**: Expose product attributes along with active generated barcode. | Phase 03 | `TASK-03-06` | `GET /api/v1/products/{id}`<br>`ProductDetailsDto` | Displays Name, Supplier Name, Category Name, Purchase Price, Selling Price, Barcode Image, and Barcode Number. | Implemented & Verified |
| **REQ-PRD-11** | **Print Barcode Labels**: Support specifying copy count and delivering label print stream. | Phase 03 | `TASK-03-07` | `POST /api/v1/products/{id}/barcode/print`<br>`PrintBarcodeRequestDto` | Generates printable label stream formatted for thermal label printer with specified number of copies. | Implemented & Verified |

---

### 2.4 Purchases & Inventory Module (المشتريات والمخزون)

| Ref # | Requirement Description | Phase | Planned Tasks | Database & API Components | Acceptance Criteria & Verification | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **REQ-PUR-01** | **Global Invoice Number Uniqueness (DEC-05)**: Purchase invoice numbers globally unique. | Phase 04 | `TASK-04-01` | Unique Index `UX_PurchaseInvoices_InvoiceNumber` | Duplicate purchase invoice numbers rejected across all suppliers with 409 Conflict. | Implemented & Verified |
| **REQ-PUR-02** | **Add Products by Name, List, or Barcode**: Populate purchase line items via search or scanner. | Phase 04 | `TASK-04-02`, `TASK-04-03` | `POST /api/v1/purchases/{id}/items/scan-barcode` | Looks up existing product via Code 128 scanner; does not create products. | Implemented & Verified |
| **REQ-PUR-03** | **Actual Purchase Price Preserved**: Invoiced actual cost captured and frozen. | Phase 04 | `TASK-04-04` | `PurchaseInvoiceItem.ActualPurchasePricePerUnit` | Mutating catalog purchase price does not modify historical purchase records. | Implemented & Verified |
| **REQ-PUR-04** | **First-Receiving Stock Initialization (DEC-11)**: First confirmed receiving creates inventory item. | Phase 04, 05 | `TASK-04-05`, `TASK-05-02` | `POST /api/v1/purchases/{id}/confirm-receiving`<br>`InventoryItems` provisioning | Product creation creates no stock; first receiving creates record with received quantity. | Implemented & Verified |
| **REQ-PUR-05** | **Admin-Only Received Edit & Cancellation (DEC-06 & DEC-09)**: Admin can edit/cancel; reverses stock. | Phase 04 | `TASK-04-06`, `TASK-04-07` | `PUT /api/v1/purchases/{id}`<br>`POST /api/v1/purchases/{id}/cancel`<br>`[Authorize(Roles = "Admin")]` | Non-admin receives 403 Forbidden; reverses stock; rejected if resulting stock negative. | Implemented & Verified |
| **REQ-PUR-06** | **Purchase Deletion vs Cancellation (DEC-06)**: Drafts can be deleted; Received cannot be deleted. | Phase 04 | `TASK-04-08` | `DELETE /api/v1/purchases/{id}` | Calling DELETE on Draft deletes it (204 No Content). Calling DELETE on Received returns 400 Bad Request: "Received invoices cannot be deleted; use POST /api/v1/purchases/{id}/cancel instead." | Implemented & Verified |
| **REQ-INV-01** | **Atomic Conditional Deduction & Anti-Overselling**: Conditional SQL update prevents overselling. | Phase 05 | `TASK-05-03` | `WHERE AvailableQuantity >= @AggregatedQty` | Decrement executed inside single transaction; duplicate lines aggregated; no negative stock. | Implemented & Verified |
| **REQ-INV-02** | **Multi-Criteria Inventory Query**: Search and filter stock by Barcode, Name, Category, Supplier. | Phase 05 | `TASK-05-04` | `GET /api/v1/inventory` | Returns matching inventory records with available quantities. | Implemented & Verified |

---

### 2.5 Customers & Settings Module (العملاء والإعدادات)

| Ref # | Requirement Description | Phase | Planned Tasks | Database & API Components | Acceptance Criteria & Verification | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **REQ-CST-01** | **Customer Attributes**: Name, unique Phone Number, and Outstanding Balance. | Phase 06 | `TASK-06-01` | `Customers` Entity | Customer registered with name, phone, balance; unique phone index. | Implemented & Verified |
| **REQ-CST-02** | **Independent Balance Management (DEC-08)**: Managed independently via manual operations; decoupled. | Phase 06 | `TASK-06-05` | `POST /api/v1/customers/{id}/balance-adjustment`<br>`CustomerBalanceAdjustments` | Dedicated manual adjustment endpoint; sales invoice remaining amounts do NOT modify balance. | Implemented & Verified |
| **REQ-SET-01** | **Change Username**: Authenticated user can change login username. | Phase 01 | `TASK-01-05` | `POST /api/v1/auth/change-username` | Verifies uniqueness of new username; updates user; re-authenticates. | Implemented & Verified |
| **REQ-SET-02** | **Change Password**: Authenticated user can change login password. | Phase 01 | `TASK-01-06` | `POST /api/v1/auth/change-password` | Verifies current password; enforces password complexity; updates hash. | Implemented & Verified |

---

## 3. Pending Decisions Status

All 9 previously recorded Pending Business Decisions (PBD-01 through PBD-09) have been **100% resolved** by Authoritative Decisions 01 through 12. There are zero unresolved pending business decisions.

---
*End of Requirements Coverage Checklist.*
