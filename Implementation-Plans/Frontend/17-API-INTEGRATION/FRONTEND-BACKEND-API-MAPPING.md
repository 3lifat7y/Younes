# Frontend-to-Backend API Contract Mapping
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/17-API-INTEGRATION/FRONTEND-BACKEND-API-MAPPING.md`  
**Module:** API Integration Architecture (`17-API-INTEGRATION`)  
**Author:** Senior Frontend Architect & Backend Integration Specialist  
**Date:** November 5, 2026  
**Status:** Approved Complete API Contract Mapping  

---

## 1. Overview & Integration Baseline

This document provides the authoritative mapping between all Frontend Angular services and the verified **.NET 10 LTS (`net10.0`)** backend endpoints. Every endpoint, route, HTTP method, DTO contract, authorization policy, and RFC 7807 error behavior is derived strictly from the implemented backend controllers in `Backend/src/PosSystem.Api/Controllers/`.

The Angular frontend interacts with these endpoints via **Angular HttpClient** (`provideHttpClient(withInterceptors([authInterceptor, errorInterceptor]))`) organized through root-provided singleton services:
- `AuthService` (`/api/v1/auth`, `/api/v1/settings/pin`)
- `DashboardService` (`/api/v1/dashboard`)
- `PosService` (`/api/v1/pos`)
- `SalesService` (`/api/v1/sales`)
- `SalesCreditService` (`/api/v1/sales`, `/api/v1/pos/invoices/{id}/payments`)
- `ProductsService` (`/api/v1/products`, `/api/v1/barcodes`)
- `InventoryService` (`/api/v1/inventory`)
- `CustomersService` (`/api/v1/customers`)
- `SuppliersService` (`/api/v1/Suppliers`)
- `CategoriesService` (`/api/v1/categories`)
- `PurchasesService` (`/api/v1/purchases`)
- `SettingsService` (`/api/v1/settings`)

---

## 2. Authentication & System PIN Endpoints (`AuthController`, `SettingsController`)

### 2.1 Shared System PIN Authentication (Single Entry Point)
- **Screen**: System PIN Login Screen (`/login`)
- **HTTP Method & Endpoint**: `POST /api/v1/auth/login` (with backward-compatible alias `POST /api/v1/auth/cashier-pin`)
- **Auth Level**: `[AllowAnonymous]`, `[EnableRateLimiting("AuthRateLimit")]`
- **Request DTO (`UnifiedLoginRequest` / `PinLoginCommand`)**:
  ```json
  { "pin": "123456" }
  ```
- **Response DTO (`LoginResponseDto`)**:
  ```json
  {
    "token": "string (JWT)",
    "username": "System",
    "role": "Admin",
    "expiresAtUtc": "2026-11-05T22:45:00Z"
  }
  ```
- **Error Codes & Rate Limiting**:
  - `400 BadRequest`: PIN does not match `^[0-9]{6,8}$`.
  - `401 Unauthorized`: Invalid PIN or System locked out due to consecutive failed attempts (RFC 7807 ProblemDetails).
  - `429 TooManyRequests`: Rate limit exceeded on IP address (AuthRateLimit policy).

### 2.2 System Operator Profile
- **Screen**: Header Topbar & Settings Overview
- **HTTP Method & Endpoint**: `GET /api/v1/auth/me`
- **Auth Level**: `[Authorize]`
- **Response DTO (`UserProfileDto`)**:
  ```json
  {
    "id": 1,
    "username": "System",
    "role": "Admin",
    "isActive": true,
    "createdAtUtc": "2026-11-05T01:00:00Z"
  }
  ```

### 2.3 Change Shared System PIN
- **Screen**: Change System PIN Screen (`/settings/pin`)
- **HTTP Method & Endpoint**: `PUT /api/v1/settings/pin` (with alias `PUT /api/v1/settings/cashier-pin`)
- **Auth Level**: `[Authorize]` (accessible by all authenticated sessions holding system role `Admin`)
- **Request DTO (`ChangePinRequest`)**:
  ```json
  {
    "currentPin": "123456",
    "newPin": "654321"
  }
  ```
- **Response**: `204 NoContent`.
- **Error Codes**:
  - `400 BadRequest`: Current PIN incorrect, or new PIN does not conform to `^[0-9]{6,8}$`.
  - `401 Unauthorized`: Token missing or expired.

---

## 3. Cashier POS & Sales Execution (`PosController`, `DashboardController`)

### 3.1 Save / Update Sales Draft (Decision 04)
- **Screen**: Cashier Register Screen (`/pos`)
- **HTTP Methods & Endpoints**:
  - Create: `POST /api/v1/pos/drafts`
  - Update: `PUT /api/v1/pos/drafts/{id}`
- **Auth Level**: `[Authorize]`
- **Request DTO (`SaveSalesDraftRequest`)**:
  ```json
  {
    "customerId": 12,
    "items": [
      { "productId": 4, "quantitySold": 2 },
      { "productId": 7, "quantitySold": 1 }
    ]
  }
  ```
- **Response DTO (`SalesInvoiceDraftDto`)**: Returns persisted draft with ID, total amount, and line items. Inventory is untouched.

### 3.2 List Active Drafts
- **Screen**: Header Drafts Badge & Active Drafts Drawer
- **HTTP Method & Endpoint**: `GET /api/v1/pos/drafts`
- **Auth Level**: `[Authorize]`
- **Response DTO (`IReadOnlyList<SalesInvoiceDraftSummaryDto>`)**: Summary list of active drafts.

### 3.3 Reopen Draft by ID
- **Screen**: Cashier Register (`/pos`)
- **HTTP Method & Endpoint**: `GET /api/v1/pos/drafts/{id}`
- **Response DTO (`SalesInvoiceDraftDto`)**: Full draft item details.

### 3.4 Discard / Delete Draft
- **Screen**: Active Drafts Drawer & POS Clear Cart
- **HTTP Method & Endpoint**: `DELETE /api/v1/pos/drafts/{id}`
- **Response**: `204 NoContent`. Error: `400 BadRequest` (if completed), `404 NotFound`.

### 3.5 Complete Sale (Checkout)
- **Screen**: Cashier Register (`/pos`) Checkout Modal
- **HTTP Method & Endpoint**: `POST /api/v1/pos/drafts/{id}/complete`
- **Auth Level**: `[Authorize]`
- **Request DTO (`CompleteSaleRequest`)**:
  ```json
  {
    "payments": [
      { "amount": 2000.00, "paymentMethod": "Cash" },
      { "amount": 450.00, "paymentMethod": "ElectronicWallet" }
    ]
  }
  ```
- **Response DTO (`CompleteSaleResultDto`)**:
  ```json
  {
    "id": 482,
    "invoiceNumber": "INV-20261105-0042",
    "totalAmount": 2450.00,
    "paidAmount": 2450.00,
    "remainingAmount": 0.00,
    "status": "Completed",
    "paymentStatus": "Paid",
    "completedAtUtc": "2026-11-05T12:15:00Z"
  }
  ```

### 3.6 Subsequent Payment on Invoice
- **Screen**: Subsequent Payment Collection Screen (`/sales/credit/:id/pay`)
- **HTTP Method & Endpoint**: `POST /api/v1/pos/invoices/{id}/payments`
- **Auth Level**: `[Authorize]`
- **Request DTO (`AddPaymentDto`)**:
  ```json
  { "amount": 500.00, "paymentMethod": "Cash" }
  ```
- **Response DTO (`PaymentResultDto`)**: Returns updated PaidAmount, RemainingAmount, and new PaymentStatus (`Paid` or `PartiallyPaid`). Customer balance is untouched (Decision 08).

### 3.7 Simple Sales Receipt (Decision 07)
- **Screen**: Thermal Print Action & Receipt Modal
- **HTTP Method & Endpoint**: `GET /api/v1/pos/invoices/{id}/receipt`
- **Auth Level**: `[Authorize]`
- **Response DTO (`SimpleSalesReceiptDto`)**: Strictly 9 fields:
  ```json
  {
    "storeName": "يونس للعطور ومستحضرات التجميل",
    "invoiceNumber": "INV-20261105-0042",
    "dateTimeLocal": "05/11/2026 02:15 م",
    "items": [
      { "productName": "عطر رويال عود 100مل", "quantity": 2, "unitSellingPrice": 850.00 }
    ],
    "totalAmount": 1700.00,
    "paidAmount": 1700.00,
    "remainingAmount": 0.00
  }
  ```

### 3.8 Today's Completed Invoices Feed (Cairo Time)
- **Screen**: Dashboard Overview Screen
- **HTTP Method & Endpoint**: `GET /api/v1/pos/invoices/today`
- **Auth Level**: `[Authorize]`
- **Response DTO (`IReadOnlyList<SalesInvoiceSummaryDto>`)**: Completed sales for today's Cairo calendar boundaries.

### 3.9 Daily Dashboard Summary (Cairo Time)
- **Screen**: Dashboard Metric Cards
- **HTTP Method & Endpoint**: `GET /api/v1/dashboard/daily-summary`
- **Auth Level**: `[Authorize]`
- **Response DTO (`DailySalesSummaryDto`)**: Aggregated totals for Cairo day.

---

## 4. Historical Sales Auditing (`SalesController`)

### 4.1 Filter Sales Invoices by Interval
- **Screen**: Sales History Screen (`/sales`)
- **HTTP Method & Endpoint**: `GET /api/v1/sales`
- **Query Parameters**: `period` (daily|weekly|monthly|custom), `date`, `startDate`, `endDate`, `year`, `month`, `page`, `pageSize`.
- **Response DTO (`SalesInvoicesListResponse`)**: TotalCount, PeriodTotalAmount, and Paged List.

### 4.2 Sales Invoice Frozen Details
- **Screen**: Sales Invoice Details Screen (`/sales/:id`)
- **HTTP Method & Endpoint**: `GET /api/v1/sales/{id}/details`
- **Response DTO (`SalesInvoiceDetailsDto`)**: Frozen item snapshots with historical unit prices.

### 4.3 Reprint Receipt
- **Screen**: Sales History & Details
- **HTTP Method & Endpoint**: `GET /api/v1/sales/{id}/print`
- **Response DTO (`SimpleSalesReceiptDto`)**: Same as 3.7.

---

## 5. Products Catalog & Barcodes (`ProductsController`, `BarcodesController`)

### 5.1 Products List & Search
- **Screen**: Products List Screen (`/products`)
- **HTTP Method & Endpoint**: `GET /api/v1/products`
- **Query Parameters**: `searchTerm`, `categoryId`, `supplierId`.
- **Response DTO (`IReadOnlyList<ProductDto>`)**.

### 5.2 Product Details by ID
- **Screen**: Product Profile Screen (`/products/:id`)
- **HTTP Method & Endpoint**: `GET /api/v1/products/{id}`
- **Response DTO (`ProductDto`)**.

### 5.3 Create Product (Decision 11)
- **Screen**: Product Creation Modal (`/products/create`)
- **HTTP Method & Endpoint**: `POST /api/v1/products`
- **Request Body (`CreateProductCommand`)**:
  ```json
  {
    "name": "عطر رويال عود 100مل",
    "categoryId": 2,
    "supplierId": 5,
    "defaultPurchasePrice": 550.00,
    "sellingPrice": 850.00
  }
  ```
- **Response DTO (`ProductDto`)**: Note: No quantity or barcode created.

### 5.4 Update Product
- **Screen**: Product Edit Screen (`/products/:id/edit`)
- **HTTP Method & Endpoint**: `PUT /api/v1/products/{id}`
- **Request Body (`UpdateProductRequest`)**: Name, CategoryId, SupplierId, DefaultPurchasePrice, SellingPrice.
- **Response DTO (`ProductDto`)**.

### 5.5 Soft Delete Product
- **Screen**: Products List Screen
- **HTTP Method & Endpoint**: `DELETE /api/v1/products/{id}`
- **Response**: `204 NoContent`.

### 5.6 Generate / Replace Sequential Code 128 Barcode (Decisions 02, 03, 10)
- **Screen**: Product Details & Replacement Modal
- **HTTP Method & Endpoint**: `POST /api/v1/products/{id}/barcode`
- **Request Body (`GenerateBarcodeRequest`)**:
  ```json
  { "confirmReplacement": true, "replacementReason": "تلف الملصقات" }
  ```
- **Response DTO (`BarcodeDto`)**: Sequential number (`100001`...).

### 5.7 Get Barcode Label Payload (Decision 01)
- **Screen**: Barcode Label Print Modal
- **HTTP Method & Endpoint**: `GET /api/v1/products/{id}/barcode/label`
- **Response DTO (`BarcodeLabelDto`)**: Strictly Product Name, Selling Price, Barcode Image, and Barcode Number.

### 5.8 Barcode Scanner Fast Lookup
- **Screen**: POS Register & Purchase Intake Scanner listener
- **HTTP Method & Endpoint**: `GET /api/v1/barcodes/lookup/{barcodeNumber}`
- **Response DTO (`BarcodeLookupDto`)**: ProductId, ProductName, Category, Supplier, SellingPrice, DefaultPurchasePrice.

---

## 6. Physical Inventory (`InventoryController`)

### 6.1 Multi-Criteria Stock Query
- **Screen**: Inventory List Screen (`/inventory`)
- **HTTP Method & Endpoint**: `GET /api/v1/inventory`
- **Query Parameters**: `barcode`, `productName`, `categoryId`, `supplierId`.
- **Response DTO (`IReadOnlyList<InventoryItemDto>`)**: Unreceived products excluded per Decision 11.

### 6.2 Single Product Stock by ID (Decision 11)
- **Screen**: Product Stock Details Screen (`/inventory/:productId`)
- **HTTP Method & Endpoint**: `GET /api/v1/inventory/by-product/{productId}`
- **Response DTO (`ProductStockDto`)**: AvailableQuantity. Returns `404 NotFound` if unreceived.

---

## 7. Purchases & Receiving (`PurchasesController`)

### 7.1 Purchases List
- **Screen**: Purchases List Screen (`/purchases`)
- **HTTP Method & Endpoint**: `GET /api/v1/purchases`
- **Query Parameters**: `supplierId`, `invoiceNumber`, `fromDate`, `toDate`, `status`.
- **Response DTO (`IReadOnlyList<PurchaseInvoiceSummaryDto>`)**.

### 7.2 Purchase Details by ID
- **Screen**: Purchase Details Screen (`/purchases/:id`)
- **HTTP Method & Endpoint**: `GET /api/v1/purchases/{id}`
- **Response DTO (`PurchaseInvoiceDto`)**.

### 7.3 Create Draft Purchase Invoice (Decision 05)
- **Screen**: Purchase Draft Screen (`/purchases/create`)
- **HTTP Method & Endpoint**: `POST /api/v1/purchases`
- **Request Body (`CreatePurchaseInvoiceCommand`)**: Enforces globally unique `invoiceNumber`.
- **Response DTO (`PurchaseInvoiceDto`)**: Status `Draft`.

### 7.4 Confirm Goods Receiving (Decision 11)
- **Screen**: Purchases List & Details
- **HTTP Method & Endpoint**: `POST /api/v1/purchases/{id}/confirm-receiving`
- **Response DTO (`PurchaseInvoiceDto`)**: Initializes/increments physical stock.

### 7.5 Update Received Purchase (Decisions 06 & 09)
- **Screen**: Purchase Edit Screen
- **HTTP Method & Endpoint**: `PUT /api/v1/purchases/{id}`
- **Auth Level**: `[Authorize(Roles = "Admin")]`

### 7.6 Cancel Received Purchase (Decisions 06 & 09)
- **Screen**: Purchase Cancellation Modal
- **HTTP Method & Endpoint**: `POST /api/v1/purchases/{id}/cancel`
- **Auth Level**: `[Authorize(Roles = "Admin")]`
- **Request Body (`CancelPurchaseRequest`)**: `{ "cancellationReason": "..." }`
- **Response DTO (`PurchaseInvoiceDto`)**: Reverses stock atomically. Rejects with 400 if stock would become negative.

### 7.7 Delete Draft Purchase (Decision 06)
- **Screen**: Purchases List
- **HTTP Method & Endpoint**: `DELETE /api/v1/purchases/{id}`
- **Behavior**: Deletes draft (204). Calling on received invoice returns 400 Bad Request.

---

## 8. Customers & Independent Balances (`CustomersController`)

### 8.1 Customers List & Lookup
- **Screen**: Customers Screen & POS Customer Dropdown
- **HTTP Methods & Endpoints**:
  - Full List: `GET /api/v1/customers?searchTerm=...`
  - Fast Lookup: `GET /api/v1/customers/lookup?query=...`

### 8.2 Customer Details & Balance Audit History
- **Screen**: Customer Profile Screen (`/customers/:id`)
- **HTTP Methods & Endpoints**:
  - Profile: `GET /api/v1/customers/{id}`
  - Audit Trail: `GET /api/v1/customers/{id}/balance-history`

### 8.3 Customer CRUD
- Create: `POST /api/v1/customers`
- Update: `PUT /api/v1/customers/{id}`
- Delete: `DELETE /api/v1/customers/{id}`

### 8.4 Manual Balance Adjustment (Decision 08)
- **Screen**: Customer Balance Adjustment Modal
- **HTTP Method & Endpoint**: `POST /api/v1/customers/{id}/balance-adjustment`
- **Request Body (`AdjustCustomerBalanceRequest`)**:
  ```json
  { "adjustmentAmount": -300.00, "reason": "استلام دفعة نقدية" }
  ```
- **Response DTO (`CustomerBalanceAdjustmentDto`)**.

---

## 9. Categories & Suppliers (`CategoriesController`, `SuppliersController`)

### 9.1 Categories CRUD & Dynamic Lookup
- List: `GET /api/v1/categories?searchTerm=...`
- Lookup: `GET /api/v1/categories/lookup`
- Create: `POST /api/v1/categories`
- Update: `PUT /api/v1/categories/{id}`
- Delete: `DELETE /api/v1/categories/{id}`

### 9.2 Suppliers CRUD & Dynamic Lookup (`SuppliersService`)
- **List Suppliers**: `GET /api/v1/Suppliers?searchTerm=...`
- **Lookup Suppliers (Dropdowns)**: `GET /api/v1/Suppliers/lookup`
- **Get Supplier by ID**: `GET /api/v1/Suppliers/{id}`
- **Create Supplier**: `POST /api/v1/Suppliers`
  - **Request Body (`CreateSupplierRequest`)**:
    ```json
    {
      "name": "string",
      "contactPerson": "string",
      "phoneNumber": "string",
      "address": "string"
    }
    ```
- **Update Supplier**: `PUT /api/v1/Suppliers/{id}`
  - **Request Body (`UpdateSupplierRequest`)**:
    ```json
    {
      "name": "string",
      "contactPerson": "string",
      "phoneNumber": "string",
      "address": "string"
    }
    ```
- **Delete Supplier**: `DELETE /api/v1/Suppliers/{id}`
