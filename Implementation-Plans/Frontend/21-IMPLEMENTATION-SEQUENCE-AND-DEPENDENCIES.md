# Implementation Sequence & Dependency Roadmap
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/21-IMPLEMENTATION-SEQUENCE-AND-DEPENDENCIES.md`  
**Module:** Execution Planning  
**Author:** Senior Frontend Architect  
**Date:** November 5, 2026  
**Status:** Approved Implementation Roadmap  

---

## 1. Sequential Phase Dependency Graph

```mermaid
flowchart TD
    P00["Phase 00: Requirements & Architecture Discovery<br>(Completed in Documentation)"] --> P01["Phase 01: Core Foundations & API Client"]
    
    P01 --> P02["Phase 02: Design Tokens, Shell & Perfume Showcase"]
    
    P02 --> P03["Phase 03: Shared System PIN Authentication"]
    
    P03 --> P04["Phase 04: Master Data (Categories & Suppliers)"]
    
    P04 --> P05["Phase 05: Product Catalog & Sequential Code 128 Barcodes"]
    
    P05 --> P06["Phase 06: Purchases Intake & Goods Receiving (DEC-11)"]
    
    P06 --> P07["Phase 07: Physical Inventory Monitoring"]
    
    P05 --> P08["Phase 08: Cashier POS Register & Drafts Persistence (DEC-04)"]
    P07 --> P08
    
    P08 --> P09["Phase 09: Sales History Auditing & Cairo Intervals"]
    
    P08 --> P10["Phase 10: Sales Credit & Subsequent Invoice Payments"]
    
    P03 --> P11["Phase 11: Customers Registry & Independent Balances (DEC-08)"]
    P10 --> P11
    
    P03 --> P12["Phase 12: Settings & System PIN Management"]
    
    P08 --> P13["Phase 13: Dashboard Overview & Real-Time Feeds"]
    
    P13 --> P14["Phase 14: End-to-End Hardening & Peripherals Testing"]
    
    subgraph GapPhase ["Blocked on Backend Extension"]
        P_RET["Phase 15: Returns & Refunds<br>(Requires PosSystem.Domain Return Entity & Controller)"]
    end
```

---

## 2. Phase-by-Phase Execution Breakdown

### Phase 00 — Discovery, Architecture & Requirements Planning (COMPLETED)
- **Deliverables**: Comprehensive implementation plans inside `Implementation-Plans/Frontend/`, Requirements Traceability Matrix, Design Token specifications, and API mapping.
- **Verification**: Zero application source files modified. Documentation only.

### Phase 01 — Core Foundations & API Client
- **Prerequisites**: Phase 00.
- **Deliverables**:
  - Angular 19 Standalone SPA project scaffolding (`@angular/build`, TypeScript 5.7+).
  - Tailwind CSS v4 setup with CSS custom properties.
  - Angular `provideHttpClient(withInterceptors([authInterceptor, errorInterceptor]))` with Bearer JWT injection, RFC 7807 Problem Details parser, and environment configuration.
  - Angular Router setup with `app.routes.ts` and functional `authGuard`.

### Phase 02 — Design System, Application Shell & Perfume Showcase
- **Prerequisites**: Phase 01.
- **Deliverables**:
  - Approved luxury color tokens: Deep Plum (`#100B18`), Dark Purple (`#1C1426`), Muted Purple (`#30213D`), Golden Yellow (`#F2BE45`), Warm Gold (`#D99B32`).
  - Shared Standalone UI Primitives (`ButtonComponent`, `InputComponent`, `DataTableComponent`, `ModalComponent`, `DrawerComponent`, `BadgeComponent`).
  - `AppShellComponent`, `SidebarComponent`, `HeaderComponent`.
  - `PerfumeShowcaseComponent` integrating `media_1793882774252_cf4ecf8f.jpg` in lower sidebar with atmospheric gradient dissolve and botanical swaying animation.

