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
| **Framework & Runtime** | **React** with **TypeScript** | `React 19.x` / `TypeScript 5.7+` | React 19 provides enhanced action transitions, lightweight DOM updates, and an unmatched ecosystem for retail POS peripherals (hardware barcode listeners, raw thermal printing, touch keypads). |
| **Build & Dev Tooling** | **Vite** | `Vite 6.x` | Near-instant hot module replacement (HMR), optimized Rollup production bundling, and fast asset handling. |
| **Client Routing** | **React Router** | `v7.x` | Strongly-typed route definitions, nested layouts (Application Shell, Cashier fullscreen, Auth screens), and declarative role-based route guards. |
| **Server State Sync** | **TanStack Query (React Query)** | `v5.x` | Automatic background refetching, cache invalidation on mutations (e.g. invalidating inventory upon purchase receiving or checkout completion), and declarative loading/error states. |
| **Client Store (POS Terminal)** | **Zustand** | `v5.x` | Extremely lightweight (<2KB), unopinionated, fast reactive store for terminal register state, barcode buffer, active draft caching, and scanner event bus. |
| **Styling & Tokens** | **Tailwind CSS** with **CSS Variables** | `v4.x` | Utility-first CSS compiling down to minimal CSS payload, direct binding to approved luxury design tokens (Deep Plum, Dark Purple, Gold), and full CSS variable theming. |
| **Headless UI Primitives** | **Radix UI** / **shadcn/ui** | Latest | Unstyled, fully accessible (WCAG AA compliant) components for dialogs, popovers, dropdowns, tooltips, and slide-out drawers. |
| **Form Management** | **React Hook Form** + **Zod** | `v7.x` / `v3.x` | Zero unnecessary re-renders, strongly-typed schema validation mirroring backend FluentValidation rules. |
| **HTTP Client** | **Axios** | `v1.7+` | Interceptors for Bearer token injection, automatic 401 handling, request cancellation, and standardized RFC 7807 error transformations. |
| **Icons & Visuals** | **Lucide React** | Latest | Crisp, lightweight SVG icons styled consistently with gold accent tokens. |

---

## 3. Recommended Frontend Codebase Directory Structure

