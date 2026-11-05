# Target Frontend Architecture & Directory Structure
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/03-FRONTEND-ARCHITECTURE-AND-STRUCTURE.md`  
**Author:** Senior Frontend Architect  
**Date:** November 5, 2026  
**Status:** Approved Target Baseline  

---

## 1. Architectural Principles & High-Level Design

The frontend for Younes Perfumes & Cosmetics POS is architected as a high-performance, resilient, luxury-themed Single Page Application (SPA). Because retail cashier terminals demand instantaneous keyboard navigation, real-time barcode scanner listening, and zero lag during peak rush hours, the architecture prioritizes:

1. **Sub-millisecond Local Interaction**: Immediate optimistic feedback on barcode scans, line item quantity changes, and cart total recalculations.
2. **Server State Integrity**: Authoritative synchronization with the .NET 10 backend using query caching, background polling, and optimistic lock protection.
3. **Strict Separation of Concerns**: Clean presentation layer, decoupled business logic hooks, type-safe API client wrappers, and isolated state stores.
4. **Resilient Error Containment**: RFC 7807 problem details parsing, field-level validation feedback, and top-level error boundaries.
5. **Luxury Aesthetic with Ergonomic Density**: Balancing the dark purple and gold perfume boutique brand identity with high-efficiency cashier ergonomics.

---

## 2. Technology Stack Selection & Technical Justifications

| Tier | Technology Choice | Version Baseline | Technical Justification |
| :--- | :--- | :--- | :--- |
| **Framework & Runtime** | **Angular** with **TypeScript** | `Angular 19.x` / `TypeScript 5.7+` | Angular 19 Standalone Components (`standalone: true`) eliminate NgModule boilerplate. Angular Signals provide fine-grained, zone-less-ready reactivity ideal for sub-millisecond cashier feedback, while Angular Dependency Injection offers robust, testable singleton state architecture. |
| **Build & Dev Tooling** | **Angular CLI** with **Vite / esbuild** | `@angular/build 19.x` | Blazing-fast compilation, instantaneous HMR, optimized tree-shaking, and standardized workspace management. |
| **Client Routing** | **Angular Router** | `v19.x` | Strongly-typed route definitions, lazy-loaded feature components (`loadComponent`), nested layout routes (`<router-outlet>`), and functional authentication route guards (`canActivate: [authGuard]`). All authenticated sessions hold the single `Admin` role. |
| **Server State Sync & HTTP** | **Angular HttpClient** & **RxJS** | `Angular 19` / `RxJS 7.8+` | `HttpClient` configured via `provideHttpClient(withInterceptors([authInterceptor, errorInterceptor]))` provides automated Bearer JWT injection, 401 automatic redirection to `/login`, and RFC 7807 ProblemDetails parsing. RxJS handles async streams, debouncing, and event cancellation. |
| **Client Store (POS Terminal)** | **Angular Signals & Injectable Services** | Built-in | Fast, lightweight reactive store using `signal()`, `computed()`, and `effect()` within root-provided singleton services (`PosTerminalStoreService`, `AuthService`, `LockService`, `SessionRestorationService`, `InactivityLockService`). Zero external store boilerplate. |
| **Styling & Tokens** | **Tailwind CSS** with **CSS Variables & SCSS** | `v4.x` | Utility-first CSS compiling down to minimal CSS payload, direct binding to approved luxury design tokens (Deep Plum, Dark Purple, Gold), component encapsulation (`ViewEncapsulation.Emulated`), and full CSS variable theming. |
| **UI Primitives** | **Custom Standalone UI Primitives** | Native Angular | Custom, unstyled, fully accessible (WCAG AA compliant) standalone components for dialogs, tables, drawers, buttons, and on-screen numeric keypads. |
| **Form Management** | **Angular Reactive Forms** | `v19.x` | `FormGroup`, `FormControl`, and built-in/custom `Validators` mirroring backend FluentValidation rules. Clean decoupling of validation logic from UI rendering. |
| **Icons & Visuals** | **Lucide Angular** | Latest | Crisp, lightweight SVG icons styled consistently with gold accent tokens (`#F2BE45` / `#D99B32`). |

---

## 3. Recommended Frontend Codebase Directory Structure

The target implementation directory structure inside the frontend application root (`Frontend/` or `src/PosSystem.Web/`) is designed as a feature-oriented, modular Angular 19 standalone architecture:

```text
Frontend/
├── public/
│   ├── favicon.ico
│   ├── assets/
│   │   └── images/
│   │       ├── perfume-sidebar-noble.jpg      # Supplied perfume visual asset (Reference Image B)
│   │       └── store-logo-gold.svg            # Store identity vector
│   └── locales/
│       ├── ar-EG.json                         # Primary: Arabic (Egypt - Africa/Cairo)
│       └── en-US.json                         # Secondary / System
│
├── src/
│   ├── app/
│   │   ├── core/                              # Global singleton services, guards, interceptors
│   │   │   ├── auth/
│   │   │   │   ├── auth.service.ts            # Signal-based token & Admin role management
│   │   │   │   ├── auth.models.ts             # LoginRequest, LoginResponse, DecodedToken
│   │   │   │   └── auth.interceptor.ts        # Functional HTTP interceptor (Bearer JWT injection)
│   │   │   ├── guards/
│   │   │   │   └── auth.guard.ts              # Functional canActivateFn checking auth status
│   │   │   ├── interceptors/
│   │   │   │   └── error.interceptor.ts       # Functional HTTP interceptor (RFC 7807 transformer & 401 router)
│   │   │   ├── services/
│   │   │   │   ├── cairo-date.service.ts      # Africa/Cairo timezone calendar utilities
│   │   │   │   ├── currency.service.ts        # EGP currency formatting helper
│   │   │   │   ├── barcode-scanner.service.ts # Global hardware scanner HID listener (outside NgZone)
│   │   │   │   ├── thermal-printer.service.ts # 80mm ESC/POS or window.print 9-field formatter
│   │   │   │   └── toast.service.ts           # Toast notification signal bus
│   │   │   ├── inactivity/
│   │   │   │   └── inactivity-lock.service.ts # 600,000 ms idle watchdog (NgZone.runOutsideAngular + RxJS timer)
│   │   │   └── session/
│   │   │       ├── lock.service.ts            # Lock state, lock reason, and terminal lock trigger
│   │   │       └── session-restoration.service.ts # Snapshot capture & restoration after login
│   │   │
│   │   ├── shared/                            # Reusable UI primitives, directives, pipes, models
│   │   │   ├── components/
│   │   │   │   ├── button/                    # button.component.ts (.html, .scss) - Gold primary, purple secondary
│   │   │   │   ├── input/                     # input.component.ts - Text, numeric, and search inputs
│   │   │   │   ├── data-table/                # data-table.component.ts - High-density sort & paginate table
│   │   │   │   ├── modal/                     # modal.component.ts - Accessible modal dialog primitive
│   │   │   │   ├── drawer/                    # drawer.component.ts - Slide-over drawer for active drafts
│   │   │   │   ├── badge/                     # badge.component.ts - Status badges (Draft, Paid, Received, Cancelled)
│   │   │   │   ├── card/                      # card.component.ts - Luxury card with subtle purple glow
│   │   │   │   ├── touch-keypad/              # touch-keypad.component.ts - Touch numeric keypad for PIN & POS
│   │   │   │   ├── select/                    # select.component.ts - Type-safe dropdown selector
│   │   │   │   ├── toast/                     # toast-container.component.ts - Alert toasts
│   │   │   │   ├── loading-spinner/           # loading-spinner.component.ts - Gold radial spinner
│   │   │   │   └── empty-state/               # empty-state.component.ts - Empty list placeholder
│   │   │   ├── directives/
│   │   │   │   └── hotkey.directive.ts        # Keyboard shortcuts listener (Ctrl+L, F2, F4, Esc)
│   │   │   ├── pipes/
│   │   │   │   ├── cairo-date.pipe.ts         # Cairo localized date/time formatter
│   │   │   │   └── egp-currency.pipe.ts       # Format numeric values to EGP currency
│   │   │   └── models/
│   │   │       ├── api.models.ts              # PagedResult, LookupDto
│   │   │       └── problem-details.model.ts   # RFC 7807 ProblemDetails contract
│   │   │
│   │   ├── layout/                            # Application framing shells
│   │   │   ├── shell/
│   │   │   │   └── app-shell.component.ts     # Main authenticated layout (Sidebar + Topbar + RouterOutlet)
│   │   │   ├── sidebar/
│   │   │   │   ├── sidebar.component.ts       # Navigation sidebar with gold active indicators
│   │   │   │   └── perfume-showcase.component.ts # Lower sidebar image display with botanical swaying motion
│   │   │   └── topbar/
│   │   │       ├── header.component.ts        # Topbar with store name, Cairo time, operator status
│   │   │       └── lock-terminal-button.component.ts # Topbar lock button triggering LockService
│   │   │
│   │   ├── features/                          # Lazy-loaded domain feature modules
│   │   │   ├── auth/                          # Shared System PIN Login
│   │   │   │   ├── system-pin-login.component.ts # Full-page login, keypad, lockout banner, restoration
│   │   │   │   └── auth.routes.ts
│   │   │   ├── dashboard/                     # Operational Overview
│   │   │   │   ├── dashboard-overview.component.ts
│   │   │   │   └── dashboard.service.ts
│   │   │   ├── pos/                           # Cashier POS Register
│   │   │   │   ├── pos-cashier-register.component.ts
│   │   │   │   ├── pos-terminal-store.service.ts # Signal cart state, tender splitting, draft ID
│   │   │   │   ├── pos.service.ts             # Checkout, Draft save/reopen, Receipt HTTP calls
│   │   │   │   └── components/                # PosCartTable, TenderModal, ReceiptPreviewModal
│   │   │   ├── sales/                         # Historical Sales Records
│   │   │   │   ├── sales-history-list.component.ts
│   │   │   │   ├── sales-invoice-details.component.ts
│   │   │   │   └── sales.service.ts
│   │   │   ├── sales-credit/                  # Outstanding Invoices & Subsequent Payments
│   │   │   │   ├── outstanding-invoices-list.component.ts
│   │   │   │   ├── outstanding-payment-collection.component.ts
│   │   │   │   └── sales-credit.service.ts
│   │   │   ├── products/                      # Product Catalog & Code 128 Barcodes
│   │   │   │   ├── products-list.component.ts
│   │   │   │   ├── product-create.component.ts
│   │   │   │   ├── product-edit.component.ts
│   │   │   │   ├── product-details.component.ts
│   │   │   │   ├── barcode-label-print-modal.component.ts # Selling price strictly displayed
│   │   │   │   ├── barcode-replacement-confirmation-modal.component.ts # Permanent reservation
│   │   │   │   └── products.service.ts
│   │   │   ├── inventory/                     # Physical Stock Monitoring
│   │   │   │   ├── inventory-list.component.ts
│   │   │   │   ├── product-stock-details.component.ts
│   │   │   │   └── inventory.service.ts
│   │   │   ├── customers/                     # Customer Registry & Independent Balance
│   │   │   │   ├── customers-list.component.ts
│   │   │   │   ├── customer-create-edit.component.ts
│   │   │   │   ├── customer-details.component.ts
│   │   │   │   ├── customer-balance-adjustment-modal.component.ts
│   │   │   │   └── customers.service.ts
│   │   │   ├── suppliers/                     # Supplier Vendor Registry
│   │   │   │   ├── suppliers-list.component.ts
│   │   │   │   ├── supplier-create-edit-modal.component.ts
│   │   │   │   └── suppliers.service.ts
│   │   │   ├── categories/                    # Category Master Data
│   │   │   │   ├── categories-list.component.ts
│   │   │   │   ├── category-create-edit-modal.component.ts
│   │   │   │   └── categories.service.ts
│   │   │   ├── purchases/                     # Supplier Intake & Receiving
│   │   │   │   ├── purchases-list.component.ts
│   │   │   │   ├── purchase-create-edit-draft.component.ts
│   │   │   │   ├── purchase-details.component.ts
│   │   │   │   ├── purchase-cancel-modal.component.ts # Admin-only inventory reversal
│   │   │   │   └── purchases.service.ts
│   │   │   ├── returns/                       # Sales Returns (Blocked on Backend GAP-01)
│   │   │   │   ├── returns-workflow.component.ts
│   │   │   │   └── returns.service.ts
│   │   │   └── settings/                      # System Security & PIN Maintenance
│   │   │       ├── settings-overview.component.ts
│   │   │       ├── change-system-pin.component.ts # Reactive Form with PIN match validation
│   │   │       └── settings.service.ts
│   │   │
│   │   ├── app.config.ts                      # Application providers (HttpClient, Router, NgZone)
│   │   └── app.routes.ts                      # Route definitions with lazy loading & authGuard
│   │
│   ├── assets/
│   │   └── styles/
│   │       ├── styles.scss                    # Main styling & Tailwind imports
│   │       ├── tokens.scss                    # Plum, purple, gold CSS variables
│   │       └── animations.scss                # Botanical swaying animation keyframes
│   │
│   ├── index.html                             # Single page HTML entry
│   └── main.ts                                # bootstrapApplication(AppComponent, appConfig)
│
├── angular.json                               # Angular CLI configuration
├── package.json                               # Dependencies & scripts
└── tsconfig.json                              # TypeScript strict configuration
```