### Phase 03 — Shared System PIN Authentication & Inactivity Lifecycle
- **Prerequisites**: Phase 02.
- **Deliverables**:
  - `SystemPinLoginComponent` supporting initial authentication, lock notice banners, on-screen touch keypad, physical keyboard listener, show/hide toggle, and Reactive Form 6–8 numeric PIN validation.
  - Rate limit cooldown UI (429 handling) and invalid PIN error messaging (401 ProblemDetails).
  - `InactivityLockService` centralized inactivity service monitoring mouse, keyboard, touch, and scroll with exact 10-minute (600,000 ms) threshold, `NgZone.runOutsideAngular`, and interaction resets.
  - Manual Lock button in `HeaderComponent` and global `Ctrl + L` hotkey handler.
  - `AuthService` and `LockService` executing complete token wipe, DOM view removal, and `/login` routing upon lock.
  - `SessionRestorationService` seamlessly restoring `previousRoute`, navigation context, and active Sales Drafts by ID via `GET /api/v1/pos/drafts/{id}` without creating duplicates.

### Phase 04 — Master Data (Categories & Suppliers)
- **Prerequisites**: Phase 03.
- **Deliverables**:
  - Categories List & Modal (`/categories`).
  - Dynamic dropdown lookup hooks (`useCategoriesLookup`, `useSuppliersLookup`).
  - Name uniqueness 409 conflict handling.

### Phase 05 — Product Catalog & Sequential Code 128 Barcodes
- **Prerequisites**: Phase 04.
- **Deliverables**:
  - Product Creation Modal enforcing Decision 11 (zero stock, zero barcode input).
  - Product List & Edit screens (`/products`).
  - Code 128 sequential barcode generator (`POST /api/v1/products/{id}/barcode`).
  - `BarcodeLabelPrintModalComponent` enforcing Decision 01 (Selling Price strictly displayed).
  - `BarcodeReplacementConfirmationModalComponent` enforcing Decision 10 (Permanent reservation / archive).

### Phase 06 — Purchases Intake & Goods Receiving (COMPLETED)
- **Status**: Completed and Verified (November 6, 2026)
- **Prerequisites**: Phase 05 (Satisfied).
- **Deliverables Implemented**:
  - `purchase.models.ts`: Full DTO and request interfaces for purchases (`PurchaseInvoiceDto`, `PurchaseInvoiceSummaryDto`, `CreatePurchaseInvoiceRequest`, `UpdatePurchaseInvoiceRequest`, `CancelPurchaseInvoiceRequest`).
  - `purchases.service.ts`: Angular 19 reactive service with Signals (`purchases`, `isLoading`, `error`) providing CRUD, filtered queries, goods receiving confirmation, Admin-only reversible cancellation, and draft deletion.
  - `PurchasesListComponent` (`/purchases`): Multi-criteria filter bar (invoice number search, supplier dropdown lookup, status dropdown, Cairo date ranges), high-density data table with status badges (`Draft` amber, `Received` green, `Cancelled` red), and contextual action buttons enforcing DEC-06 (prohibiting DELETE on received invoices) and DEC-09.
  - `PurchaseCreateEditDraftComponent` (`/purchases/create`, `/purchases/:id/edit`): Fast barcode scanning and instant search intake, line items management with actual purchase unit cost override frozen per REQ-PUR-03, globally unique invoice number validation (DEC-05) with 409 conflict feedback, dual save workflows (Save Draft vs. immediate Confirm Receiving initializing stock per DEC-11).
  - `PurchaseDetailsComponent` (`/purchases/:id`): Frozen snapshot view of received purchases, line items table, localized Cairo timestamps, cancellation audit trails, and status-based actions.
  - `PurchaseCancelModalComponent`: Modal overlay enforcing Decisions 06 & 09, displaying negative inventory warnings, mandatory 250-character cancellation reason, and acknowledgment checkbox.
  - Routing: Updated `app.routes.ts` with lazy-loaded components for `/purchases`, `/purchases/create`, `/purchases/:id`, and `/purchases/:id/edit`.
  - Automated Tests: 27 unit tests across service, list, create/edit, details, and cancellation modal components (157 of 157 project tests passing). Production build verified with zero errors.

