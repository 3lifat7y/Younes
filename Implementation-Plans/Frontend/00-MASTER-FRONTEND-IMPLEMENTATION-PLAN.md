# Master Frontend Implementation Plan
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/00-MASTER-FRONTEND-IMPLEMENTATION-PLAN.md`  
**Role:** Senior Frontend Architect, UI/UX Systems Analyst, Requirements Engineer  
**Date:** November 5, 2026  
**Status:** Approved Master Roadmap  
**Execution Mode:** STRICT PLANNING & DOCUMENTATION ONLY (Zero application code modified)

---

## 1. Executive Overview

This master document serves as the comprehensive architectural roadmap and execution guide for the frontend of the **Younes Perfumes & Cosmetics Point of Sale (POS) and Inventory Management System** (**نظام إدارة المبيعات والمخزون — يونس للعطور ومستحضرات التجميل**).

The frontend is designed to interface with the existing, verified **.NET 10 LTS (`net10.0`)** backend. It establishes a high-performance, single-screen cashier experience, robust offline-aware barcode scanning, multi-tender payment splitting, draft persistence, server-synchronized inventory tracking, and full administrative audit capabilities—all wrapped in a bespoke luxury cosmetic visual identity (Deep Plum, Dark Purple, and Gold accents).

---

## 2. Core Approved Business Invariants & Decisions Summary

The entire frontend design and architecture strictly conform to the **12 Approved Authoritative Business Decisions (DEC-01 through DEC-12)**:

1. **DEC-01 (Barcode Label Price)**: Barcode labels display strictly the product's **Selling Price**. Purchase Price and Supplier Name are strictly excluded.
2. **DEC-02 (Barcode Symbology)**: Standardized on **Code 128** exclusively for all generated barcodes.
3. **DEC-03 (Sequential Generation)**: Automatic sequential barcode numbers (`100001`, `100002`...). Uniqueness guaranteed.
4. **DEC-04 (Sales Draft Persistence & Subsequent Payments)**: Cashiers can save incomplete sales as `Draft`, reopen, and continue editing. Drafts do NOT deduct inventory, do NOT record payments, and are NOT in sales metrics. Subsequent payments against completed invoices reduce remaining amounts and transition to `Paid`.
5. **DEC-05 (Purchase Invoice Uniqueness)**: `PurchaseInvoices.InvoiceNumber` is globally unique across all suppliers.
6. **DEC-06 (Received Purchase Cancellation vs Deletion)**: Draft purchase invoices can be deleted (`DELETE /api/v1/purchases/{id}`). Received purchase invoices CANNOT be deleted (returns 400 Bad Request); received invoices must be cancelled by Admin users via `POST /api/v1/purchases/{id}/cancel`, which atomically reverses stock.
7. **DEC-07 (Simple Sales Receipt)**: Thermal receipt strictly outputs 9 fields: Store Name ("Younes Perfumes & Cosmetics"), Invoice Number, Date/Time, Products, Quantities, Unit Selling Prices, Total Amount, Paid Amount, and Remaining Amount. No cashier, customer, or tender breakdown.
8. **DEC-08 (Independent Customer Balance)**: Customer `OutstandingBalance` is managed independently through dedicated manual operations (`CustomerBalanceAdjustments`). Sales invoices and subsequent payments do NOT automatically modify customer balance.
9. **DEC-09 (Purchase Management Permissions)**: All authenticated POS sessions hold the single system **Admin** role and have full permissions to edit or cancel received purchase invoices with atomic inventory reversal. Unauthenticated requests are strictly rejected (401 Unauthorized).
10. **DEC-10 (No Barcode Reuse)**: Barcode numbers are permanently reserved in `BarcodeReservations`. Replaced barcodes are archived to `BarcodeHistories` and never reused across products.
11. **DEC-11 (Inventory Initialization via Receiving)**: Creating a product does NOT create an inventory record. Stock is initialized strictly upon the first confirmed purchase receiving operation with the received quantity.
12. **DEC-12 (Target Framework & Standards)**: Backend built under **.NET 10 LTS (`net10.0`)** with RFC 7807 problem details and stateless JWT bearer tokens.
13. **DEC-13 (Session Lifecycle, Inactivity Auto Lock & Restoration)**: 10-minute (600,000 ms) idle detection with user interaction resets, Topbar lock button & `Ctrl + L` manual lock, navigation to dedicated `/login` route with token purge, and non-destructive session/draft restoration.
14. **DEC-14 (Angular 19 Standalone Architecture Migration)**: Standardized on **Angular 19** with Standalone Components (`standalone: true`), Angular Router with functional guards (`canActivate: [authGuard]`), Angular Signals (`signal`, `computed`) for reactive state, RxJS for event and HTTP pipelines, `HttpClient` with functional interceptors, Reactive Forms (`FormGroup`, `FormControl`), and native control flow (`@if`, `@for`, `@switch`). Supersedes legacy React/Zustand planning.

---

## 3. Visual Identity & Asset Directives

The visual architecture is governed by two distinct references:

### 3.1 Color Direction (Reference Image A)
Extracted strictly as color tokens for the luxury dark cosmetic interface:
- **Deep Plum (`#100B18`)**: Main application canvas background.
- **Dark Purple (`#1C1426`)**: Global Sidebar and Header surfaces.
- **Muted Purple (`#30213D`)**: Cards, panels, inputs, and table headers.
- **Golden Yellow (`#F2BE45`)**: Primary action buttons ("Complete Sale", "Confirm Receiving") and active navigation pills.
- **Warm Gold (`#D99B32`)**: Secondary accents, badges, and icon highlights.
- **Off White (`#F4EFF8`)**: High-contrast primary readable text (WCAG AAA compliant).
- **Muted Text (`#B9AFC2`)**: Secondary descriptions and metadata.

