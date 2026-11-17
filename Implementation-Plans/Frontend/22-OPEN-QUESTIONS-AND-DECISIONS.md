# Open Questions, Pending Decisions & Technical Clarifications
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/22-OPEN-QUESTIONS-AND-DECISIONS.md`  
**Module:** Architectural Governance  
**Author:** Senior Frontend Architect & Requirements Engineer  
**Date:** November 5, 2026  
**Status:** Approved Architectural Document  

---

## 1. Summary of Resolved Authoritative Decisions (DEC-01 to DEC-12)

The system baseline is firmly grounded in 12 authoritative business decisions that are **100% resolved and codified** across the backend and frontend plans:

1. **DEC-01 (Barcode Label Price)**: Strictly Selling Price on labels. Purchase price and supplier name are excluded.
2. **DEC-02 (Barcode Symbology)**: Code 128 symbology exclusively.
3. **DEC-03 (Barcode Number Generation)**: Sequential numeric generation (`100001`...). Uniqueness guaranteed.
4. **DEC-04 (Sales Draft Persistence & Subsequent Payments)**: Draft sales saved in database; reopen/edit; no stock or payment impact until completed. Subsequent payments against completed invoices reduce remaining amounts and transition to `Paid`.
5. **DEC-05 (Purchase Number Uniqueness)**: Globally unique purchase invoice numbers across all suppliers.
6. **DEC-06 (Purchase Cancellation vs Deletion)**: Received purchases cannot be deleted (returns 400 Bad Request); must be cancelled by Admin, reversing stock atomically. Draft purchases can be deleted cleanly.
7. **DEC-07 (Simple Sales Receipt)**: Exactly 9 items: Store Name, Inv Number, Date/Time, Items, Qty, Unit Price, Total, Paid, Remaining. (No cashier, customer, or payment breakdown on simple receipt).
8. **DEC-08 (Customer Outstanding Balance Integration - SUPERSEDED)**: Officially superseded. Customer `OutstandingBalance` automatically reflects unpaid credit amounts from completed sales invoices, subsequent payments, valid returns, cancellations, and separately recorded manual adjustments.
9. **DEC-09 (Purchase Permissions & System Roles)**: The system operates with exactly one system role: `Admin`. All authenticated POS sessions hold the `Admin` role and have permission to edit or cancel received purchase invoices. Unauthenticated requests are rejected with `401 Unauthorized`.
10. **DEC-10 (Barcode Historical Reuse)**: Assigned barcode numbers are permanently reserved; previously used codes are never reassigned. Old codes archived in `BarcodeHistories`.
11. **DEC-11 (Inventory Initialization)**: Product creation does not create inventory records. First confirmed receiving initializes inventory with received quantity. Negative stock prevented.
12. **DEC-12 (Target Framework & Shared System PIN)**: Standardized on .NET 10 LTS (`net10.0`) and EF Core 10.0 across all projects. Authentication is unified under a single shared System PIN (6–8 digits) with PBKDF2 hashing, issuing an `Admin`-scoped JWT without individual user accounts. Shared PIN replacement is managed in Settings.
13. **DEC-13 (Session Lifecycle, Auto Lock & Draft Restoration)**: Approved session lifecycle with exact 10-minute (600,000 ms) idle lock, user activity resets, `Ctrl + L` / Topbar manual lock, routing to dedicated full-page `/login` with JWT wipe, and non-destructive draft/route restoration upon re-authentication.
14. **DEC-14 (Angular 19 Standalone Architecture Migration)**: Standardized the entire Frontend implementation planning on **Angular 19** with Standalone Components (`standalone: true`), Angular Router with functional guards (`canActivate: [authGuard]`), Angular Signals for reactive state, RxJS for event/HTTP pipelines, `HttpClient` with functional interceptors (`authInterceptor`, `errorInterceptor`), Reactive Forms (`FormGroup`, `FormControl`, `Validators`), and built-in control flow (`@if`, `@for`, `@switch`). Supersedes legacy React/Zustand planning baseline.

---

## 2. Active Technical Dependencies & Open Questions

The following open questions and technical dependencies are documented for client and stakeholder alignment:

### 2.1 Backend Implementation Timeline for Returns & Refunds (GAP-01)
- **Question**: When will the backend engineering team deliver the `ReturnsController`, `SaleReturn` domain entity, and database tables for sales returns?
- **Impact on Frontend**: The `/returns` screen is designed and ready, but marked as **BLOCKED** until matching backend endpoints are available.
- **Action**: Engineering lead to schedule Backend Phase for Returns.

### 2.2 Transparent Botanical Layer Asset Delivery
- **Question**: Can the graphic designer or user provide an isolated transparent PNG cutout of the dried botanical petals clustered on the left of the wooden log from `_A presence, an emotion, a moment__.jpg`?
- **Impact on Frontend**:
  - If provided: The swaying animation will be 100% pristine with zero bottle distortion using the multi-layer transparent overlay (Strategy 1).
  - If not provided: The frontend will use the interim CSS coordinate masking strategy (Strategy 2).
- **Action**: Request graphic asset `perfume-botanicals-left-layer.png`.

### 2.3 Thermal Receipt Hardware Printing Pipeline
- **Question**: Will the retail cashier terminals utilize the standard browser print dialog (`window.print()`) configured with default 80mm printer drivers, or will a dedicated local hardware print bridge (ESC/POS over raw USB / WebSocket) be deployed for instant silent printing?
- **Impact on Frontend**: The implementation plan supports `@media print` CSS out of the box; if a raw bridge is chosen, an ESC/POS binary formatter hook will be attached in Phase 14.
- **Action**: Store operations to confirm thermal printer model (e.g. Epson TM-T20, Xprinter, or standard USB printer).

### 2.4 Offline Resilience & Local Webfont Hosting
- **Question**: Should Arabic typography (`Cairo` or `IBM Plex Sans Arabic`) be loaded via Google Fonts CDN, or hosted locally as embedded WOFF2 files in the frontend repository?
- **Recommendation**: **Locally host WOFF2 files in `public/assets/fonts/`**. Retail POS systems must render cleanly and quickly even during internet connectivity blips on the local area network.

### 2.5 Low-Stock Threshold Strategy
- **Question**: Should the low-stock inventory indicator be a global threshold (e.g. Available Quantity $\le 5$ units), or should products eventually support an optional `ReorderThreshold` field in the database?
- **Current Baseline**: Configured as a global threshold ($\le 5$ units) in the frontend inventory view until an entity change is approved.