### Phase 07 — Physical Inventory Monitoring (COMPLETED)
- **Status**: Completed and Verified (November 6, 2026)
- **Prerequisites**: Phase 06 (Satisfied).
- **Deliverables Implemented**:
  - `inventory.models.ts`: Complete TypeScript models for physical inventory (`InventoryItemDto`, `InventoryFilterParams`, `ProductStockDto`).
  - `inventory.service.ts`: Angular 19 reactive service with Signals (`inventory`, `isLoading`, `error`) querying physical stock with multi-criteria filters (`GET /api/v1/inventory`) and retrieving single-product stock records (`GET /api/v1/inventory/by-product/{productId}`).
  - `InventoryListComponent` (`/inventory`): Multi-criteria filter bar (barcode scanner wedge input, product name search, category and supplier dropdown lookups, filter reset), computed stock metrics (distinct products, total units, low stock count $\le 5$, out of stock count), and high-density data table with stock level badges (`متوفر` green, `منخفض` amber, `نافد` red). Excludes unreceived catalog products per Decision 11.
  - `ProductStockDetailsComponent` (`/inventory/:productId`): Single-product stock status view featuring bold 48px counter, localized Cairo timestamps (`Africa/Cairo`), operational quick intake action (`/purchases/create`), architectural lifecycle audit panel, and specialized educational 404 handler explaining Decision 11 unreceived state.
  - Routing: Wired `/inventory` and `/inventory/:productId` in `app.routes.ts` with standalone lazy-loading.
  - Automated Tests: 12 unit tests across `inventory.service.spec.ts`, `inventory-list.component.spec.ts`, and `product-stock-details.component.spec.ts` (169 of 169 project tests passing). Production build verified with zero errors.

### Phase 08 — Cashier POS Register & Sales Execution (COMPLETED)
- **Status**: Completed and Verified (November 6, 2026)
- **Prerequisites**: Phase 05, Phase 07 (Satisfied).
- **Deliverables Implemented**:
  - `pos.models.ts`: Full contracts and interfaces for cashier register operations (`SalesInvoiceDraftDto`, `SalesInvoiceDraftSummaryDto`, `SalesInvoiceDraftItemDto`, `SaveSalesDraftRequest`, `CompleteSaleRequest`, `CompleteSaleResultDto`, `SimpleSalesReceiptDto`, `ReceiptItemDto`, `BarcodeLookupDto`, `CustomerLookupDto`, `CartLineItem`, `PaymentInput`).
  - `pos.service.ts`: Angular 19 reactive service with Signals (`activeDrafts`, `activeDraftsCount`, `isLoading`, `isCompletingSale`) orchestrating server-persisted draft CRUD (`/api/v1/pos/drafts`), checkout completion (`/api/v1/pos/drafts/{id}/complete`), 9-field thermal receipt retrieval (`/api/v1/pos/invoices/{id}/receipt`), Code 128 barcode lookup (`/api/v1/barcodes/lookup/{barcodeNumber}`), and customer autocomplete lookups (`/api/v1/customers/lookup`).
  - `PosCashierRegisterComponent` (`/pos`): Split 65/35 screen workspace designed for high-speed touch and keyboard operations:
    - Rapid Code 128 scanner listener with instant product catalog fallback.
    - Duplicate line item aggregation (DEC-05 / REQ-POS-03) automatically updating quantities and totals.
    - Zero sales tax calculation (REQ-POS-04 / $\text{Total} = \sum \text{Qty} \times \text{SellingPrice}$).
    - Multi-tender split payment inputs (Cash and Electronic Wallet/InstaPay) with overpayment prevention alerts.
    - Server-side sales draft persistence (DEC-04) leaving inventory untouched until finalization.
    - Global hotkeys (`F5` focus scanner, `F6` save draft, `F7` open drafts drawer, `F10` complete sale).
    - Session restoration backup saving temporary cart snapshot on unmount.
  - `ActiveDraftsDrawerComponent`: Slide-over drawer displaying open cashier drafts with timestamps, unit counts, totals, customer labels, resume actions, and draft deletion.
  - `SimpleReceiptModalComponent`: 80mm thermal receipt dialog strictly adhering to DEC-07 (9 approved fields: Store Name, Invoice Number, Cairo Date/Time, Items Table, Grand Total, Paid Cash, Paid Wallet, Remaining Balance, Arabic Thank-You note).
  - Routing: Wired `/pos` route in `app.routes.ts` with standalone lazy-loading.
  - Automated Tests: 34 unit tests across POS service, receipt modal, active drafts drawer, and cashier register component (203 of 203 project tests passing). Production build verified with zero errors and zero warnings.