### 3.2 Perfume Visual Asset (Reference Image B)
- **Asset**: `_A presence, an emotion, a moment__.jpg` (`media_1793882774252_cf4ecf8f.jpg`).
- **Placement**: Lower section of the global navigation Sidebar.
- **Visual Integration**: Seamless atmospheric dissolution using vertical gradient masks into the Dark Purple (`#1C1426`) sidebar surface.
- **Botanical Animation**: A gentle, natural swaying motion applied to the dried botanicals resting on the wood to the left of the perfume bottle. The perfume bottle remains 100% stationary and stable. Includes full `prefers-reduced-motion` accessibility support.

---

## 4. Master Module & Screen Directory

The planned frontend system comprises **12 core functional modules** and **26 dedicated screens and interactive modals**. Every module and screen has a dedicated, self-contained implementation plan:

### 4.1 Shared Layout & Navigation
- **Master Plan**: [Shared Layout & Navigation Master Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/APPLICATION-SHELL-PLAN.md)
  - [Application Shell Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/APPLICATION-SHELL-PLAN.md)
  - [Sidebar Navigation Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/SIDEBAR-PLAN.md)
  - [Header & Topbar Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/HEADER-AND-TOPBAR-PLAN.md)
  - [Navigation Hierarchy & Route Guards Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/NAVIGATION-PLAN.md)
  - [Perfume Showcase & Botanical Animation Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/PERFUME-SHOWCASE-AND-ANIMATION-PLAN.md)
  - [Shared UI Primitives & Components Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/SHARED-COMPONENTS-PLAN.md)

### 4.2 Authentication, Shared System PIN & Session Lifecycle
- **Master Plan**: [Authentication Master Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/06-AUTHENTICATION/AUTHENTICATION-MASTER-PLAN.md)
  - [System PIN Login & Session Restoration Screen Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/06-AUTHENTICATION/SCREENS/SYSTEM-PIN-LOGIN-SCREEN.md)
  - **Inactivity Auto Lock**: Centralized 10-minute (600,000 ms) idle detection with user interaction timer resets.
  - **Manual Lock Controls**: Instant terminal lock via dedicated Topbar button or `Ctrl + L`.
  - **Full-Page Route Protection**: Purges active JWT and completely removes underlying application views from the DOM upon lock.
  - **Session Restoration**: Seamlessly returns to the previous route and reloads active Sales Drafts without duplication.

