# Screen Implementation Plan: Create / Edit Purchase Draft Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/15-PURCHASES/SCREENS/PURCHASE-CREATE-EDIT-DRAFT-SCREEN.md`  
**Module:** Purchases & Receiving (`15-PURCHASES`)  
**Screen Name:** Create / Edit Purchase Draft Invoice  
**Route:** `/purchases/create`, `/purchases/:id/edit`  
**Author:** Senior Frontend Architect & Inventory Specialist  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Create / Edit Purchase Draft Screen (`PurchaseCreateEditDraftComponent` — `purchase-create-edit-draft.component.ts`)
- **Module:** Purchases
- **Purpose**: Facilitates recording supplier purchase invoices with globally unique invoice numbers (**Decision 05**). Operators can select suppliers from dynamic lookups, scan or search existing products to populate line items, input actual purchase unit costs (frozen per **REQ-PUR-03**), save the invoice as a Draft, or immediately confirm goods receiving to initialize or increment physical inventory (**Decision 11**).
- **Route**: `/purchases/create`, `/purchases/:id/edit`
- **User Roles**: Authenticated POS Operators (All authenticated sessions hold the system role `Admin`).
- **Requirement References**: `REQ-PUR-01`, `REQ-PUR-02`, `REQ-PUR-03`, `DEC-05`, `DEC-09`, `DEC-11`, `DEC-12`.

---

## B. Screen Structure

```text
+-----------------------------------------------------------------------------------------+
| [PURCHASE DRAFT HEADER]                                                                 |
| - Back Link: [<- العودة إلى قائمة المشتريات]                                            |
| - Title: تسجيل فاتورة مشتريات وتوريد بضاعة جديدة                                       |
+-----------------------------------------------------------------------------------------+
| [INVOICE HEADER METADATA CARD]                                                          |
|                                                                                         |
|  رقم فاتورة المورد (Supplier Invoice Number) * (فريد على مستوى النظام بالكامل - DEC-05) |
|  [ PI-2026-0091                                                                       ] |
|                                                                                         |
|  المورد (Supplier) *                      تاريخ الفاتورة (Invoice Date) *               |
|  [ شركة الأمل لتوريد العطور         v ]   [ 2026-11-04 (DatePicker)                 ]  |
+-----------------------------------------------------------------------------------------+
| [LINE ITEMS ENTRY & SCANNER BAR]                                                        |
|  [ ||||| امسح باركود العطر لإضافته فوراً للبنود... (F5) ]  [ 🔍 أو اختر من الدليل v ]  |
+-----------------------------------------------------------------------------------------+
| [PURCHASE LINE ITEMS TABLE]                                                             |
| +-------------------------------------------------------------------------------------+ |
| | # | اسم المنتج          | الكمية الموردة | سعر الشراء الفعلي للوحدة | إجمالي البند  | حذف| |
| |---+---------------------+----------------+--------------------------+---------------+----| |
| | 1 | عطر رويال عود 100مل | [ 20 ] عبوة    | [ 520.00 ] ج.م           | 10,400.00 ج.م | [X]| |
| | 2 | مسك الختام 50مل     | [ 50 ] عبوة    | [ 260.00 ] ج.م           | 13,000.00 ج.م | [X]| |
| +-------------------------------------------------------------------------------------+ |
+-----------------------------------------------------------------------------------------+
| [FINANCIAL SUMMARY & ACTIONS]                                                           |
|                                                                                         |
|  إجمالي قيمة الفاتورة: 23,400.00 ج.م   |   عدد البنود: 2 أصناف (70 عبوة إجمالية)         |
|                                                                                         |
|  [ إلغاء المسودة ]   [ حفظ كمسودة فقط (Save Draft) ]   [ 📦 تأكيد الاستلام الفعلي للمخزن ]|
+-----------------------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Cards & Surfaces**: Muted Purple (`#30213D`), Purple Border (`#453157`), rounded $16\text{ px}$.
- **Scanner Input**: Dedicated Barcode Scanner bar with Warm Gold glow ring on focus.
- **Confirm Receiving Button**: Golden Yellow (`#F2BE45`) with Dark Purple bold text (`#1C1426`), size `lg`.
- **Save Draft Button**: Muted Amber background (`#78350F`) with Light Gold text (`#FCD34D`).