### Phase 09 — Sales History Auditing & Cairo Intervals (COMPLETED)
- **Status**: Completed and Verified (November 6, 2026)
- **Prerequisites**: Phase 08 (Satisfied).
- **Deliverables Implemented**:
  - `sales.models.ts`: Full contracts and interfaces for sales history review (`HistoricalSalesInvoiceDto`, `SalesInvoicesListResponse`, `SalesInvoiceItemDetailDto`, `SalesInvoiceDetailsDto`, `SalesFilterParams`, `SalesPeriodFilter`).
  - `sales.service.ts`: Angular 19 reactive service with Signals (`invoices`, `periodTotalAmount`, `totalCount`, `isLoading`, `error`) orchestrating interval filtered queries (`GET /api/v1/sales`), frozen details retrieval (`GET /api/v1/sales/{id}/details`), and 9-field thermal receipt reprint retrieval (`GET /api/v1/sales/{id}/print`).
  - `SalesHistoryListComponent` (`/sales`):
    - Chronological period tabs (Daily, Weekly, Monthly, Custom) evaluated strictly under Egypt local time (`Africa/Cairo`).
    - Dedicated date controls per period tab with custom range validation ($startDate \le endDate$).
    - Period aggregate summary bar displaying gross period revenue in bold 28px Golden Yellow (`#F2BE45`), completed invoice count, and average ticket size.
    - High-density sales invoice table with status badges (`مسددة بالكامل` green, `مسددة جزئياً` amber, `غير مسددة` red), row view link, and direct thermal receipt reprinting (`[🖨]`).
    - Complete pagination controls (page size selector, previous/next, current page count).
    - Educational empty, loading skeleton, and error retry states.
  - `SalesInvoiceDetailsComponent` (`/sales/:id`):
    - Frozen snapshot view of completed sales invoices guaranteeing DEC-09 historical price immutability.
    - Frozen line items table exposing snapshot unit prices immune to catalog alterations.
    - Zero-tax financial breakdown verification (REQ-POS-04).
    - Decoupled Customer Balance Notice explicitly highlighting DEC-08 compliance.
    - Quick action buttons for reprinting 9-field simple thermal receipt (DEC-07) and subsequent debt collection (`/sales/credit/:id/pay`).
    - Educational 404 handler for missing or deleted drafts.
  - Routing: Configured route tree in `app.routes.ts` with `/sales` and `/sales/:id` (with `/sales/credit` properly positioned to prevent parameter collision).
  - Automated Tests: 25 unit tests across `sales.service.spec.ts`, `sales-history-list.component.spec.ts`, and `sales-invoice-details.component.spec.ts` (228 of 228 project tests passing). Production build verified with zero errors and zero warnings.

### Phase 10 — Sales Credit & Subsequent Invoice Payments (COMPLETED)
- **Status**: Completed and Verified (November 6, 2026)
- **Prerequisites**: Phase 08, Phase 09 (Satisfied).
- **Deliverables Implemented**:
  - `sales-credit.models.ts`: Full contracts for subsequent payments (`AddPaymentRequest`, `PaymentResultDto`).
  - `sales-credit.service.ts`: Angular 19 reactive service with Signals (`outstandingInvoices`, `totalOutstandingAmount`, `outstandingCount`, `isLoading`, `isSubmittingPayment`, `error`) orchestrating outstanding credit queries, recording subsequent payments (`POST /api/v1/pos/invoices/{id}/payments`), and fetching updated 9-field thermal receipts (`GET /api/v1/pos/invoices/{id}/receipt`).
  - `OutstandingInvoicesListComponent` (`/sales/credit`):
    - Outstanding credit summary bar displaying total debt in bold 28px Warm Gold (`#F2BE45`) and count of unpaid invoices.
    - Multi-criteria filter bar (typeahead search by customer name/phone or invoice number, payment status filter `PartiallyPaid` / `Unpaid`).
    - High-density table highlighting remaining balances in `#FCD34D`.
    - Zero-credit celebration card when all invoices are fully paid.
    - Quick actions to collect payment (`/sales/credit/:id/pay`) and view details (`/sales/:id`).
  - `OutstandingPaymentCollectionComponent` (`/sales/credit/:id/pay`):
    - Dedicated payment entry interface with invoice financial breakdown (total, paid, remaining).
    - Quick shortcut button (`سداد كامل المبلغ المتبقي`) pre-filling the full outstanding balance.
    - Multi-tender payment method toggle (`Cash` and `ElectronicWallet`).
    - Client-side and backend overpayment rejection ($Amount \le RemainingAmount$).
    - Decoupled Customer Balance Warning Alert (DEC-08) confirming zero impact on `Customer.OutstandingBalance`.
    - Automatic updated 9-field thermal receipt generation and reprint modal upon collection (DEC-07).
  - Routing: Configured `/sales/credit` and `/sales/credit/:id/pay` routes in `app.routes.ts`.
  - Automated Tests: 17 unit tests across `sales-credit.service.spec.ts`, `outstanding-invoices-list.component.spec.ts`, and `outstanding-payment-collection.component.spec.ts` (245 of 245 project tests passing). Production build verified with zero errors and zero warnings.