### 4.3 Main Dashboard / Operational Home
- **Master Plan**: [Dashboard Master Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/07-DASHBOARD/DASHBOARD-MASTER-PLAN.md)
  - [Dashboard Overview Screen Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/07-DASHBOARD/SCREENS/DASHBOARD-OVERVIEW-SCREEN.md)

### 4.4 Sales & Cashier POS Workspace
- **Master Plan**: [Sales Master Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/08-SALES/SALES-MASTER-PLAN.md)
  - [Cashier POS Register Screen Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/08-SALES/SCREENS/POS-CASHIER-REGISTER-SCREEN.md)
  - [Sales History & Interval Filtering Screen Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/08-SALES/SCREENS/SALES-HISTORY-LIST-SCREEN.md)
  - [Completed Sales Invoice Details Screen Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/08-SALES/SCREENS/SALES-INVOICE-DETAILS-SCREEN.md)

### 4.5 Sales Credit / Outstanding Invoice Payments
- **Master Plan**: [Sales Credit Master Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/09-SALES-CREDIT/SALES-CREDIT-MASTER-PLAN.md)
  - [Outstanding Invoices List Screen Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/09-SALES-CREDIT/SCREENS/OUTSTANDING-INVOICES-LIST-SCREEN.md)
  - [Subsequent Payment Collection Screen Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/09-SALES-CREDIT/SCREENS/OUTSTANDING-PAYMENT-COLLECTION-SCREEN.md)

### 4.6 Products Catalog & Code 128 Barcodes
- **Master Plan**: [Products Master Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/10-PRODUCTS/PRODUCTS-MASTER-PLAN.md)
  - [Products List Screen Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/10-PRODUCTS/SCREENS/PRODUCTS-LIST-SCREEN.md)
  - [Product Creation Screen Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/10-PRODUCTS/SCREENS/PRODUCT-CREATE-SCREEN.md)
  - [Product Edit Screen Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/10-PRODUCTS/SCREENS/PRODUCT-EDIT-SCREEN.md)
  - [Product Details & Barcode View Screen Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/10-PRODUCTS/SCREENS/PRODUCT-DETAILS-SCREEN.md)
  - [Barcode Thermal Label Print Modal Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/10-PRODUCTS/SCREENS/BARCODE-LABEL-PRINT-MODAL.md)
  - [Barcode Replacement Confirmation Modal Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/10-PRODUCTS/SCREENS/BARCODE-REPLACEMENT-CONFIRMATION-MODAL.md)

### 4.7 Physical Inventory Monitoring
- **Master Plan**: [Inventory Master Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/11-INVENTORY/INVENTORY-MASTER-PLAN.md)
  - [Inventory Multi-Criteria List Screen Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/11-INVENTORY/SCREENS/INVENTORY-LIST-SCREEN.md)
  - [Product Stock Details Screen Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/11-INVENTORY/SCREENS/PRODUCT-STOCK-DETAILS-SCREEN.md)

### 4.8 Customers Registry & Balance Management
- **Master Plan**: [Customers Master Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/12-CUSTOMERS/CUSTOMERS-MASTER-PLAN.md)
  - [Customers List Screen Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/12-CUSTOMERS/SCREENS/CUSTOMERS-LIST-SCREEN.md)
  - [Customer Create / Edit Screen Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/12-CUSTOMERS/SCREENS/CUSTOMER-CREATE-EDIT-SCREEN.md)
  - [Customer Profile & Balance Audit Screen Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/12-CUSTOMERS/SCREENS/CUSTOMER-DETAILS-SCREEN.md)
  - [Customer Manual Balance Adjustment Modal Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/12-CUSTOMERS/SCREENS/CUSTOMER-BALANCE-ADJUSTMENT-MODAL.md)

