# Frontend Testing & Acceptance Verification Strategy
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/20-TESTING-AND-ACCEPTANCE-STRATEGY.md`  
**Module:** Quality Assurance & Acceptance Testing  
**Author:** Senior Frontend Architect & QA Lead  
**Date:** November 5, 2026  
**Status:** Approved Testing Strategy  

---

## 1. Testing Pyramid & Tooling Stack

To ensure that the Younes Perfumes & Cosmetics POS operates with 100% reliability, zero client-side crashes, and strict conformance to Decisions 01 through 12, the frontend incorporates a multi-tier automated testing strategy:

```text
        / \
       /   \       E2E Testing (Playwright)
      /     \      - Complete checkout lifecycles, scanner emulation, thermal print verification
     /-------\
    /         \    Component & Integration Tests (Angular TestBed & ComponentFixture)
   /           \   - Cart line aggregation, keypad entry, receipt DTO rendering, dialogs
  /-------------\
 /               \ Unit & Service Tests (Jasmine / Vitest-Angular & HttpTestingController)
/                 \- Reactive Forms, Cairo date pipe, barcode buffer, currency math, Signal stores
-------------------
```

| Testing Tier | Tooling Framework | Scope & Coverage Targets |
| :--- | :--- | :--- |
| **Unit & Service Tests** | **Angular TestBed / HttpTestingController** | Reactive Forms validators, barcode scanner keystroke interval calculation, Cairo timezone conversions, EGP currency pipe, math totals ($>90\%$ coverage). |
| **Component Tests** | **TestBed & ComponentFixture** | Standalone component renders, accessibility (axe-core), focus management, receipt strictly 9 fields (DEC-07), label strictly 4 fields (DEC-01). |
| **Store & Signal Tests** | **Angular Signal Testing & fakeAsync** | `PosTerminalStoreService` line aggregation (DEC-05), `AuthService` PIN authentication and token expiration, `BarcodeScannerService` HID events. |
| **E2E Integration** | **Playwright** | Full browser automation against running API: System PIN login, sale completion, thermal receipt print, purchase receiving, purchase cancellation, change system PIN. |

---

## 2. Decision Verification Test Scenarios (Decisions 01 to 12)

### Scenario AUT-01: Shared System PIN Authentication & Session
- **Test Objective**: Verify single shared System PIN authentication, JWT storage, rate-limit feedback, and Settings PIN update.
- **Verification Steps**:
  1. Open `/login`. Verify absence of username, email, or role dropdown fields.
  2. Enter valid shared PIN (6–8 digits) via numeric keypad. Submit.
  3. Verify `POST /api/v1/auth/login` is called; response returns token and role `Admin`.
  4. Verify user is redirected to `/dashboard`.
  5. Navigate to `/settings/pin`. Enter current PIN and new 6–8 digit PIN with confirmation.
  6. Submit `PUT /api/v1/settings/pin`. Verify 204 response and success toast.
  7. Verify current session remains active immediately following PIN change (no unwanted logout).
  8. Log out. Attempt login with old PIN; verify 401 error. Log in with new PIN; verify 200 OK.

### Scenario AUT-02: Inactivity Auto Lock, Manual Lock & Session Restoration
- **Test Objective**: Verify 10-minute idle lock, interaction timer reset, `Ctrl + L` manual lock, token wipe, full-page `/login` coverage, and post-authentication route/draft restoration.
- **Verification Steps**:
  1. Log in with shared System PIN. Navigate to `/pos`.
  2. Add products to cart and save as Draft (`draftId = 104`).
  3. Emulate user inactivity using Angular `fakeAsync`: advance time by $9\text{ minutes}$ (`tick(540_000)`). Verify application remains unlocked.
  4. Dispatch a simulated `mousemove` event. Verify inactivity timer resets back to 0.
  5. Advance time by $10\text{ minutes}$ (`tick(600_000)`) without interaction.
  6. Verify application triggers Auto Lock:
     - URL changes to `/login`.
     - Active JWT token is completely purged from `AuthService` and `sessionStorage`.
     - Underlying application views and sidebars are 100% removed from the DOM.
     - Screen displays locked notice with Cairo timestamp.
  7. Enter shared PIN and submit.
  8. Verify re-authentication:
     - Returns immediately to `/pos`.
     - Re-fetches draft #104 via `GET /api/v1/pos/drafts/104`.
     - Restores all draft items, quantities, and prices without creating a duplicate draft.
  9. Press `Ctrl + L` (Manual Lock). Verify immediate transition to `/login` and token purge.

### Scenario DEC-01: Barcode Label Price Exclusivity
- **Test Objective**: Verify that generated barcode labels strictly display Selling Price, and NEVER contain Purchase Price or Supplier Name.
- **Verification Assertions**:
  ```typescript
  it('should display selling price and strictly exclude purchase price and supplier', () => {
    const fixture = TestBed.createComponent(BarcodeLabelPrintModalComponent);
    fixture.componentRef.setInput('label', mockLabelDto);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent).toContain('850.00 ج.م'); // Selling Price
    expect(compiled.textContent).not.toContain('550.00 ج.م'); // Purchase Price MUST NOT exist
    expect(compiled.textContent).not.toContain('شركة الأمل'); // Supplier MUST NOT exist
  });
  ```

### Scenario DEC-04 & DEC-05: Draft Persistence & Line Aggregation
- **Test Objective**: Verify that incomplete sales can be saved as Drafts without stock deduction, and scanning duplicate products aggregates quantity on a single row.
- **Verification Steps**:
  1. Add Product A ($850\text{ EGP}$) to cart. Quantity is $1$.
  2. Scan Product A barcode again. Quantity increments to $2$. Total is $1,700\text{ EGP}$. Exactly one row exists in table.
  3. Click "Save Draft". Verify `POST /api/v1/pos/drafts` is invoked.
  4. Query stock of Product A via `GET /api/v1/inventory/by-product/A`. Verify stock is unchanged.

### Scenario DEC-06 & DEC-09: Received Purchase Cancellation vs Deletion
- **Test Objective**: Verify that unauthenticated requests are denied (401), Received purchases cannot be deleted (400), and authenticated cancellation reverses stock atomically.
- **Verification Steps**:
  1. Unauthenticated request to `/purchases` redirects to `/login`.
  2. Log in with shared System PIN. Open purchases list.
  3. Attempt `DELETE /api/v1/purchases/{id}` on received purchase. Verify 400 Bad Request error is rendered: "Received invoices cannot be deleted; use POST cancel instead."
  4. Open received purchase details. Click "Cancel Purchase". Enter reason. Confirm.
  5. Verify `POST /api/v1/purchases/{id}/cancel` is invoked and stock is reduced by received quantity without allowing negative stock.

### Scenario DEC-07: Simple Thermal Receipt 9-Field Strict Conformance
- **Test Objective**: Verify that rendered thermal sales receipt outputs strictly the 9 approved items without cashier, customer, or payment breakdowns.
- **Verification Steps**:
  1. Render `<SimpleReceiptPreview receipt={mockReceipt} />`.
  2. Verify existence of:
     - Store Name ("يونس للعطور ومستحضرات التجميل")
     - Invoice Number
     - Cairo Date/Time
     - Product Name
     - Quantity
     - Unit Selling Price
     - Total Amount
     - Paid Amount
     - Remaining Amount
  3. Verify strictly ABSENT: Cashier username, Customer name/phone, Payment method ("Cash" / "Wallet"), Tax rate.

### Scenario DEC-08: Customer Balance Decoupling
- **Test Objective**: Verify that creating an invoice, leaving an unpaid remaining balance, or collecting subsequent payments does NOT alter `Customer.OutstandingBalance`.
- **Verification Steps**:
  1. Record customer initial balance = $0.00\text{ EGP}$.
  2. Complete sale of $1,000\text{ EGP}$ with $600\text{ EGP}$ Cash paid and $400\text{ EGP}$ remaining.
  3. Fetch customer details `GET /api/v1/customers/{id}`. Verify `outstandingBalance` is strictly $0.00\text{ EGP}$.
  4. Collect $400\text{ EGP}$ subsequent payment on invoice. Verify `outstandingBalance` remains strictly $0.00\text{ EGP}$.

### Scenario DEC-11: First-Receiving Inventory Initialization
- **Test Objective**: Verify that creating a product creates NO inventory record, and first receiving initializes stock.
- **Verification Steps**:
  1. Create product via `POST /api/v1/products`.
  2. Fetch stock `GET /api/v1/inventory/by-product/{id}`. Verify 404 response. UI displays "غير مستلم بعد".
  3. Create purchase invoice with 20 units and confirm receiving.
  4. Fetch stock again. Verify stock is now $20$ units.

---

## 3. Peripheral & Hardware Acceptance Tests

1. **Barcode Scanner Stress Test**: Emulate 50 rapid sequential barcode inputs ($<25\text{ ms}$ keystroke intervals). Verify zero dropped digits and accurate line aggregation.
2. **Thermal Receipt Media Test**: Verify print CSS matches 80mm roll dimensions ($72\text{ mm}$ printable canvas) without horizontal clipping or pagination overflow.
3. **Reduced Motion Test**: Toggle `prefers-reduced-motion: reduce` in browser emulator. Verify botanical swaying animation stops completely.