---

## 4. State Management Architecture

```mermaid
graph TD
    subgraph ServerState ["Server Data Services (Angular HttpClient & Signals)"]
        QRY_PRD["ProductsService: Catalog & Barcode Lookups"]
        QRY_INV["InventoryService: Real-time Stock Levels"]
        QRY_DSH["DashboardService: Cairo Daily Operational Feed"]
        QRY_PUR["PurchasesService: Intake & Receiving Status"]
        QRY_CST["CustomersService: Profiles & Balance Adjustments"]
        QRY_SUP["SuppliersService: Vendor Registry & Lookups"]
    end

    subgraph TerminalState ["POS Terminal State (PosTerminalStoreService - Signals)"]
        CART["Active Cart Line Items (Aggregated Signal)"]
        SCAN["BarcodeScannerService (Hardware Keystroke Buffer)"]
        DRAFT_LOCAL["Current Working Draft ID Signal"]
        TENDER["Multi-Tender Inputs (Cash / Wallet Signals)"]
    end

    subgraph AuthSessionState ["Auth & Session Services (Singleton Signals)"]
        AUTH["AuthService: JWT Token & Single Admin Role"]
        LOCK["LockService: Lock Status & Locked Route/State Context"]
        INACT["InactivityLockService: 600,000 ms Idle Watchdog"]
        RESTORE["SessionRestorationService: Restores Route & Draft Without Duplication"]
    end

    TerminalState -->|Trigger Checkout / Complete| BackendAPI["PosSystem.Api (.NET 10)"]
    ServerState -->|HttpClient GET / POST| BackendAPI
    AuthSessionState -->|Bearer JWT Interceptor| BackendAPI
```