### Phase 11 — Customers Registry & Independent Balances (COMPLETED)
- **Status**: Completed and Verified (November 6, 2026)
- **Prerequisites**: Phase 03, Phase 10 (Satisfied).
- **Deliverables Implemented**:
  - `customer.models.ts`: Full contracts and interfaces for client records and balance adjustments (`CustomerDto`, `CustomerLookupDto`, `CustomerBalanceAdjustmentDto`, `CreateCustomerRequest`, `UpdateCustomerRequest`, `AdjustCustomerBalanceRequest`).
  - `customers.service.ts`: Angular 19 reactive service with Signals (`customers`, `selectedCustomer`, `balanceHistory`, `isLoading`, `isSubmitting`, `error`) providing customer CRUD, fast POS lookups (`GET /api/v1/customers/lookup`), immutable balance adjustment history (`GET /api/v1/customers/{id}/balance-history`), and explicit manual balance adjustments (`POST /api/v1/customers/{id}/balance-adjustment`) strictly enforcing DEC-08.
  - `CustomerCreateEditModalComponent`: Modal dialog supporting client registration and contact updates with 409 duplicate phone number conflict feedback.
  - `CustomerBalanceAdjustmentModalComponent`: Dedicated modal strictly implementing DEC-08 with real-time balance projection (`BalanceAfter = BalanceBefore + AdjustmentAmount`), direction toggle (`-` repayment vs `+` additional debt), and mandatory operational reason ($\le 250$ chars) permanently recorded in the audit log under the user ID.
  - `CustomersListComponent` (`/customers`): Client directory with financial overview metrics (total customers count, total debit balance, total credit balance), real-time search by name/phone, color-coded balance badges (`مدين` amber, `دائن` green, `خالص` muted), and quick actions (view profile, edit, manual balance adjustment, soft delete).
  - `CustomerDetailsComponent` (`/customers/:id`): Comprehensive client account profile with prominent 36px Golden Yellow independent balance display, DEC-08 invariant alert banner, and complete immutable audit history table detailing previous manual adjustments.
  - Routing: Configured `/customers` and `/customers/:id` routes in `app.routes.ts`.
  - Automated Tests: 24 unit tests across `customers.service.spec.ts`, `customer-create-edit-modal.component.spec.ts`, `customer-balance-adjustment-modal.component.spec.ts`, `customers-list.component.spec.ts`, and `customer-details.component.spec.ts` (269 of 269 project tests passing). Production build verified with zero errors and zero warnings.

