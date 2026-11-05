# Screen Implementation Plan: Barcode Replacement Confirmation Modal
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/10-PRODUCTS/SCREENS/BARCODE-REPLACEMENT-CONFIRMATION-MODAL.md`  
**Module:** Products Catalog (`10-PRODUCTS`)  
**Screen Name:** Barcode Replacement & Archive Confirmation Modal  
**Route:** Modal Overlay on `/products/:id`  
**Author:** Senior Frontend Architect & Barcode Specialist  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Barcode Replacement Confirmation Modal (`BarcodeReplacementConfirmationModalComponent` — `barcode-replacement-confirmation-modal.component.ts`)
- **Module**: Products Catalog / Barcode Engine
- **Purpose**: Protects historical barcode integrity by enforcing explicit confirmation before replacing an active barcode. Permanently archives the previous barcode to `BarcodeHistories` and permanently prevents the retired number from ever being reused across any product or table, fulfilling **Decisions 03 and 10**.
- **Route**: Modal dialog launched when user triggers barcode generation on a product with an existing barcode.
- **User Roles**: Single system role `Admin` assigned to all authenticated sessions.
- **Requirement References**: `REQ-PRD-06`, `REQ-PRD-09`, `DEC-02`, `DEC-03`, `DEC-10`, `DEC-12`.

---

## B. Screen Structure

```text
+-------------------------------------------------------------------------+
| [MODAL HEADER - WARNING]                                                |
| - Icon: ⚠️ مثلث تحذير باللون البرتقالي / الذهبي                         |
| - Title: تأكيد استبدال وأرشفة باركود المنتج                             |
| - Close Button: [X]                                                     |
+-------------------------------------------------------------------------+
| [WARNING & INVARIANT EXPLANATION]                                       |
|                                                                         |
|  المنتج: عطر رويال عود 100مل                                            |
|  الباركود الحالي النشط: [ 100001 ]                                      |
|                                                                         |
|  +-------------------------------------------------------------------+  |
|  | [!] تحذير أمني وقاعدة نظام صارمة (DEC-10):                        |  |
|  | عند تأكيد الاستبدال:                                              |  |
|  | 1. سيتم حجز رقم باركود تسلسلي جديد فوراً (مثلاً: 100045).          |  |
|  | 2. سيتم نقل الرمز الحالي (100001) نهائياً إلى سجل الأرشيف التاريخي  |  |
|  |    (BarcodeHistories).                                            |  |
|  | 3. الرمز المؤرشف يظل محجوزاً في جدول الحجوزات الدائمة ولن يُعاد    |  |
|  |    استخدامه إطلاقاً لأي منتج آخر في النظام.                       |  |
|  +-------------------------------------------------------------------+  |
+-------------------------------------------------------------------------+
| [REPLACEMENT DETAILS FORM]                                              |
|                                                                         |
|  سبب استبدال الباركود (Replacement Reason - اختياري):                   |
|  [ تلف الملصقات القديمة / تغيير العبوة التجارية...                    ] |
|                                                                         |
|  [ ] أقر بأنني على علم بأن الباركود الحالي سيتم إيقافه نهائياً.         |
|                                                                         |
|  [ تراجع وإلغاء ]              [ 🔄 تأكيد استبدال وحجز باركود جديد ]   |
+-------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Modal Surface**: Muted Purple background (`#30213D`), Purple Border (`#453157`), rounded $16\text{ px}$.
- **Warning Alert Container**: Deep Amber background (`#78350F`/40) with Warm Amber border (`#F59E0B`), text Light Gold (`#FCD34D`).
- **Old Barcode Badge**: Strikethrough monospace font in Light Red (`#FCA5A5`) indicating retirement.
- **Confirm Button**: Golden Yellow (`#F2BE45`) with Dark Purple text (`#1C1426`). Disabled until user checks confirmation box.

---

## D. User Interactions

1. **Viewing Details**: Reads current barcode number and replacement warning.
2. **Entering Reason**: Types an optional operational explanation for the audit trail.
3. **Checking Confirmation Box**: Unlocks the confirmation button.
4. **Submitting Action**: Calls `POST /api/v1/products/{id}/barcode` with `confirmReplacement: true` and `replacementReason`.
5. **Success Handling**:
   - Closes modal.
   - Refreshes product details view with the new sequential barcode number.
   - Prompts cashier to print new barcode labels immediately.

---

## E. Data Requirements

### API Contract:
- **HTTP Method**: `POST`
- **Endpoint**: `/api/v1/products/{id}/barcode`
- **Request Body (`GenerateBarcodeRequest`)**:
  ```json
  {
    "confirmReplacement": true,
    "replacementReason": "تلف الملصقات القديمة وتغيير تصميم العبوة"
  }
  ```
- **Response Body (`BarcodeDto`)**:
  ```json
  {
    "id": 84,
    "productId": 14,
    "barcodeNumber": "100045",
    "barcodeFormat": "CODE_128",
    "createdAtUtc": "2026-11-05T14:40:00Z"
  }
  ```

---

## F. Validation & Invariants (Decisions 03 & 10)

- **Backend Enforcement**: If `confirmReplacement` is false or omitted on a product that already has an active barcode, the backend strictly rejects with 400 Bad Request: "Product already has an active barcode. Confirm replacement to generate a new one."
- **Permanent Reservation Invariant (DEC-10)**: The old barcode number remains permanently recorded in `BarcodeReservations` with `Status = 'Historical'`, guaranteeing it can never be reassigned.

---

## G. Screen States

1. **Initial**: Form open, confirm button disabled until checkbox is checked.
2. **Submitting**: Spinner on confirm button: "جاري أرشفة الرمز القديم وحجز الرمز الجديد...".
3. **Success**: Toast: "تم استبدال الباركود بنجاح. الباركود الجديد: 100045".
4. **Error**: Alert displaying server error details.

---

## H. Dependencies

- **Components**: `<app-modal>`, `<app-button>`, `<app-input>`.
- **Services**: `ProductsService`.

---

## I. Implementation Tasks

1. **Task 10-06-01**: Build `BarcodeReplacementConfirmationModalComponent` (`barcode-replacement-confirmation-modal.component.ts`) with warning panel and acknowledgment checkbox.
2. **Task 10-06-02**: Connect service method calling `POST /api/v1/products/{id}/barcode` with `confirmReplacement: true`.
3. **Task 10-06-03**: Trigger automatic prompt to open Label Print Modal with new barcode.

---

## J. Acceptance Criteria

- Modal displays warning detailing historical archiving rules.
- Confirm button requires explicit user acknowledgment before activation.
- Mutation sends `confirmReplacement: true` and successfully receives new sequential barcode.
- Old barcode is archived without system errors.
