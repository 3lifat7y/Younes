# Screen Implementation Plan: Purchase Cancellation & Stock Reversal Modal
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/15-PURCHASES/SCREENS/PURCHASE-CANCEL-MODAL.md`  
**Module:** Purchases & Receiving (`15-PURCHASES`)  
**Screen Name:** Purchase Invoice Cancellation & Stock Reversal Modal  
**Route:** Modal Overlay on `/purchases` and `/purchases/:id`  
**Author:** Senior Frontend Architect & Inventory Specialist  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Purchase Cancellation Modal (`PurchaseCancelModalComponent` — `purchase-cancel-modal.component.ts`)
- **Module:** Purchases
- **Purpose**: Strictly enforces **Decisions 06 and 09**. Enables authenticated operators to cancel a finalized `Received` purchase invoice, reversing the received stock atomically from physical inventory while preventing negative inventory balances. Captures an immutable operational cancellation reason.
- **Route**: Modal dialog launched from Purchases List or Purchase Details screen.
- **User Roles**: Authenticated POS Operator (System role `Admin` via `[Authorize(Roles = "Admin")]`).
- **Requirement References**: `REQ-PUR-05`, `REQ-PUR-06`, `DEC-06`, `DEC-09`, `DEC-11`, `DEC-12`.

---

## B. Screen Structure

```text
+-------------------------------------------------------------------------+
| [MODAL HEADER - CRITICAL DANGER]                                        |
| - Icon: 🚫 علامة إلغاء حمراء                                            |
| - Title: إلغاء فاتورة مشتريات مستلمة وعكس المخزون (DEC-06)              |
| - Close Button: [X]                                                     |
+-------------------------------------------------------------------------+
| [INVENTORY REVERSAL WARNING & INVARIANTS PANEL]                         |
|                                                                         |
|  رقم الفاتورة المراد إلغاؤها: PI-2026-0091                              |
|  المورد: شركة الأمل لتوريد العطور                                       |
|  إجمالي البضاعة المستلمة: 70 عبوة                                       |
|                                                                         |
|  +-------------------------------------------------------------------+  |
|  | [!] تحذير أمني ومخزني صارم (DEC-06 & DEC-09):                     |  |
|  | 1. هذه العملية تتطلب جلسة نظام نشطة ومصادق عليها (Admin Claim).     |  |
|  | 2. عند التأكيد، سيقوم النظام بعكس وخصم كميات البضاعة المستلمة من  |  |
|  |    المخزون الفعلي ذرياً.                                          |  |
|  | 3. إذا تم بيع جزء من هذه العطور في نقطة البيع وكان الرصيد المتوفر |  |
|  |    حالياً أقل من الكمية المستلمة، سيرفض النظام الإلغاء فوراً لمنع |  |
|  |    المخزون السالب (Negative Inventory Prohibited).                |  |
|  +-------------------------------------------------------------------+  |
+-------------------------------------------------------------------------+
| [CANCELLATION REASON FORM]                                              |
|                                                                         |
|  سبب ومبرر إلغاء الفاتورة (Cancellation Reason) * (إلزامي للتدقيق):     |
|  [ تم توريد دفعة معيبة وتم إرجاع البضاعة بالكامل للمورد...             ] |
|                                                                         |
|  [ ] أقر بمسؤولية عكس وإلغاء الكميات المستلمة من المخزون.               |
|                                                                         |
|  [ تراجع وإلغاء ]         [ 🚫 تأكيد الإلغاء وعكس المخزون (Confirm) ]   |
+-------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Modal Surface**: Muted Purple background (`#30213D`), Purple Border (`#453157`), rounded $16\text{ px}$.
- **Warning Container**: Deep Red background (`#7F1D1D`/40) with Bright Red border (`#EF4444`), text Light Red (`#FCA5A5`).
- **Confirm Button**: Deep Red background (`#DC2626`) with White text (`#FFFFFF`), hover `#B91C1C`. Disabled until acknowledgment box is checked and reason is provided.

---

## D. User Interactions

1. **Review Reversal Impact**: Reads invoice number, supplier, and received quantities to be deducted.
2. **Entering Cancellation Reason**: Types an audit explanation ($\le 250$ chars).
3. **Checking Acknowledgment Box**: Unlocks confirmation button.
4. **Submitting Action**: Calls `POST /api/v1/purchases/{id}/cancel`.
5. **Success Handling**:
   - Closes modal.
   - Updates invoice status to `Cancelled`.
   - Invalidates physical inventory query cache (`/api/v1/inventory`).
   - Displays toast: "تم إلغاء فاتورة المشتريات وعكس الكميات من المخزون بنجاح".
6. **Negative Stock Rejection Handling**:
   - If backend detects that reversing stock would cause available quantity to become negative, returns **400 Bad Request**: `"Cannot cancel purchase invoice because product '{productName}' would have negative inventory ({currentQty} - {receivedQty} < 0)."`
   - UI catches this error and presents a prominent modal alert explaining that units have already been sold.

---

## E. Data Requirements

### API Contract:
- **HTTP Method**: `POST`
- **Endpoint**: `/api/v1/purchases/{id}/cancel`
- **Authorization**: `[Authorize(Roles = "Admin")]`
- **Request Body (`CancelPurchaseRequest`)**:
  ```json
  {
    "cancellationReason": "تم توريد دفعة معيبة وتم إرجاع البضاعة بالكامل للمورد"
  }
  ```
- **Response Body (`PurchaseInvoiceDto`)**: Updated invoice with Status `Cancelled`, `cancelledAtUtc`, and `cancellationReason`.

---

## F. Validation & Access Enforcement (Decisions 06 & 09)

- **Authentication Guard**: Functional `authGuard` verifies `AuthService.isAuthenticated()`. Unauthenticated users are redirected to `/login`.
- **System Role Claim**: API endpoint is guarded by `[Authorize(Roles = "Admin")]`, which is held by all authenticated System PIN sessions.
- **Mandatory Reason Rule**: `cancellationReason` cannot be blank.
- **Non-Negative Stock Rule**: Enforced by backend atomic transaction; handled cleanly by UI error parser.

---

## G. Screen States

1. **Initial**: Form open, submit button disabled until reason entered and box checked.
2. **Submitting**: Spinner on red button: "جاري التحقق من المخزون وعكس الكميات...".
3. **Success**: Toast confirmation; invoice status refreshed.
4. **Rejection (Negative Stock Error)**: Red alert banner explaining the exact deficit.

---

## H. Dependencies

- **Components**: `<app-modal>`, `<app-button>`, `<app-input>`.
- **Services**: `PurchasesService`, `InventoryService`.

---

## I. Implementation Tasks

1. **Task 15-04-01**: Build `PurchaseCancelModalComponent` (`purchase-cancel-modal.component.ts`) with Reactive Form and acknowledgment checkbox.
2. **Task 15-04-02**: Integrate `POST /api/v1/purchases/{id}/cancel` via `PurchasesService`.
3. **Task 15-04-03**: Handle 400 Bad Request negative inventory error responses with tailored Arabic explanations.

---

## J. Acceptance Criteria

- Restricted strictly to authenticated sessions holding the `Admin` system role (Decision 09).
- Mandatory reason is required before submission.
- Reverses stock atomically without allowing negative inventory (Decision 06).
- Negative stock rejection renders clear, helpful diagnostic feedback.
