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

### Phase 06 — Purchases Intake & Goods Receiving
- **Prerequisites**: Phase 05.
- **Deliverables**:
  - Purchase Draft Screen (`/purchases/create`) enforcing globally unique invoice numbers (DEC-05).
  - Barcode scanner input populating line items with actual purchase prices frozen (REQ-PUR-03).
  - Confirm Goods Receiving workflow initializing or incrementing physical stock (DEC-11).
  - Reversible purchase cancellation modal preventing negative stock (DEC-06, DEC-09).
  - Enforcing prohibition of DELETE on received purchase invoices (DEC-06).

### Phase 07 — Physical Inventory Monitoring
- **Prerequisites**: Phase 06.
- **Deliverables**:
  - Inventory List Screen (`/inventory`) with multi-criteria query (Barcode, Name, Category, Supplier).
  - Exclusion of unreceived products per Decision 11.
  - Stock details view (`/inventory/:productId`) with 404 unreceived educational handling.

### Phase 08 — Cashier POS Register & Sales Execution
- **Prerequisites**: Phase 05, Phase 07.
- **Deliverables**:
  - Single-screen Cashier POS Register (`/pos`).
  - Barcode scanner listener with duplicate line aggregation (DEC-05).
  - Zero sales tax calculation ($\text{Total} = \sum \text{Qty} \times \text{SellingPrice}$).
  - Server-side sales draft persistence (DEC-04) and Active Drafts Drawer.
  - Multi-tender split payment modal (`Cash` and `ElectronicWallet`).
  - Sale completion deducting stock atomically and printing strictly 9-field thermal receipt (DEC-07).

### Phase 09 — Sales History Auditing & Cairo Intervals
- **Prerequisites**: Phase 08.
- **Deliverables**:
  - Sales History Screen (`/sales`) evaluating Daily, Weekly, Monthly, and Custom Cairo ranges.
  - Period gross sales aggregate bar.
  - Frozen invoice line item snapshot view (`/sales/:id`).
  - Simple thermal receipt reprinting.

### Phase 10 — Sales Credit & Subsequent Invoice Payments
- **Prerequisites**: Phase 08.
- **Deliverables**:
  - Outstanding Invoices List (`/sales/credit`) filtering invoices with `RemainingAmount > 0`.
  - Subsequent Payment Collection Modal (`/sales/credit/:id/pay`) calling `POST /api/v1/pos/invoices/{id}/payments`.
  - Verifying zero impact on `Customer.OutstandingBalance` (DEC-08).
  - Generating updated 9-field thermal receipt with new remaining amount.

### Phase 11 — Customers Registry & Independent Balances
- **Prerequisites**: Phase 03.
- **Deliverables**:
  - Customers List & Create/Edit Modal (`/customers`).
  - Customer Profile with immutable balance audit history table (`/customers/:id`).
  - Manual Balance Adjustment Modal enforcing mandatory audit reason (DEC-08).

### Phase 12 — Settings & System PIN Management
- **Prerequisites**: Phase 03.
- **Deliverables**:
  - `ChangeSystemPinComponent` (`/settings/pin`): Change shared System PIN via `PUT /api/v1/settings/pin`, requiring numeric-only 6–8 digits and Reactive Form confirmation matching.
  - `SettingsOverviewComponent` (`/settings`): System operator status card, security settings link, and system information card.
  - Complete removal of individual user credential management and cashier admin reset screens.

### Phase 13 — Operational Dashboard & Cairo Overview
- **Prerequisites**: Phase 08, Phase 09, Phase 10.
- **Deliverables**:
  - Dashboard Overview Screen (`/dashboard`).
  - Daily Cairo financial summary cards (Gross sales, Cash, Wallet, Credit, Counts).
  - Today's completed sales live feed with 30-second silent refresh.

### Phase 14 — Integration Hardening, Peripherals & Playwright E2E
- **Prerequisites**: All prior phases.
- **Deliverables**:
  - End-to-end automated testing with Playwright.
  - Real hardware verification: Code 128 laser scanner wedge, 80mm continuous thermal printer, 38x25mm adhesive label roll printer.
  - Cross-browser and responsive layout verification.
