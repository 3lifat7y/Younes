# Requirements Traceability Matrix
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/02-REQUIREMENTS-TRACEABILITY-MATRIX.md`  
**Author:** Senior Frontend Architect & Requirements Engineer  
**Date:** November 5, 2026  
**Status:** Approved Baseline  

---

## 1. Traceability Methodology & Status Classifications

This matrix maps all approved business rules, 12 Authoritative Business Decisions (Decisions 01 through 12), user specifications, and UI/UX requirements to their target Frontend modules, screens, shared components, and dedicated implementation plans.

### Approved Status Definitions:
- **Approved Requirement**: An authoritative, approved business or functional specification originating from the core requirements report or Decisions 01–12.
- **Existing Implementation**: A backend capability already implemented, tested, and verified in `Backend/src/PosSystem.Api` ready for frontend consumption.
- **Technical Dependency**: An infrastructure, library, state management, or hardware requirement (e.g., Code 128 scanner, thermal printer, JWT token storage).
- **Pending Design Requirement**: A visual or stylistic specification requiring final asset delivery or design decision (e.g., separated transparent botanical layer, final typography selection).
- **Unresolved Question**: A functional gap or requirement awaiting business clarification or backend implementation (e.g., Returns & Refunds API).

---

## 2. Master Requirements Traceability Table

| Requirement ID / Source | Requirement Description | Module | Screen / Component | Implementation Plan Reference | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **DEC-01** | Barcode label displays strictly the product's Selling Price. Purchase Price and Supplier Name are strictly excluded. | Products | Barcode Label Print Modal | `10-PRODUCTS/SCREENS/BARCODE-LABEL-PRINT-MODAL.md` | Approved Requirement |
| **DEC-02** | Standardized on Code 128 symbology exclusively for all generated barcodes. | Products | Product Details / Barcode Generator | `10-PRODUCTS/SCREENS/PRODUCT-DETAILS-SCREEN.md` | Approved Requirement |
| **DEC-03** | Automatic sequential numeric barcode generation (`100001`, `100002`...). Uniqueness guaranteed. | Products | Barcode Generator Component | `10-PRODUCTS/SCREENS/PRODUCT-DETAILS-SCREEN.md` | Approved Requirement |
| **DEC-04** | Sales Draft Persistence: Incomplete sales saved as Draft in DB; editable by cashier; no stock deduction or payments until completed. Subsequent payments against completed invoices reduce remaining amount. | Sales / POS | Cashier POS Register / Active Drafts Drawer | `08-SALES/SCREENS/POS-CASHIER-REGISTER-SCREEN.md` | Approved Requirement |
| **DEC-05** | Globally unique purchase invoice numbers across all suppliers. Duplicate numbers rejected. | Purchases | Purchase Intake / Draft Screen | `15-PURCHASES/SCREENS/PURCHASE-CREATE-EDIT-DRAFT-SCREEN.md` | Approved Requirement |
| **DEC-06** | Received Purchase Cancellation vs Deletion: Received purchases cannot be deleted (returns 400 Bad Request); must be cancelled by Admin, reversing stock atomically. Drafts can be deleted. | Purchases | Purchases List / Cancel Modal | `15-PURCHASES/SCREENS/PURCHASE-CANCEL-MODAL.md` | Approved Requirement |
| **DEC-07** | Simple Sales Receipt Layout: Exactly 9 fields (Store Name, Invoice #, Date/Time, Items, Qty, Unit Price, Total, Paid, Remaining). No cashier, customer, or payment method on simple receipt. | Sales / POS | Simple Receipt Preview / Print Component | `08-SALES/SCREENS/POS-CASHIER-REGISTER-SCREEN.md` | Approved Requirement |
| **DEC-08** | Customer Outstanding Balance Decoupled: Managed independently via manual operations; not modified by sales or subsequent payments. | Customers | Customer Details / Balance Adjustment Modal | `12-CUSTOMERS/SCREENS/CUSTOMER-BALANCE-ADJUSTMENT-MODAL.md` | Approved Requirement |
| **DEC-09** | Purchase Management Permissions: All authenticated POS sessions hold the single system Admin role and have full permissions to edit or cancel received purchase invoices. Unauthenticated requests are rejected (401). | Purchases | Purchases List / Cancel Modal | `15-PURCHASES/SCREENS/PURCHASE-CANCEL-MODAL.md` | Approved Requirement |
| **DEC-10** | Barcode No Historical Reuse: Assigned barcodes permanently reserved; replaced codes archived in `BarcodeHistories` and never reused across products. | Products | Barcode Replacement Confirmation Modal | `10-PRODUCTS/SCREENS/BARCODE-REPLACEMENT-CONFIRMATION-MODAL.md` | Approved Requirement |
| **DEC-11** | Inventory Initialization: Product creation creates no stock. First receiving confirmation initializes inventory item with received quantity. | Inventory / Products | Product Create / Confirm Receiving | `10-PRODUCTS/SCREENS/PRODUCT-CREATE-SCREEN.md`<br>`11-INVENTORY/SCREENS/INVENTORY-LIST-SCREEN.md` | Approved Requirement |
| **DEC-12** | Target Framework: .NET 10 LTS (`net10.0`) backend with RFC 7807 problem details, stateless JWT security, and Shared System PIN authentication. | Architecture | API Client & Error Handler | `17-API-INTEGRATION/FRONTEND-BACKEND-API-MAPPING.md` | Approved Requirement |
| **REQ-AUT-01** | Shared System PIN Authentication: Single login screen accepting 6–8 numeric digits (`^[0-9]{6,8}$`). Rate-limited per IP. All authenticated sessions receive single system role `Admin`. | Authentication | System PIN Login Screen | `06-AUTHENTICATION/SCREENS/SYSTEM-PIN-LOGIN-SCREEN.md` | Approved Requirement |
| **REQ-AUT-02** | (Superseded) Administrator Password Authentication: Replaced by single Shared System PIN authentication model. | Authentication | N/A | Superseded by REQ-AUT-01 | Retired |
| **REQ-AUT-03** | Stateless JWT Session Management: Secure storage of bearer token in memory; auto-logout and 401 handling. | Authentication | Auth Token Storage Service | `06-AUTHENTICATION/AUTHENTICATION-MASTER-PLAN.md` | Technical Dependency |
| **REQ-HOM-01** | Today's Invoices Feed: Live list of invoices completed today in `Africa/Cairo` calendar time. | Dashboard | Dashboard Overview Screen | `07-DASHBOARD/SCREENS/DASHBOARD-OVERVIEW-SCREEN.md` | Existing Implementation |
| **REQ-HOM-02** | Daily Dashboard Summary: Cairo-based sales totals, cash totals, wallet totals, and transaction volume. | Dashboard | Daily Summary Cards | `07-DASHBOARD/SCREENS/DASHBOARD-OVERVIEW-SCREEN.md` | Existing Implementation |
| **REQ-HOM-03** | Active Drafts Quick Counter: Real-time badge indicating open cashier drafts with 1-click restore. | Dashboard / POS | Topbar / POS Workspace | `05-SHARED-LAYOUT-AND-NAVIGATION/HEADER-AND-TOPBAR-PLAN.md` | Existing Implementation |
| **REQ-POS-01** | Product Autocomplete Search: Instant search by product name with stock and price display. | Sales / POS | POS Cashier Register | `08-SALES/SCREENS/POS-CASHIER-REGISTER-SCREEN.md` | Existing Implementation |
| **REQ-POS-02** | Hardware Barcode Scanner Integration: Fast input listener parsing Code 128 scanner wedges. | Sales / POS | Barcode Scanner Listener Hook | `08-SALES/SCREENS/POS-CASHIER-REGISTER-SCREEN.md` | Technical Dependency |
| **REQ-POS-03** | Line Item Aggregation: Duplicate scanned products automatically aggregate quantity on the same line. | Sales / POS | POS Cart Component | `08-SALES/SCREENS/POS-CASHIER-REGISTER-SCREEN.md` | Existing Implementation |
| **REQ-POS-04** | Zero Sales Tax Calculation: Gross total strictly equals $\sum(\text{Qty} \times \text{SellingPrice})$. Zero tax applied. | Sales / POS | POS Total Summary | `08-SALES/SCREENS/POS-CASHIER-REGISTER-SCREEN.md` | Approved Requirement |
| **REQ-POS-05** | Multi-Tender Payment Split: Split checkout between `Cash` and `ElectronicWallet`. Overpayments rejected. | Sales / POS | Checkout Tender Modal | `08-SALES/SCREENS/POS-CASHIER-REGISTER-SCREEN.md` | Existing Implementation |
| **REQ-POS-06** | Optional Customer Linking: Link customer to sale without altering customer's independent balance. | Sales / POS | Customer Autocomplete Dropdown | `08-SALES/SCREENS/POS-CASHIER-REGISTER-SCREEN.md` | Approved Requirement |
| **REQ-POS-07** | Simple Receipt Thermal Print: 9-field thermal receipt preview and auto-print trigger upon checkout. | Sales / POS | Receipt Print Component | `08-SALES/SCREENS/POS-CASHIER-REGISTER-SCREEN.md` | Approved Requirement |
| **REQ-CRD-01** | Outstanding Sales Invoices List: Dedicated view of completed invoices with `RemainingAmount > 0`. | Sales Credit | Outstanding Invoices List Screen | `09-SALES-CREDIT/SCREENS/OUTSTANDING-INVOICES-LIST-SCREEN.md` | Existing Implementation |
| **REQ-CRD-02** | Subsequent Payment Collection: Record subsequent payment against completed unpaid/partially paid invoice via `POST /api/v1/pos/invoices/{id}/payments`. | Sales Credit | Outstanding Payment Collection Screen | `09-SALES-CREDIT/SCREENS/OUTSTANDING-PAYMENT-COLLECTION-SCREEN.md` | Existing Implementation |
| **REQ-CRD-03** | Balance Decoupling Guarantee: Explicit warning confirming subsequent payment reduces invoice remaining amount, NOT customer balance. | Sales Credit | Payment Confirmation Dialog | `09-SALES-CREDIT/SCREENS/OUTSTANDING-PAYMENT-COLLECTION-SCREEN.md` | Approved Requirement |
| **REQ-SAL-01** | Cairo Calendar Date Filtering: Filter sales by Daily, Weekly, Monthly, and Custom Cairo ranges. | Sales | Sales History List Screen | `08-SALES/SCREENS/SALES-HISTORY-LIST-SCREEN.md` | Existing Implementation |
| **REQ-SAL-02** | Period Aggregate Sales Total: Display aggregate gross revenue for filtered period without tax. | Sales | Sales Period Aggregate Bar | `08-SALES/SCREENS/SALES-HISTORY-LIST-SCREEN.md` | Existing Implementation |
| **REQ-SAL-03** | Frozen Item Price Snapshots: Sales details display historical prices frozen at moment of sale. | Sales | Sales Invoice Details Screen | `08-SALES/SCREENS/SALES-INVOICE-DETAILS-SCREEN.md` | Existing Implementation |
| **REQ-SAL-04** | Receipt Reprinting: Re-issue identical 9-field simple thermal receipt for past completed invoice. | Sales | Sales Invoice Details Screen | `08-SALES/SCREENS/SALES-INVOICE-DETAILS-SCREEN.md` | Existing Implementation |
| **REQ-PRD-01** | Product Creation Isolation: Form strictly captures Name, Category, Supplier, Purchase Price, Selling Price. No quantity or barcode input. | Products | Product Create Screen | `10-PRODUCTS/SCREENS/PRODUCT-CREATE-SCREEN.md` | Approved Requirement |
| **REQ-PRD-02** | Sequential Barcode Generation: Generate next sequential Code 128 barcode number via backend sequence generator. | Products | Product Details Screen | `10-PRODUCTS/SCREENS/PRODUCT-DETAILS-SCREEN.md` | Existing Implementation |
| **REQ-PRD-03** | Barcode Replacement Audit: Modal requiring explicit confirmation and optional reason to archive old barcode to history. | Products | Barcode Replacement Confirmation Modal | `10-PRODUCTS/SCREENS/BARCODE-REPLACEMENT-CONFIRMATION-MODAL.md` | Existing Implementation |
| **REQ-PRD-04** | Thermal Barcode Label Print: Print multi-copy barcode labels showing Name, Selling Price, Code 128 Image, and Number. | Products | Barcode Label Print Modal | `10-PRODUCTS/SCREENS/BARCODE-LABEL-PRINT-MODAL.md` | Approved Requirement |
| **REQ-INV-01** | Multi-Criteria Stock Query: Filter real-time stock by Barcode, Product Name, Category, and Supplier. | Inventory | Inventory List Screen | `11-INVENTORY/SCREENS/INVENTORY-LIST-SCREEN.md` | Existing Implementation |
| **REQ-INV-02** | Anti-Overselling UI Feedback: Real-time visual warnings when requested sales quantity exceeds available stock. | Inventory / POS | POS Line Items / Stock Tooltips | `08-SALES/SCREENS/POS-CASHIER-REGISTER-SCREEN.md` | Technical Dependency |
| **REQ-CST-01** | Customer Registry CRUD: Manage customer records with Name, unique Phone Number, and Outstanding Balance. | Customers | Customers List & Create Modal | `12-CUSTOMERS/SCREENS/CUSTOMERS-LIST-SCREEN.md` | Existing Implementation |
| **REQ-CST-02** | Manual Balance Adjustment: Independent balance increment/decrement with mandatory reason audit logging. | Customers | Customer Balance Adjustment Modal | `12-CUSTOMERS/SCREENS/CUSTOMER-BALANCE-ADJUSTMENT-MODAL.md` | Existing Implementation |
| **REQ-PUR-01** | Purchase Intake & Line Management: Create purchase invoices with globally unique supplier invoice numbers. | Purchases | Purchase Create Draft Screen | `15-PURCHASES/SCREENS/PURCHASE-CREATE-EDIT-DRAFT-SCREEN.md` | Existing Implementation |
| **REQ-PUR-02** | Confirm Receiving Workflow: Action confirming goods intake, atomically initializing or incrementing physical stock. | Purchases | Purchase Details Screen | `15-PURCHASES/SCREENS/PURCHASE-DETAILS-SCREEN.md` | Existing Implementation |
| **REQ-PUR-03** | Admin Reversible Cancellation: Cancellation reverses received stock; rejected if resulting stock would be negative. | Purchases | Purchase Cancel Modal | `15-PURCHASES/SCREENS/PURCHASE-CANCEL-MODAL.md` | Existing Implementation |
| **REQ-PUR-04** | Draft vs Received Deletion Rule: Drafts can be deleted cleanly; Received deletion rejected with 400 directing to cancel. | Purchases | Purchases List Screen | `15-PURCHASES/SCREENS/PURCHASES-LIST-SCREEN.md` | Existing Implementation |
| **REQ-CAT-01** | Category Master Data CRUD: Name uniqueness and dynamic lookup for product creation and inventory filters. | Categories | Categories List & Create Modal | `14-CATEGORIES/SCREENS/CATEGORIES-LIST-SCREEN.md` | Existing Implementation |
| **REQ-SET-01** | (Superseded) User Credential Self-Service: Replaced by Shared System PIN model; no individual user accounts. | Settings | N/A | Superseded by REQ-SET-02 | Retired |
| **REQ-SET-02** | Change Shared System PIN: Authenticated users can update the 6–8 digit system PIN in Settings with current PIN verification. | Settings | Change System PIN Screen | `16-SETTINGS/SCREENS/CHANGE-SYSTEM-PIN-SCREEN.md` | Approved Requirement |
| **REQ-SET-03** | (Superseded) Admin Cashier PIN Reset: Replaced by unified Shared System PIN model (no individual cashiers). | Settings | N/A | Superseded by REQ-SET-02 | Retired |
| **REQ-RET-01** | Sales Returns & Refunds: Customer return of sold items, stock restoration, and financial refund. | Returns | Returns Module / Screen | `13-RETURNS/RETURNS-MASTER-PLAN.md` | Unresolved Question (Backend Gap) |
| **REQ-DES-01** | Color Direction Reference: Deep Plum (`#100B18`), Dark Purple (`#1C1426`), Muted Purple (`#30213D`), Golden Yellow (`#F2BE45`), Warm Gold (`#D99B32`). | Design System | Global Theme & Design Tokens | `04-DESIGN-REQUIREMENTS-AND-DESIGN-SYSTEM.md` | Approved Requirement |
| **REQ-DES-02** | Perfume Showcase Asset: Place supplied perfume image (`media_1793882774252_cf4ecf8f.jpg`) in lower sidebar without replacing purple palette. | Navigation | Sidebar Perfume Showcase Component | `05-SHARED-LAYOUT-AND-NAVIGATION/PERFUME-SHOWCASE-AND-ANIMATION-PLAN.md` | Approved Requirement |
| **REQ-DES-03** | Sidebar Botanical Swaying Animation: Subtle swaying motion of dried botanicals around the bottle while preserving bottle stability. | Navigation | Sidebar Perfume Showcase Component | `05-SHARED-LAYOUT-AND-NAVIGATION/PERFUME-SHOWCASE-AND-ANIMATION-PLAN.md` | Pending Design Requirement |
| **REQ-DES-04** | Accessible Contrast & Reduced Motion: WCAG AA contrast ratio and `prefers-reduced-motion` compliance across all views. | Design System | Global Theme & Animation Engine | `04-DESIGN-REQUIREMENTS-AND-DESIGN-SYSTEM.md` | Approved Requirement |

---

## 3. Summary of Traceability Coverage

- **Total Tracked Requirements**: 52
- **Approved Business Decisions (DEC-01 to DEC-12)**: 12 (100% accounted for)
- **Existing Backend Implementations**: 26 (100% mapped)
- **Technical & Hardware Dependencies**: 6 (Scanner wedge, Thermal printing, JWT storage, Anti-overselling listeners)
- **Pending Design Requirements**: 2 (Separated botanical transparent asset layer, typography scale confirmation)
- **Unresolved Backend Gaps**: 1 (Returns & Refunds API specification)