### Phase 12 — Settings & System PIN Management (COMPLETED)
- **Status**: Completed and Verified (November 6, 2026)
- **Prerequisites**: Phase 03 (Satisfied).
- **Deliverables Implemented**:
  - `settings.models.ts`: Full contracts and interfaces for system settings and security (`ChangePinRequest`, `UserProfileDto`, `SystemHealthDto`).
  - `settings.service.ts`: Angular 19 reactive service with Signals (`isLoading`, `isCheckingHealth`, `error`, `healthStatus`, `currentUser`) calling `PUT /api/v1/settings/pin`, `GET /api/v1/auth/me`, and `GET /api/health`.
  - `ChangeSystemPinComponent` (`/settings/pin`): Change shared System PIN interface strictly enforcing DEC-13, 6–8 numeric digits constraint (`^[0-9]{6,8}$`), current PIN verification, reactive cross-field confirmation match, and auto-logout/notification on successful PIN rotation.
  - `SettingsOverviewComponent` (`/settings`): Centralized system management console presenting:
    - Operator status card showing authenticated operator role, username, and token expiration.
    - Security Management card providing a direct pathway to System PIN rotation (`/settings/pin`).
    - Diagnostics & Health card executing live check against `GET /api/health` displaying runtime status, .NET 10 environment, and uptime metrics.
    - Architectural Scope Banner confirming DEC-13 (single shared PIN) and complete absence of unapproved tax, loyalty, or marketing configurations.
  - Routing: Configured `/settings` and `/settings/pin` routes in `app.routes.ts`.
  - Automated Tests: 7 unit tests across `settings.service.spec.ts` (3 tests) and `settings-overview.component.spec.ts` (3 tests) plus existing `change-system-pin.component.spec.ts` (276 of 276 project tests passing). Production build verified with zero errors and zero warnings.

### Phase 13 — Operational Dashboard & Cairo Overview (COMPLETED)
- **Status**: Completed and Verified (November 6, 2026)
- **Prerequisites**: Phase 08, Phase 09, Phase 10 (Satisfied).
- **Deliverables Implemented**:
  - `dashboard.models.ts`: Full contracts and interfaces for store operational analytics (`DailySalesSummaryDto`, `TodaySalesInvoiceSummaryDto`, `LowStockAlertItemDto`, `DashboardData`).
  - `dashboard.service.ts`: Angular 19 reactive service with Signals (`summary`, `todayInvoices`, `activeDrafts`, `activeDraftsCount`, `lowStockItems`, `isLoading`, `isRefreshing`, `error`, `lastRefreshed`) providing concurrent multi-endpoint aggregation (`GET /api/v1/dashboard/daily-summary`, `GET /api/v1/pos/invoices/today`, `GET /api/v1/pos/drafts`, and `GET /api/v1/inventory`).
  - `DashboardOverviewComponent` (`/dashboard`): Central store operational command center:
    - Daily Cairo financial summary grid (6 cards: Gross Sales `#F2BE45`, Cash Tenders `#22C55E`, Wallet Tenders `#3B82F6`, Remaining Credit `#F59E0B`, Invoices Count `#A855F7`, and Open Drafts `#FB923C`) bounded strictly by Cairo local calendar day (DEC-12).
    - Today's completed sales live feed table with real-time text filter (invoice #, customer name), payment status badges, details view (`/sales/:id`), direct 9-field thermal receipt reprint modal (`SimpleReceiptModalComponent` / DEC-07), and credit collection shortcut (`/sales/credit/:id/pay`).
    - Active terminal sales drafts card and slide-over drawer integration (DEC-04) excluding draft totals from daily gross sales revenue.
    - Low-stock inventory alert card highlighting products with $\le 5$ available units with 1-click intake shortcut (`/purchases/create`).
    - 30-second silent periodic background refresh maintaining live state without UI interruption.
    - Keyboard shortcut `F2` to immediately launch the Cashier POS Register (`/pos`).
  - Routing: Wired `/dashboard` route in `app.routes.ts` with standalone lazy-loading.
  - Automated Tests: 12 unit tests across `dashboard.service.spec.ts` (6 tests) and `dashboard-overview.component.spec.ts` (6 tests) (288 of 288 project tests passing). Production build verified with zero errors and zero warnings.

