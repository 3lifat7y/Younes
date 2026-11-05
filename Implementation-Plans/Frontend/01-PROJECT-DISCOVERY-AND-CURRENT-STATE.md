# Project Discovery & Current-State Architectural Report
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/01-PROJECT-DISCOVERY-AND-CURRENT-STATE.md`  
**Author:** Senior Frontend Architect & UI/UX Systems Analyst  
**Date:** November 5, 2026  
**Status:** Approved Discovery Baseline  

---

## 1. Executive Summary

This discovery report documents the comprehensive technical audit of the Younes Perfumes & Cosmetics Point of Sale (POS) repository (`d:\Projects\Unes`). The audit inspected the existing codebase, directory tree, backend implementation artifacts, database schemas, API contracts, test suites, design references, and approved business decisions.

**Key Findings:**
1. **Frontend Repository Status**: There is currently **zero existing frontend code** in the repository. No frontend framework, build tooling, package manager manifests (`package.json`), or client-side assets have been initialized.
2. **Backend Completeness**: The backend is fully implemented, verified, and audited under **.NET 10 LTS (`net10.0`)** and C# 13, complete with Shared System PIN authentication (`SystemAuthSettings`), JWT bearer tokens, Code 128 sequential barcode engine, and an extensive suite of 266 unit, integration, and SQL Server concurrency tests.
3. **Approved Business Invariants**: Twelve Authoritative Business Decisions (Decisions 01 through 12) have been established and codified in backend behavior, establishing strict boundaries for sales receipts, barcode labels, inventory initialization, customer balances, and purchase lifecycles.
4. **Design Assets Provided**: Two distinct visual inputs were provided:
   - **Reference Image A**: A POS UI screenshot designated **strictly as a color palette reference** (Deep Plum, Dark Purple, Muted Purple, Golden Yellow, Warm Gold, Off White, Muted Text).
   - **Reference Image B** (`_A presence, an emotion, a moment__.jpg` / `media_1793882774252_cf4ecf8f.jpg`): A high-resolution photographic asset featuring a perfume bottle ("DIVINY NOBLE PRESENCE"), wood, dried botanical material, and reflection on a dark red background. Designated **strictly as a visual asset for the lower sidebar**, not a color palette driver.

---

## 2. Repository Structure Analysis

```text
d:\Projects\Unes/
├── .git/                                         # Git version control metadata
├── .gitignore                                    # Root git ignore definitions
├── BACKEND-MINIMAL-ENVIRONMENT-VARIABLES.md     # Production deployment environment specs
├── global.json                                   # .NET SDK pin (10.0.100)
├── Backend/                                      # Complete .NET 10 Solution
│   ├── Directory.Build.props                     # Global C# build properties
│   ├── PosSystem.sln                             # Visual Studio Solution
│   ├── PosSystem.slnx                            # Modern XML solution descriptor
│   ├── src/
│   │   ├── PosSystem.Api/                        # ASP.NET Core Web API (Controllers, Middleware)
│   │   ├── PosSystem.Application/                # MediatR CQRS, FluentValidation, DTOs
│   │   ├── PosSystem.Domain/                     # Clean Architecture Entities, Invariants
│   │   └── PosSystem.Infrastructure/             # EF Core 10, SQL Server, Code 128 Engine
│   └── tests/
│       ├── PosSystem.IntegrationTests/           # WebApplicationFactory integration tests
│       ├── PosSystem.SqlServerTests/             # Concurrency tests against live SQL Server
│       └── PosSystem.UnitTests/                  # Domain and unit tests
├── Implementation Plans/                         # Existing Backend plans and audits
│   └── Backend/                                  # 10 Phase plans + deep audits
└── Implementation-Plans/                         # NEW: Permitted documentation root
    └── Frontend/                                 # Complete Frontend Planning Documentation
