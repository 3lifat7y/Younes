# Screen Implementation Plan: Cashier POS Register Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/08-SALES/SCREENS/POS-CASHIER-REGISTER-SCREEN.md`  
**Module:** Sales (`08-SALES`)  
**Screen Name:** Cashier Register / POS Sales Workspace  
**Route:** `/pos`  
**Author:** Senior Frontend Architect & POS Systems Engineer  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Cashier POS Register Screen (`PosCashierRegisterComponent` — `pos-cashier-register.component.ts`)
- **Module**: Sales
- **Purpose**: Provides a lightning-fast, high-density cashier terminal workspace for selling perfumes and cosmetics. Facilitates instant Code 128 barcode scanning, product autocomplete search, line item aggregation (Decision 05), zero-tax calculation, customer association, server-side draft persistence (Decision 04), active draft restoration, multi-tender split payment collection, and instant 9-field thermal receipt printing (Decision 07).
- **Route**: `/pos`
- **User Roles**: Single system role `Admin` assigned to all authenticated sessions.
- **Requirement References**: `DEC-01 Prior`, `DEC-04`, `DEC-05`, `DEC-07`, `DEC-08`, `REQ-POS-01` to `REQ-POS-07`.

---

## B. Screen Structure

```text
+---------------------------------------------------------------------------------------------------+
| [POS TOP BAR]                                                                                     |
| - Terminal Mode: نقطة البيع السريعة                                [مسودة رقم: 104 - محفوظة]      |
| - Customer Selector: [بحث عن عميل أو هاتف... (اختياري)]            [المسودات النشطة (3) (F7)]    |
+-----------------------------------------------------------------+---------------------------------+
| [LEFT 65%: PRODUCT ENTRY & CART LINE ITEMS]                     | [RIGHT 35%: TOTALS & CHECKOUT]  |
|                                                                 |                                 |
| [SEARCH & BARCODE SCANNER INPUT]                                | [FINANCIAL SUMMARY CARD]        |
| [ ||||| امسح الباركود بجهاز المسح أو اكتب اسم المنتج... ] (F5) |                                 |
|                                                                 | الإجمالي الفرعي: 2,450.00 ج.م   |
| [CART LINE ITEMS TABLE] (Duplicate aggregation active)          | ضريبة المبيعات: 0.00 ج.م (0%)   |
| +-------------------------------------------------------------+ | ------------------------------- |
| | # | اسم المنتج          | السعر  | الكمية     | الإجمالي | حذف| | الإجمالي النهائي:               |
| |---+---------------------+--------+------------+---------+----| | 2,450.00 ج.م (Total Amount)     |
| | 1 | عطر رويال عود 100مل | 850.00 | [-] 2 [+]  | 1700.00 | [X]| |                                 |
| | 2 | مسك الختام 50مل     | 450.00 | [-] 1 [+]  |  450.00 | [X]| | [MULTI-TENDER PAYMENT INPUTS]   |
| | 3 | لوشن معطر للجسم     | 300.00 | [-] 1 [+]  |  300.00 | [X]| | الدفع نقداً (Cash):            |
| +-------------------------------------------------------------+ | [ 2,000.00                  ]   |
|                                                                 |                                 |
| [BOTTOM CART ACTIONS]                                           | محفظة إلكترونية (Wallet):       |
| [إفراغ السلة (Clear)]  [حفظ كمسودة (Save Draft) (F6)]           | [   450.00                  ]   |
|                                                                 |                                 |
|                                                                 | المدفوع: 2,450.00 ج.م           |
|                                                                 | المتبقي: 0.00 ج.م (مسدد بالكامل)|
|                                                                 |                                 |
|                                                                 | [ زر إتمام البيع وطباعة الإيصال ]|
|                                                                 | [    (Complete Sale - F10)     ]|
+-----------------------------------------------------------------+---------------------------------+
```

---

## C. Design Requirements