---

## 5. Peripherals & Hardware Integration Architecture

### 5.1 Code 128 Hardware Barcode Scanners
Retail barcode scanners emulate a rapid sequence of keyboard keystrokes followed by an `Enter` character (ASCII 13).
- **Scanner Listener Service (`BarcodeScannerService`)**: Injected as a root singleton. Listens to window keydown events outside Angular's zone (`NgZone.runOutsideAngular`) to prevent change detection overhead on every keystroke.
- If keystrokes arrive with $<30\text{ ms}$ interval and terminate with `Enter`, the event is classified as a scanner read rather than human keyboard typing.
- The captured barcode string is emitted via an RxJS `Subject<string>` and bridged to Angular Signals inside active feature components:
  - In POS Register: Calls `ProductsService.lookupBarcode(barcode)` and increments line item quantity.
  - In Purchase Intake: Calls lookup and appends product line.
  - In Inventory: Populates the barcode search filter.

### 5.2 80mm Thermal Receipt Printing (Decision 07)
- **Direct CSS Print Media Query**: Dedicated `@media print` styling configured for standard 80mm thermal receipt paper roll width ($72\text{ mm}$ printable width).
- **Format Invariant**: Strictly renders the 9 approved fields without header banners, cashier names, customer balances, or marketing footers.
- **Silent Print Support**: `ThermalPrinterService` supports native `window.print()` or optional direct WebSocket thermal printing bridge for instant printing without opening browser print preview.

---

## 6. Time Zone Handling Invariant (Africa/Cairo)

All business reporting intervals (Daily, Weekly, Monthly, Custom) and today's operational feeds are evaluated under Egypt Standard Time (**`Africa/Cairo`**, UTC+2 / UTC+3 during DST).
- The frontend will utilize the store's configured local time zone (`Africa/Cairo`) for all date pickers, day boundary evaluations, and receipt timestamp displays.
- Dates sent to backend filter queries (`/api/v1/sales`) will format dates explicitly as ISO calendar strings (`YYYY-MM-DD`), allowing the backend `ITimeZoneService` to translate local calendar boundaries to UTC half-open intervals ($[\text{StartUtc}, \text{EndUtc})$).