```

---

## 3. Existing Frontend Architecture Audit

| Inspection Criterion | Current Repository State | Target Implementation Recommendation |
| :--- | :--- | :--- |
| **Frontend Location** | Does not exist yet in root or subdirectories. | Standalone SPA project directory (e.g., `Frontend/` or `src/PosSystem.Web/`). |
| **Framework & Version** | None detected. | Modern, reactive enterprise SPA framework: **Angular 19** with Standalone Components (`standalone: true`), TypeScript strict mode, and Angular CLI / modern build pipeline. |
| **Language Baseline** | N/A | **TypeScript 5.x** with strict null checking enabled. |
| **Routing Strategy** | N/A | **Angular Router** with lazy-loaded feature routes and functional authentication guards (`canActivate: [authGuard]`). All authenticated users hold the single `Admin` role. |
| **State Management** | N/A | Signal-first architecture: **Angular Signals** (`signal`, `computed`, `effect`) and root-provided injectable services (`PosTerminalStoreService`, `AuthService`, `LockService`, `SessionRestorationService`, `InactivityLockService`) with RxJS for asynchronous streams. |
| **Styling & Design System**| N/A | **Tailwind CSS v4** / SCSS with CSS Variables design tokens mapped directly to the approved Deep Plum / Dark Purple / Gold palette. Component encapsulation (`ViewEncapsulation.Emulated`). |
| **UI Component Library** | N/A | Custom Angular standalone primitives (accessible dialogs, tables, drawers, buttons, and touch keypads) styled with custom luxury perfume design tokens (WCAG AA). |
| **API Client** | N/A | **Angular HttpClient** (`provideHttpClient`) with functional interceptors (`authInterceptor`, `errorInterceptor`) for Bearer JWT injection, 401 redirection to `/login`, and RFC 7807 problem details parsing. |
| **Form Validation** | N/A | **Angular Reactive Forms** (`FormGroup`, `FormControl`, `Validators`) with custom validators mirroring backend FluentValidation rules. |
| **Assets Directory** | N/A | `src/assets/images/` and `public/` for static assets, including the supplied perfume sidebar asset. |

---

## 4. Backend Capabilities & Integration Surface

The backend is fully operational and exposes 14 controllers via REST over HTTPS:

| Controller | Route | Methods Exposed | Security Level | Core Responsibilities |
| :--- | :--- | :--- | :--- | :--- |
| `AuthController` | `/api/v1/auth` | `POST login`<br>`POST cashier-pin`<br>`GET me` | Public for login & PIN; Authorize for me. | Shared System PIN authentication (6–8 numeric digits). Issues JWT with single role `Admin`. |
| `BarcodesController` | `/api/v1/barcodes` | `GET lookup/{barcode}` | `[Authorize]` | Instant Code 128 scanner lookup for cashier register and purchase intake. |
| `CategoriesController` | `/api/v1/categories` | `GET`<br>`GET {id}`<br>`GET lookup`<br>`POST`<br>`PUT {id}`<br>`DELETE {id}` | `[Authorize]` | Master catalog categories with dynamic lightweight lookup for dropdowns. |
| `CustomersController` | `/api/v1/customers` | `GET`<br>`GET {id}`<br>`GET lookup`<br>`GET {id}/balance-history`<br>`POST`<br>`PUT {id}`<br>`DELETE {id}`<br>`POST {id}/balance-adjustment` | `[Authorize]` | Customer registry, fast POS autocomplete lookup, and independent manual balance adjustment with audit logging. |
| `DashboardController` | `/api/v1/dashboard` | `GET daily-summary` | `[Authorize]` | Aggregated gross sales, cash totals, wallet totals, and invoice counts bounded by Africa/Cairo calendar day. |
| `HealthController` | `/api/health` | `GET` | Public | System status check. |
| `InventoryController` | `/api/v1/inventory` | `GET`<br>`GET by-product/{productId}` | `[Authorize]` | Multi-criteria inventory search (Barcode, Name, Category, Supplier) and single-product stock lookup. Unreceived products return 404 (Decision 11). |
| `PosController` | `/api/v1/pos` | `POST drafts`<br>`PUT drafts/{id}`<br>`GET drafts`<br>`GET drafts/{id}`<br>`DELETE drafts/{id}`<br>`POST drafts/{id}/complete`<br>`POST invoices/{id}/payments`<br>`GET invoices/{id}/receipt`<br>`GET invoices/today` | `[Authorize]` | Complete cashier POS workflow: draft persistence (Decision 04), checkout completion with multi-tender, subsequent invoice payments, 9-field simple receipt (Decision 07), today's Cairo feed. |
| `ProductsController` | `/api/v1/products` | `GET`<br>`GET {id}`<br>`POST`<br>`PUT {id}`<br>`DELETE {id}`<br>`POST {id}/barcode`<br>`GET {id}/barcode/label` | `[Authorize]` | Isolated product creation (no auto-stock, no auto-barcode), sequential Code 128 barcode generator with replacement confirmation, and 4-field label payload (Decision 01). |
| `PurchasesController` | `/api/v1/purchases` | `GET`<br>`GET {id}`<br>`POST`<br>`POST {id}/confirm-receiving`<br>`PUT {id}` (Admin)<br>`POST {id}/cancel` (Admin)<br>`DELETE {id}` (Draft only) | `[Authorize]` / `[Authorize(Roles = "Admin")]` | Supplier purchase intake with globally unique invoice numbers (Decision 05), receiving confirmation initializing stock (Decision 11), Admin-only reversible edit and cancellation (Decisions 06 & 09). |
| `SalesController` | `/api/v1/sales` | `GET`<br>`GET {id}/details`<br>`GET {id}/print` | `[Authorize]` | Historical completed sales review with Cairo interval filtering (Daily, Weekly, Monthly, Custom), frozen line snapshots, and thermal receipt reprinting. |
| `SettingsController` | `/api/v1/settings` | `PUT pin`<br>`PUT cashier-pin` | `[Authorize]` | Atomic update of the shared System PIN across all POS terminals with current PIN verification. |
| `SuppliersController` | `/api/v1/suppliers` | `GET`<br>`GET {id}`<br>`GET lookup`<br>`POST`<br>`PUT {id}`<br>`DELETE {id}` | `[Authorize]` | Supplier master data and dynamic lookup for products and purchases. |

---

## 5. Missing Backend Capabilities & Functional Gaps

During repository discovery, one major functional module was audited for backend support:

### 5.1 Returns & Refunds Module
- **Requirement Audit**: In retail POS operations, handling customer returns and issuing refunds is a standard operational requirement.
- **Backend Inspection**: The existing backend has **no `ReturnsController`**, no `ReturnInvoice` or `SaleReturn` entity in `PosSystem.Domain`, no database migration for returns, and no endpoints for processing returns.
- **Classification**: **CRITICAL BACKEND DEPENDENCY (GAP)**.
- **Architectural Directive**: The frontend implementation plan must document this gap explicitly, design the target UI workflow, but place it under a "Backend Dependency / Blocked" status pending backend implementation. The frontend planning must NOT invent fake endpoints or pretend the backend supports returns.

### 5.2 Stock Adjustment / Inventory Audit Module
- **Requirement Audit**: Manual stock reconciliation (shrinkage, damage, physical inventory counts).
- **Backend Inspection**: The backend strictly prohibits manual stock adjustments; inventory can only be increased via Purchase Receiving (`POST /api/v1/purchases/{id}/confirm-receiving`) and decreased via Sales Checkout (`POST /api/v1/pos/drafts/{id}/complete`) or Purchase Cancellation (`POST /api/v1/purchases/{id}/cancel`).
- **Classification**: **BY DESIGN / STRICT BUSINESS INVARIANT**. The frontend will not plan manual inventory quantity editing unless authorized by a new business decision.

---

## 6. Visual Design Assets Discovery

### 6.1 Reference Image A (Color Reference Only)
- **Source**: User-supplied POS interface screenshot.
- **Approved Extraction**: The dark, luxurious cosmetic color palette consisting of:
  - Deep Plum (`#100B18`)
  - Dark Purple (`#1C1426`)
  - Muted Purple (`#30213D`)
  - Golden Yellow (`#F2BE45`)
  - Warm Gold (`#D99B32`)
  - Off White (`#F4EFF8`)
  - Muted Text (`#B9AFC2`)
