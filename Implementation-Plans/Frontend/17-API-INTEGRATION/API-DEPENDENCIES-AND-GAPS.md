# API Dependencies & Functional Gaps Audit
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/17-API-INTEGRATION/API-DEPENDENCIES-AND-GAPS.md`  
**Module:** API Integration Architecture (`17-API-INTEGRATION`)  
**Author:** Senior Frontend Architect & Systems Analyst  
**Date:** November 5, 2026  
**Status:** Approved Gap Audit  

---

## 1. Executive Summary of Backend Inspection

A rigorous audit of the existing backend codebase (`Backend/src/PosSystem.Api`, `Backend/src/PosSystem.Application`, `Backend/src/PosSystem.Domain`, `Backend/src/PosSystem.Infrastructure`) was conducted to evaluate coverage against the comprehensive POS requirements.

**Results Summary:**
- **Fully Supported Modules**: Shared System PIN Authentication, Products Catalog, Sequential Code 128 Barcodes, Purchases Intake & Receiving, Inventory Monitoring, Customers & Independent Balances, Categories Master Data, Suppliers Master Data, Operational Dashboard, Historical Sales Auditing, and Subsequent Invoice Payments.
- **Critical Functional Gaps (Unimplemented in Backend)**: **Sales Returns & Refunds Module**.
- **Intentional Negative Scope (By Design)**: Manual Stock Adjustments, Sales Tax / VAT, Marketing Loyalty Tiers, Sourcing Brands.

---

## 2. Detailed Gap Analysis: Sales Returns & Refunds

| Gap ID | Module | Missing Capability | Current Backend State | Impact on Frontend | Required Backend Extension |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **GAP-01** | Returns & Refunds | Processing customer returns against past sales invoices. | Zero implementation: No `ReturnsController`, no `ReturnInvoice` or `SaleReturn` entity, no database table. | The `/returns` route cannot be fully operational and is placed in **BLOCKED** status. | Implement: `POST /api/v1/returns`, `GET /api/v1/returns`, `GET /api/v1/sales/{inv}/returnable-items`, with atomic inventory quantity restoration and refund method tracking. |

### Architectural Directive for GAP-01:
The frontend implementation plan has specified the complete target UI, user interactions, and data requirements for Returns in `13-RETURNS/SCREENS/RETURNS-DEPENDENCY-AND-SPECIFICATION-SCREEN.md`. However, to maintain integrity:
- The frontend will NOT invent fake API endpoints or modify backend code.
- In the interim, `/returns` displays an informative architectural dependency notice explaining that backend endpoints are pending.

---

## 3. Scope Boundaries Confirmed as "By Design" (Not Gaps)

Several potential retail POS capabilities were audited and confirmed as intentionally excluded based on the Authoritative Business Decisions:

### 3.1 Manual Inventory Quantity Adjustments
- **Audit Finding**: There is no `PUT /api/v1/inventory/{id}/adjust-stock` endpoint.
- **Verification**: Confirmed **BY DESIGN**. In accordance with strict retail anti-shrinkage rules, inventory quantities may only be increased via confirmed Purchase Receiving (`POST /api/v1/purchases/{id}/confirm-receiving`), decreased via Sales Checkout (`POST /api/v1/pos/drafts/{id}/complete`), or reversed via Admin Purchase Cancellation (`POST /api/v1/purchases/{id}/cancel`). Arbitrary manual editing is prohibited.

### 3.2 Sales Tax / VAT
- **Audit Finding**: Total invoice calculation contains zero tax rates ($\text{TotalAmount} = \sum \text{Qty} \times \text{SellingPrice}$).
- **Verification**: Confirmed **BY DESIGN** per Decision 01 (Prior) and Decision 07. The store operates with pure gross selling prices; tax is not applied.

### 3.3 Customer Loyalty Points & VIP Tiers
- **Audit Finding**: No loyalty point tables exist.
- **Verification**: Confirmed **BY DESIGN**. Sourcing and client management focuses purely on name, phone, and independent account debt/credit.

### 3.4 Sourcing Brands
- **Audit Finding**: No `Brands` table exists.
- **Verification**: Confirmed **BY DESIGN**. Sourcing relies exclusively on `Supplier`. The store identity is Younes Perfumes & Cosmetics (not a supplier or brand).

---

## 4. Hardware & Infrastructure Dependencies

| Dependency | Purpose | Technical Protocol / Integration Path |
| :--- | :--- | :--- |
| **Code 128 Laser Scanner** | Instant flacon scanning in POS and Purchases | Standard USB HID Keyboard Wedge emulation emitting characters + `Enter` key. Handled via `BarcodeScannerService` window listener outside NgZone. |
| **80mm Thermal Receipt Printer** | Instant 9-field thermal receipt printing (DEC-07) | Standard continuous thermal roll media handled via CSS `@media print` rules or direct ESC/POS network printing. |
| **38x25mm Label Printer** | Sticky barcode flacon labels (DEC-01) | Thermal barcode printer formatted via `@page { size: 38mm 25mm; margin: 0; }`. |
| **Local Time Clock** | Cairo calendar evaluation | Client-side `Intl.DateTimeFormat` pinned to `Africa/Cairo`. |