### Phase 14 — Integration Hardening, Peripherals & Playwright E2E (COMPLETED)
- **Status**: Completed and Verified (November 6, 2026)
- **Prerequisites**: All prior phases (Phases 00–13 Satisfied).
- **Deliverables Implemented**:
  - `barcode-scanner.service.ts`: Root hardware peripheral service running outside Angular's zone (`NgZone.runOutsideAngular`) to intercept HID barcode scanner wedges without change detection lag. Detects burst keystrokes ($<40\text{ ms}$ interval) terminated by `Enter`/`Tab`, discards slow human typing, and emits verified Code 128 barcodes via Signal `lastScannedBarcode` and `scannedBarcode$` Observable.
  - `thermal-printer.service.ts`: Hardware peripheral printer controller strictly enforcing:
    - DEC-07: 80mm continuous thermal paper receipt format isolating strictly the 9 approved fields (Store Name, Invoice #, Cairo Date/Time, Items Table, Total, Paid, Remaining, Thank-you note), completely stripping cashier/customer identities, payment methods, and tax lines.
    - DEC-01: 38x25mm adhesive roll label format with Code 128 barcode and strictly displayed Selling Price (prohibiting purchase price and supplier names).
    - Isolated iframe document printing preventing print dialog interference with active POS cart state.
  - Playwright E2E Test Suite (`Frontend/playwright.config.ts`, `Frontend/e2e/`):
    - `auth.e2e.spec.ts`: System PIN authentication (DEC-13), numeric 6–8 digits constraint, keypad input, and dashboard redirection.
    - `pos-checkout.e2e.spec.ts`: Full POS register sales lifecycle, barcode scanner intake, duplicate line item aggregation (DEC-05), zero sales tax calculation (REQ-POS-04), multi-tender split payments (Cash & Wallet), and checkout completion.
    - `purchases-receiving.e2e.spec.ts`: Purchases intake, receiving confirmation initializing physical inventory (DEC-11), and received invoice cancellation modal preventing negative stock (DEC-06, DEC-09).
    - `customers-balance.e2e.spec.ts`: Customer directory, decoupled balance verification (DEC-08), and manual balance adjustment audit history.
    - `peripherals.e2e.spec.ts`: Laser scanner HID rapid keystroke emulation (<25ms intervals), 80mm thermal receipt `@media print` dimensions, and accessibility reduced-motion verification.
  - Unit Tests: 9 additional unit tests across `barcode-scanner.service.spec.ts` (5 tests) and `thermal-printer.service.spec.ts` (4 tests) bringing the project total to **297 of 297 unit tests passing**. Production build verified with zero errors and zero warnings.

### Phase 15 — Returns & Refunds (COMPLETED / FORMALLY BLOCKED ON BACKEND GAP-01)
- **Status**: Completed Specification & Holding Screen Implementation (Formally Blocked on Backend GAP-01)
- **Prerequisites**: Backend `ReturnsController` and `Return` domain aggregate (PosSystem.Domain).
- **Specification Reference**: `Implementation-Plans/Frontend/13-RETURNS/RETURNS-MASTER-PLAN.md` and `13-RETURNS/SCREENS/RETURNS-DEPENDENCY-AND-SPECIFICATION-SCREEN.md`.
- **Deliverables Implemented**:
  - `returns.models.ts`: Full contracts for return items, return request payload (`ProcessSaleReturnRequest`), and result DTO (`SaleReturnResultDto`).
  - `returns.service.ts`: Angular 19 service documenting GAP-01, querying original sales invoices through `SalesService.getSalesInvoiceDetails`, and rejecting execution attempts with 501 Not Implemented notice.
  - `ReturnsWorkflowComponent` (`/returns`): Interactive 3-step returns holding & specification console:
    - Prominent architectural banner (`#1E1B4B` with `#F2BE45` border) transparently explaining backend dependency GAP-01.
    - Step 1: Real-time completed sales invoice inspection via invoice ID.
    - Step 2: Line items selection table with sold quantities, price snapshots, quantity return spinners ($1 \le Qty \le SoldQty$), and computed refund subtotal.
    - Step 3: Refund method selector (Cash / Wallet), mandatory reason input ($\le 250$ chars), and educational GAP-01 lock on final submission.
  - Routing: Wired `/returns` route in `app.routes.ts` with standalone lazy-loading.
  - Automated Tests: 8 unit tests across `returns.service.spec.ts` (4 tests) and `returns-workflow.component.spec.ts` (4 tests) bringing the project total to **305 of 305 unit tests passing**. Production build verified with zero errors and zero warnings.