- **Color Application**:
  - Canvas: Deep Plum (`#100B18`).
  - Cart Table Surface: Dark Purple (`#1C1426`), rows with subtle Muted Purple hover (`#30213D`).
  - Active Scanner Bar: Elevated Muted Purple (`#30213D`) with Warm Gold border glow (`ring-2 ring-[#F2BE45]`).
  - Grand Total Display: Off White (`#F4EFF8`) in bold $36\text{ px}$ with Warm Gold label (`#D99B32`).
  - Complete Sale Button: Golden Yellow (`#F2BE45`) with Dark Purple bold text (`#1C1426`), $56\text{ px}$ height for easy touch hitting.
  - Save Draft Button: Muted Amber background (`#78350F`) with Light Gold text (`#FCD34D`).

---

## D. User Interactions

1. **Hardware Barcode Scan**: Scanner emits Code 128 characters ending with Enter. Listener intercepts keystrokes, calls `GET /api/v1/barcodes/lookup/{barcodeNumber}`, and:
   - If product already in cart: increments quantity by $+1$ (Decision 05 line aggregation).
   - If product new to cart: appends row with quantity $1$ and unit selling price.
   - Triggers subtle audio confirmation chirp.
2. **Product Name Search**: Autocomplete dropdown filters products as cashier types. Selecting a product appends or increments cart line.
3. **Quantity Increment / Decrement**: Tapping `[+]` or `[-]` adjusts quantity; typing directly into numeric input updates quantity. Quantity $\le 0$ prompts row deletion.
4. **Delete Item**: Clicking `[X]` deletes row from cart.
5. **Customer Linking**: Autocomplete search (`GET /api/v1/customers/lookup?query=...`) links customer to draft.
6. **Save Draft Action (`F6`)**: Calls `POST /api/v1/pos/drafts` (or `PUT /api/v1/pos/drafts/{id}`). Displays toast: "تم حفظ المسودة بنجاح (رقم: {InvoiceNumber})". Stock is untouched (Decision 04).
7. **Active Drafts Drawer (`F7`)**: Opens slide-over drawer listing all active server drafts. Clicking a draft loads its items into the active cart for continuation.
8. **Payment Splitting**:
   - Cashier enters amount in Cash and/or ElectronicWallet.
   - Total paid updates in real time.
   - If $\text{Paid} < \text{Total}$, Remaining Amount is highlighted in Amber (`#F59E0B`).
   - If $\text{Paid} > \text{Total}$, Complete button is disabled with error: "المبلغ المدفوع لا يمكن أن يتجاوز الإجمالي".
9. **Complete Sale Action (`F10`)**:
   - Persists or updates draft, then calls `POST /api/v1/pos/drafts/{id}/complete`.
   - On success: clears cart, updates daily summary, triggers silent thermal print (`GET /api/v1/pos/invoices/{id}/receipt`), and shows receipt modal.
10. **Auto-Lock & Manual Lock Session Restoration (Decision 04)**:
   - When an Auto Lock (10m inactivity) or Manual Lock (`Ctrl + L`) occurs, `currentDraftId` is preserved in `SessionRestorationService.activeSalesDraftId`.
   - Any unsaved local cart line items are either auto-persisted via `POST /api/v1/pos/drafts` before locking or held in a local temporary cart recovery snapshot (`sessionStorage.getItem('pos_cart_temp_recovery')`).
   - Upon re-authenticating with the shared PIN, the user is redirected back to `/pos`.
   - The screen re-fetches the draft via `GET /api/v1/pos/drafts/{id}`, restoring products, quantities, prices, and customer links without creating a duplicate draft.

---

## E. Data Requirements

### Key API Contracts:
1. **Barcode Lookup**: `GET /api/v1/barcodes/lookup/{barcode}` $\rightarrow$ `BarcodeLookupDto`.
2. **Save Draft**: `POST /api/v1/pos/drafts` / `PUT /api/v1/pos/drafts/{id}`
   - Request (`SaveSalesDraftRequest`):
     ```json
     {
       "customerId": 12,
       "items": [
         { "productId": 4, "quantitySold": 2 },
         { "productId": 7, "quantitySold": 1 }
       ]
     }
     ```