The target implementation directory structure inside the frontend application root (`Frontend/` or `src/PosSystem.Web/`) is designed as follows:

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
│   │   ├── App.tsx                            # Root application entry
│   │   ├── Router.tsx                         # Client-side route configuration & guards
│   │   └── Providers.tsx                      # QueryClientProvider, AuthProvider, ToastProvider
│   │
│   ├── assets/
│   │   └── styles/
│   │       ├── index.css                      # Tailwind v4 import & CSS custom properties
│   │       ├── tokens.css                     # Approved color, typography, spacing tokens
│   │       └── animations.css                 # Botanical swaying keyframes & reduced-motion rules
│   │
│   ├── components/                            # Shared, domain-agnostic UI primitives
│   │   ├── ui/
│   │   │   ├── Button.tsx                     # Gold primary, purple secondary, outline, ghost
│   │   │   ├── Input.tsx                      # Text, numeric, and search inputs
│   │   │   ├── Table.tsx                      # High-density data table with sort & paginate
│   │   │   ├── Modal.tsx                      # Accessible modal dialog (Radix primitive)
│   │   │   ├── Drawer.tsx                     # Slide-over panel (for active drafts & quick cart)
│   │   │   ├── Badge.tsx                      # Status badges (Draft, Completed, Received, Cancelled, Unpaid)
│   │   │   ├── Card.tsx                       # Luxury card with subtle purple border & glow
│   │   │   ├── Keypad.tsx                     # On-screen touch numeric keypad (for PIN & POS entry)
│   │   │   ├── Select.tsx                     # Type-safe dynamic dropdown
│   │   │   └── Toast.tsx                      # Non-intrusive alert notification
│   │   └── feedback/
│   │       ├── ErrorBoundary.tsx              # Component crash catcher
│   │       ├── LoadingSpinner.tsx             # Gold radial spinner
│   │       └── EmptyState.tsx                 # Empty list placeholder with action button
│   │
│   ├── layouts/                               # Application framing & navigational shells
│   │   ├── AppLayout.tsx                      # Main authenticated layout (Sidebar + Header + Viewport)
│   │   ├── AuthLayout.tsx                     # Clean, focused layout for Cashier PIN & Admin Login
│   │   ├── PosFullscreenLayout.tsx            # Maximum screen real-estate layout for cashiers
│   │   └── components/
│   │       ├── Sidebar.tsx                    # Collapsible sidebar with navigation items
│   │       ├── Header.tsx                     # Topbar with store name, Cairo time, user badge
│   │       └── PerfumeShowcase.tsx            # Lower sidebar image display with subtle botanical motion
│   │
│   ├── features/                              # Domain feature modules
│   │   ├── auth/                              # Authentication & Cashier PIN
│   │   │   ├── api/                           # login, cashierPinLogin, getCurrentUser
│   │   │   ├── components/                    # PinPad, PinDisplay, AdminLoginForm
│   │   │   ├── hooks/                         # useAuth, useCashierPin, useSessionTimeout
│   │   │   └── types/                         # Auth DTO contracts
│   │   │
│   │   ├── dashboard/                         # Cairo-bounded operational dashboard
│   │   │   ├── api/                           # getDailySummary, getTodaysInvoices
│   │   │   ├── components/                    # DailySummaryCards, TodaysFeedTable
│   │   │   └── types/                         # Dashboard DTO contracts
│   │   │
│   │   ├── pos/                               # Core Sales & Cashier Register
│   │   │   ├── api/                           # saveDraft, completeSale, addPayment, getReceipt
│   │   │   ├── components/                    # ProductScannerInput, PosCartTable, TenderModal, ReceiptPreview
│   │   │   ├── hooks/                         # usePosCart, useBarcodeScanner, useDraftPersistence
│   │   │   ├── store/                         # posTerminalStore.ts (Zustand)
│   │   │   └── types/                         # POS & Receipt DTO contracts
│   │   │
│   │   ├── sales/                             # Historical completed sales review
│   │   │   ├── api/                           # getSalesInvoices, getSalesInvoiceDetails, reprintReceipt
│   │   │   ├── components/                    # SalesFilterBar, SalesTable, InvoiceDetailsModal
│   │   │   └── types/                         # Sales DTO contracts
│   │   │
│   │   ├── sales-credit/                      # Outstanding invoices & subsequent payments
│   │   │   ├── api/                           # getOutstandingInvoices, addInvoicePayment
│   │   │   ├── components/                    # CreditInvoicesTable, SubsequentPaymentModal
│   │   │   └── types/                         # Sales Credit DTO contracts
│   │   │
│   │   ├── products/                          # Product catalog & Code 128 barcodes
│   │   │   ├── api/                           # getProducts, createProduct, generateBarcode, getBarcodeLabel
│   │   │   ├── components/                    # ProductsTable, ProductFormModal, BarcodeLabelModal, BarcodeReplaceModal
│   │   │   └── types/                         # Product DTO contracts
│   │   │
│   │   ├── inventory/                         # Physical stock monitoring
│   │   │   ├── api/                           # getInventoryList, getStockByProductId
│   │   │   ├── components/                    # InventoryTable, StockStatusBadge
│   │   │   └── types/                         # Inventory DTO contracts
│   │   │
│   │   ├── customers/                         # Customer registry & independent balances
│   │   │   ├── api/                           # getCustomers, adjustCustomerBalance, getBalanceHistory
│   │   │   ├── components/                    # CustomersTable, BalanceAdjustmentModal, BalanceHistoryTable
│   │   │   └── types/                         # Customer DTO contracts
│   │   │
│   │   ├── returns/                           # Customer sales returns (Backend Gap / Blocked)
│   │   │   ├── api/                           # returnsApi.ts (Marked as Pending Backend Implementation)
│   │   │   ├── components/                    # ReturnInvoiceLookup, ReturnItemSelector, ReturnRefundModal
│   │   │   └── types/                         # Target Return DTO contracts
│   │   │
│   │   ├── categories/                        # Product categories
│   │   │   ├── api/                           # getCategories, createCategory, updateCategory, deleteCategory
│   │   │   ├── components/                    # CategoriesTable, CategoryModal
│   │   │   └── types/                         # Category DTO contracts
│   │   │
│   │   ├── purchases/                         # Supplier purchase intake & receiving
│   │   │   ├── api/                           # getPurchases, createPurchase, confirmReceiving, cancelPurchase
│   │   │   ├── components/                    # PurchasesTable, PurchaseDraftForm, CancelPurchaseModal
│   │   │   └── types/                         # Purchase DTO contracts
│   │   │
│   │   ├── suppliers/                         # Supplier vendor registry
│   │   │   ├── api/                           # getSuppliers, createSupplier, updateSupplier, deleteSupplier
│   │   │   ├── components/                    # SuppliersTable, SupplierModal
│   │   │   └── types/                         # Supplier DTO contracts
│   │   │
│   │   └── settings/                          # Credentials & Cashier PIN maintenance
│   │       ├── api/                           # changeUsername, changePassword, changeCashierPin, resetCashierPin
│   │       ├── components/                    # ChangeCredentialsForm, CashierPinSettingsForm
│   │       └── types/                         # Settings DTO contracts
│   │
│   ├── lib/                                   # Cross-cutting utilities & infrastructure
│   │   ├── apiClient.ts                       # Axios instance with auth interceptors & RFC 7807 transformer
│   │   ├── cairoDate.ts                       # Date utilities converting to/from Africa/Cairo time
│   │   ├── currency.ts                        # EGP formatting helper (e.g., "1,250.00 EGP" or "1,250.00 ج.م")
│   │   ├── barcodeScanner.ts                  # Raw keyboard buffer interceptor for 1D laser scanners
│   │   └── thermalPrinter.ts                  # ESC/POS or standard 80mm window.print formatter
│   │
│   └── types/                                 # Global shared types
│       ├── api.ts                             # ProblemDetails, PagedResult, LookupDto
│       └── auth.ts                            # UserRole, AuthSession, DecodedToken
│
├── .env.example                               # VITE_API_BASE_URL=https://localhost:7081
├── package.json                               # Dependencies & scripts
├── tsconfig.json                              # TypeScript strict configuration
└── vite.config.ts                             # Vite configuration with proxy and path aliases
```

---

## 4. State Management Architecture

```mermaid
graph TD
    subgraph ServerState ["Server State Cache (TanStack Query)"]
        QRY_PRD["Product Catalog & Dynamic Lookups"]
        QRY_INV["Real-time Inventory Levels"]
        QRY_DSH["Cairo Daily Dashboard Feed"]
        QRY_PUR["Purchases & Receiving Status"]
        QRY_CST["Customer Balances & Adjustments"]
    end

    subgraph TerminalState ["Local POS Terminal State (Zustand Store)"]
        CART["Active Cart Line Items (Aggregated)"]
        SCAN["Hardware Barcode Buffer Listener"]
        DRAFT_LOCAL["Current Working Draft ID"]
        TENDER["Multi-Tender Inputs (Cash / Wallet)"]
    end

    subgraph AuthState ["Authentication State (Context + Secure Storage)"]
        TOKEN["Bearer JWT (stateless)"]
        USER["User Profile (Username, Role: Admin | Cashier)"]
        LOCK["Cashier Lockout Countdown"]
    end

    TerminalState -->|Trigger Checkout / Complete| BackendAPI["PosSystem.Api (.NET 10)"]
    ServerState -->|Fetch / Invalidate| BackendAPI
    AuthState -->|Authorization Header| BackendAPI