- **Strict Prohibition**: The UI layout, buttons, table formats, and typography from Reference Image A are NOT to be copied.

### 6.2 Reference Image B (Perfume Showcase Visual Asset)
- **Source File**: `_A presence, an emotion, a moment__.jpg` (`media_1793882774252_cf4ecf8f.jpg`).
- **File Metadata**: JPEG raster image, 585 px width $\times$ 1024 px height, 65,178 bytes, portrait aspect ratio (~9:16).
- **Visual Description**: A centered luxury rectangular glass perfume bottle labeled **DIVINY NOBLE PRESENCE** with a wide rectangular dark red cap, resting atop a rugged weathered wooden log surrounded by finely shredded dried red botanical material (saffron / floral petals), reflected clearly on a glossy dark surface against a deep crimson photographic vignette background.
- **Intended Placement**: Lower section of the global navigation Sidebar.
- **Strict Prohibition**: The red background color must NOT replace the primary application palette (Deep Plum & Dark Purple). The image must NOT be used as a full-page background or store logo.

---

## 7. Conclusions & Next Steps

1. The current-state discovery verifies that the backend is robust, feature-complete for core sales, products, purchases, inventory, customers, and auth, and strictly conforms to Decisions 01–12.
2. The frontend implementation plan will be structured from the ground up, establishing clean architectural foundations, rigorous requirement traceability, and comprehensive screen plans.
3. Proceed directly to authoring `02-REQUIREMENTS-TRACEABILITY-MATRIX.md`.