3. **Complete Sale**: `POST /api/v1/pos/drafts/{id}/complete`
   - Request (`CompleteSaleRequest`):
     ```json
     {
       "payments": [
         { "amount": 2000.00, "paymentMethod": "Cash" },
         { "amount": 450.00, "paymentMethod": "ElectronicWallet" }
       ]
     }
     ```
   - Response (`CompleteSaleResultDto`): Status `Completed`, `PaymentStatus` (`Paid` or `PartiallyPaid`).
4. **Simple Receipt Payload (Decision 07)**: `GET /api/v1/pos/invoices/{id}/receipt` $\rightarrow$ `SimpleSalesReceiptDto` (strictly 9 fields).

---

## F. Validation & Invariants

- **Zero Sales Tax**: $\text{TotalAmount} = \sum(\text{Qty} \times \text{SellingPrice})$. Zero tax rate applied.
- **Overpayment Prohibition**: $\sum \text{Payments.Amount} \le \text{TotalAmount}$.
- **Stock Pre-check**: If requested quantity exceeds known available inventory, line item displays an amber warning badge ("الكمية تتجاوز المخزون المتوفر"). Complete sale handles 400 Bad Request gracefully if stock deduction fails on backend.
- **Empty Cart Guard**: Complete Sale and Save Draft buttons disabled if cart is empty.

---

## G. Screen States

1. **Empty Cart**: Cart shows illustration and prompt: "امسح الباركود أو ابحث عن منتج لبدء عملية البيع". Complete button disabled.
2. **Active Cart (Unsaved)**: Cart populated; shows "مسودة غير محفوظة محلياً".
3. **Draft Saved (Server Synchronized)**: Badge shows "مسودة محفوظة سيرفر (رقم: INV-20261105-004)".
4. **Checkout Submitting**: Golden button shows spinner: "جاري إتمام الفاتورة وخصم المخزون...".
5. **Sale Completed Modal**: Shows green checkmark, invoice number, and 9-field thermal receipt preview with "طباعة فورية" action.
6. **Stock Conflict Error**: Toast alert: "فشل إتمام البيع: نفد مخزون عطر رويال عود في السيرفر".

---

## H. Dependencies

- **Components**: `<app-data-table>`, `<app-button>`, `<app-input>`, `<app-simple-receipt-preview>`, `<app-drawer>`, `<app-touch-keypad>`.
- **Services**: `PosTerminalStoreService`, `PosService`, `BarcodeScannerService`, `ThermalPrinterService`, `SessionRestorationService`.

---

## I. Implementation Tasks

1. **Task 08-01-01**: Build `PosCashierRegisterComponent` (`pos-cashier-register.component.ts`) split layout with responsive collapse.
2. **Task 08-01-02**: Implement `PosCartTableComponent` with duplicate line aggregation and inline quantity controls using Signals.
3. **Task 08-01-03**: Integrate `BarcodeScannerService` intercepting Code 128 laser input outside NgZone.
4. **Task 08-01-04**: Implement multi-tender payment Reactive Form with cash and wallet split validation.
5. **Task 08-01-05**: Implement `ActiveDraftsDrawerComponent` listing open terminal drafts.
6. **Task 08-01-06**: Connect complete sale mutation and auto-print thermal receipt integration.
7. **Task 08-01-07**: Implement Sales Draft session restoration handler via `SessionRestorationService` to recover active drafts post-re-authentication without duplication.

---

## J. Acceptance Criteria

- Cashier can scan multiple items rapidly; duplicate items aggregate quantity accurately on the same line.
- Saving draft persists to database without deducting inventory.
- Total calculation strictly enforces zero sales tax.
- Checkout completes atomically and prints strictly the 9-field simple receipt.
- Customer balance remains 100% untouched by invoice remaining amounts (Decision 08).
- Locking the register (Auto Lock or `Ctrl + L`) preserves the active draft; re-authenticating reloads the draft with all items, quantities, and prices intact.