### 4.9 Returns & Refunds (Backend Gap)
- **Master Plan**: [Returns Master Plan & Dependency Specification](file:///d:/Projects/Unes/Implementation-Plans/Frontend/13-RETURNS/RETURNS-MASTER-PLAN.md)
  - [Returns Workflow Specification Screen Plan (Blocked)](file:///d:/Projects/Unes/Implementation-Plans/Frontend/13-RETURNS/SCREENS/RETURNS-DEPENDENCY-AND-SPECIFICATION-SCREEN.md)

### 4.10 Categories Master Data
- **Master Plan**: [Categories Master Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/14-CATEGORIES/CATEGORIES-MASTER-PLAN.md)
  - [Categories List Screen Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/14-CATEGORIES/SCREENS/CATEGORIES-LIST-SCREEN.md)
  - [Category Create / Edit Modal Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/14-CATEGORIES/SCREENS/CATEGORY-CREATE-EDIT-MODAL.md)

### 4.11 Purchases & Goods Intake
- **Master Plan**: [Purchases Master Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/15-PURCHASES/PURCHASES-MASTER-PLAN.md)
  - [Purchases List Screen Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/15-PURCHASES/SCREENS/PURCHASES-LIST-SCREEN.md)
  - [Create / Edit Purchase Draft Screen Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/15-PURCHASES/SCREENS/PURCHASE-CREATE-EDIT-DRAFT-SCREEN.md)
  - [Purchase Invoice Details Screen Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/15-PURCHASES/SCREENS/PURCHASE-DETAILS-SCREEN.md)
  - [Admin-Only Purchase Cancellation Modal Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/15-PURCHASES/SCREENS/PURCHASE-CANCEL-MODAL.md)

### 4.12 Settings & System Security
- **Master Plan**: [Settings Master Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/16-SETTINGS/SETTINGS-MASTER-PLAN.md)
  - [Settings Overview Screen Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/16-SETTINGS/SCREENS/SETTINGS-OVERVIEW-SCREEN.md)
  - [Change System PIN Screen Plan](file:///d:/Projects/Unes/Implementation-Plans/Frontend/16-SETTINGS/SCREENS/CHANGE-SYSTEM-PIN-SCREEN.md)

---

## 5. Architectural & Cross-Cutting Foundation Plans

- [01-PROJECT-DISCOVERY-AND-CURRENT-STATE.md](file:///d:/Projects/Unes/Implementation-Plans/Frontend/01-PROJECT-DISCOVERY-AND-CURRENT-STATE.md): Comprehensive repository audit, backend capabilities, and gap analysis.
- [02-REQUIREMENTS-TRACEABILITY-MATRIX.md](file:///d:/Projects/Unes/Implementation-Plans/Frontend/02-REQUIREMENTS-TRACEABILITY-MATRIX.md): 52-point matrix tracking every approved decision, requirement, and status.
- [03-FRONTEND-ARCHITECTURE-AND-STRUCTURE.md](file:///d:/Projects/Unes/Implementation-Plans/Frontend/03-FRONTEND-ARCHITECTURE-AND-STRUCTURE.md): Technical framework, directory tree, state stores, and peripherals.
- [04-DESIGN-REQUIREMENTS-AND-DESIGN-SYSTEM.md](file:///d:/Projects/Unes/Implementation-Plans/Frontend/04-DESIGN-REQUIREMENTS-AND-DESIGN-SYSTEM.md): Luxury color tokens, botanical motion feasibility, and typography.
- [17-API-INTEGRATION/FRONTEND-BACKEND-API-MAPPING.md](file:///d:/Projects/Unes/Implementation-Plans/Frontend/17-API-INTEGRATION/FRONTEND-BACKEND-API-MAPPING.md): Endpoint-by-endpoint HTTP request/response contract mapping.
- [17-API-INTEGRATION/API-DEPENDENCIES-AND-GAPS.md](file:///d:/Projects/Unes/Implementation-Plans/Frontend/17-API-INTEGRATION/API-DEPENDENCIES-AND-GAPS.md): Formal audit of missing backend APIs (Returns) and technical mitigations.
- [18-STATE-MANAGEMENT-AND-DATA-FLOW.md](file:///d:/Projects/Unes/Implementation-Plans/Frontend/18-STATE-MANAGEMENT-AND-DATA-FLOW.md): Reactive terminal cache, query invalidation, and data flow diagrams.
- [19-VALIDATION-AND-ERROR-HANDLING.md](file:///d:/Projects/Unes/Implementation-Plans/Frontend/19-VALIDATION-AND-ERROR-HANDLING.md): RFC 7807 problem details parsing, PIN regex rules, and toast feedback.
- [20-TESTING-AND-ACCEPTANCE-STRATEGY.md](file:///d:/Projects/Unes/Implementation-Plans/Frontend/20-TESTING-AND-ACCEPTANCE-STRATEGY.md): Unit, service & component testing (Angular TestBed, ComponentFixture, Jasmine/Vitest-Angular), and E2E (Playwright).
- [21-IMPLEMENTATION-SEQUENCE-AND-DEPENDENCIES.md](file:///d:/Projects/Unes/Implementation-Plans/Frontend/21-IMPLEMENTATION-SEQUENCE-AND-DEPENDENCIES.md): 13-stage ordered execution sequence with prerequisites.
- [22-OPEN-QUESTIONS-AND-DECISIONS.md](file:///d:/Projects/Unes/Implementation-Plans/Frontend/22-OPEN-QUESTIONS-AND-DECISIONS.md): Unresolved questions, pending design deliverables, and backend change requests.

---

## 6. Implementation Sequence Roadmap

```mermaid
flowchart TD
    P00["Phase 00: Architecture & Discovery<br>(Completed in Documentation)"] --> P01["Phase 01: Foundations & Tooling<br>(Angular 19 Standalone, TS, HttpClient, Signal Auth)"]
    P01 --> P02["Phase 02: Design Tokens & Layout Shell<br>(Plum/Purple/Gold, Sidebar, Topbar, Perfume Visual)"]
    P02 --> P03["Phase 03: Authentication & System PIN<br>(Unified PIN Keypad, Rate Limiting, Token Invalidation)"]
    P03 --> P04["Phase 04: Dashboard & Cairo Overview<br>(Daily Summary, Todays Invoices Feed)"]
    P04 --> P05["Phase 05: Master Data (Categories & Suppliers)<br>(CRUD, Dynamic Dropdown Lookups)"]
    P05 --> P06["Phase 06: Products & Code 128 Barcodes<br>(Product CRUD, Sequential Generator, Label Print)"]
    P06 --> P07["Phase 07: Purchases & Receiving Intake<br>(Draft Purchases, Unique Inv #, Reversible Cancel)"]
    P07 --> P08["Phase 08: Inventory Monitoring<br>(Multi-criteria Query, First-receiving Initialization)"]
    P08 --> P09["Phase 09: Sales & Cashier Register<br>(POS Workspace, Scanner listener, Drafts, Multi-tender, 9-field Receipt)"]
    P09 --> P10["Phase 10: Sales Credit & Subsequent Payments<br>(Outstanding Invoices, Add Payment, Decoupled Balance)"]
    P10 --> P11["Phase 11: Customers & Independent Balances<br>(Customer CRUD, Manual Balance Adjustments)"]
    P11 --> P12["Phase 12: Settings & System Security<br>(Change Shared System PIN, System Diagnostics)"]
    P12 --> P13["Phase 13: End-to-End Hardening & Peripherals<br>(Scanner stress test, Thermal 80mm printer test, E2E)"]

    subgraph BlockedModule ["Blocked on Backend Extension"]
        RET["Returns & Refunds Module<br>(Requires PosSystem.Domain Return entity & controller)"]
    end
```

---

## 7. Quality & Acceptance Invariants

Prior to certifying frontend implementation completion, the following non-negotiable verification gates must pass:
1. **Zero Negative Inventory**: POS and purchase cancel operations must respect stock deductions without client-side race conditions.
2. **Zero Sales Tax Enforcement**: Calculations must display and verify $\text{TotalAmount} = \sum(\text{Qty} \times \text{SellingPrice})$.
3. **Decoupled Customer Balance**: Adding invoice payments must verify `Customer.OutstandingBalance` remains unchanged.
4. **9-Field Receipt Conformance**: Generated thermal print outputs must contain strictly the 9 approved items without cashier or customer fields.
5. **Perfume Bottle Stability**: The botanical swaying animation must verify zero tilt, shake, or distortion of the perfume bottle or its reflection.
6. **Accessible Contrast (WCAG AA)**: All text tokens against Dark Purple and Deep Plum surfaces must pass color contrast checks.
