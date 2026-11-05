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
    /         \    Component & Integration Tests (Vitest + React Testing Library)
   /           \   - Cart line aggregation, keypad entry, receipt DTO rendering, dialogs
  /-------------\
 /               \ Unit Tests (Vitest)
/                 \- Zod schemas, Cairo date parsing, barcode buffer, currency math
-------------------
```

| Testing Tier | Tooling Framework | Scope & Coverage Targets |
| :--- | :--- | :--- |
| **Unit Tests** | **Vitest** | Zod schemas, barcode scanner keystroke interval calculation, Cairo timezone conversions, EGP currency formatting, math totals ($>90\%$ coverage). |
| **Component Tests** | **React Testing Library** | Component renders, accessibility (axe-core), focus management, receipt strictly 9 fields (DEC-07), label strictly 4 fields (DEC-01). |
| **Hook / Store Tests** | **Vitest + RTL Hooks** | `usePosCart` line aggregation (DEC-05), `useAuthStore` JWT expiration and lockout, `useBarcodeScanner` HID events. |
| **E2E Integration** | **Playwright** | Full browser automation against running API: PIN login, sale completion, thermal receipt print, purchase receiving, admin cancellation. |

---

## 2. Decision Verification Test Scenarios (Decisions 01 to 12)

### Scenario DEC-01: Barcode Label Price Exclusivity
- **Test Objective**: Verify that generated barcode labels strictly display Selling Price, and NEVER contain Purchase Price or Supplier Name.
- **Verification Assertions**:
  ```typescript
  test('BarcodeLabel_MustDisplay_SellingPrice_And_Exclude_PurchasePrice_And_Supplier', async () => {
    render(<BarcodeLabelPreview label={mockLabelDto} />);
    expect(screen.getByText('850.00 ج.م')).toBeInTheDocument(); // Selling Price
    expect(screen.queryByText('550.00 ج.م')).not.toBeInTheDocument(); // Purchase Price MUST NOT exist
    expect(screen.queryByText('شركة الأمل')).not.toBeInTheDocument(); // Supplier MUST NOT exist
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
- **Test Objective**: Verify that Cashier cannot cancel or edit received purchases, Received purchases cannot be deleted, and Admin cancellation reverses stock atomically.
- **Verification Steps**:
  1. Log in as `Cashier`. Navigate to `/purchases`. Verify "Cancel" button is hidden.
  2. Attempt `DELETE /api/v1/purchases/{id}` on received purchase. Verify 400 Bad Request error is rendered: "Received invoices cannot be deleted; use POST cancel instead."
  3. Log in as `Admin`. Open received purchase. Click "Cancel Purchase". Enter reason. Confirm.
  4. Verify stock is reduced by received quantity.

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