```

---

## 5. Peripherals & Hardware Integration Architecture

### 5.1 Code 128 Hardware Barcode Scanners
Retail barcode scanners emulate a rapid sequence of keyboard keystrokes followed by an `Enter` character (ASCII 13).
- **Scanner Listener Hook (`useBarcodeScanner`)**: Listens at the `window` level. Calculates the delta between keystrokes.
- If keystrokes arrive with $<30\text{ ms}$ interval and terminate with `Enter`, the event is classified as a scanner read rather than human keyboard typing.
- The captured barcode string is immediately forwarded to the active context:
  - In POS Register: Calls `GET /api/v1/barcodes/lookup/{barcode}` and increments line item quantity.
  - In Purchase Intake: Calls lookup and appends product line.
  - In Inventory: Populates the barcode search filter.

### 5.2 80mm Thermal Receipt Printing (Decision 07)
- **Direct CSS Print Media Query**: Dedicated `@media print` styling configured for standard 80mm thermal receipt paper roll width ($72\text{ mm}$ printable width).
- **Format Invariant**: Strictly renders the 9 approved fields without header banners, cashier names, customer balances, or marketing footers.
- **Silent Print Support**: Supports native `window.print()` or optional direct WebSocket thermal printing bridge for instant printing without opening browser print preview.

---

## 6. Time Zone Handling Invariant (Africa/Cairo)

All business reporting intervals (Daily, Weekly, Monthly, Custom) and today's operational feeds are evaluated under Egypt Standard Time (**`Africa/Cairo`**, UTC+2 / UTC+3 during DST).
- The frontend will utilize the store's configured local time zone (`Africa/Cairo`) for all date pickers, day boundary evaluations, and receipt timestamp displays.
- Dates sent to backend filter queries (`/api/v1/sales`) will format dates explicitly as ISO calendar strings (`YYYY-MM-DD`), allowing the backend `ITimeZoneService` to translate local calendar boundaries to UTC half-open intervals ($[\text{StartUtc}, \text{EndUtc})$).