---

## D. User Interactions

1. **Entering Invoice Number**: Operator inputs supplier invoice number string.
2. **Scanning Product Flacon**: Scanner emits Code 128 barcode. Barcode lookup query retrieves product ID and pre-populates default purchase price; appends line item with quantity $1$.
3. **Editing Actual Purchase Price**: Operator overrides price if current invoice cost differs from default. This frozen price is saved permanently to this line item (REQ-PUR-03).
4. **Save Draft**: Submits `POST /api/v1/purchases`. Saves invoice in `Draft` status without modifying inventory.
5. **Confirm Receiving**: Submits invoice and immediately triggers `POST /api/v1/purchases/{id}/confirm-receiving`, initializing or incrementing physical stock.

---

## E. Data Requirements

### API Contracts:
1. **Create Purchase Invoice**: `POST /api/v1/purchases`
   - Request Body:
     ```json
     {
       "invoiceNumber": "PI-2026-0091",
       "supplierId": 5,
       "invoiceDate": "2026-11-04T00:00:00Z",
       "items": [
         { "productId": 4, "quantity": 20, "actualPurchasePricePerUnit": 520.00 },
         { "productId": 7, "quantity": 50, "actualPurchasePricePerUnit": 260.00 }
       ]
     }
     ```
   - Response (`PurchaseInvoiceDto`): Created invoice record with Status `Draft`.
2. **Confirm Receiving**: `POST /api/v1/purchases/{id}/confirm-receiving`
   - Response (`PurchaseInvoiceDto`): Transitioned to `Received`.

---

## F. Validation & Business Invariants

- **Global Invoice Number Uniqueness (DEC-05)**: `invoiceNumber` is unique across all suppliers. If duplicate, backend returns 409 Conflict: "A purchase invoice with this number already exists."
- **Line Item Rules**:
  - `quantity`: Must be $> 0$.
  - `actualPurchasePricePerUnit`: Must be $> 0.00$.
  - `items`: Cannot be empty. At least one line item is required.
- **Stock Initialization Invariant (DEC-11)**: First confirmed receiving initializes inventory records for products that previously returned 404 in stock lookups.

---

## G. Screen States

1. **Initial**: Empty draft form with today's date preselected.
2. **Scanning / Adding**: Rows append smoothly with focus shifting to quantity input.
3. **Submitting (Save Draft)**: Button shows spinner: "جاري حفظ المسودة...".
4. **Submitting (Confirm Receiving)**: Button shows spinner: "جاري تأكيد الاستلام وتحديث المخزون...".
5. **Conflict Error (409)**: "رقم فاتورة المشتريات مسجل مسبقاً في النظام — أرقام فواتير المشتريات فريدة عالمياً (DEC-05)".

---

## H. Dependencies

- **Components**: `<app-data-table>`, `<app-button>`, `<app-input>`, `<app-select>`.
- **Services**: `PurchasesService`, `BarcodeScannerService`, `ProductsService`, `SuppliersService`.

---

## I. Implementation Tasks

1. **Task 15-02-01**: Build `PurchaseCreateEditDraftComponent` (`purchase-create-edit-draft.component.ts`) with dynamic line item FormArray.
2. **Task 15-02-02**: Integrate `BarcodeScannerService` for purchase line intake outside NgZone.
3. **Task 15-02-03**: Implement actual purchase price override with line total recalculations.
4. **Task 15-02-04**: Connect create purchase method and confirm receiving chain via `PurchasesService`.

---

## J. Acceptance Criteria

- Enforces globally unique invoice numbers with 409 conflict handling.
- Barcode scanner correctly looks up existing catalog products and appends lines.
- Confirm receiving increments or initializes physical inventory records (Decision 11).
- Actual purchase price is captured and frozen in the line item snapshot.
