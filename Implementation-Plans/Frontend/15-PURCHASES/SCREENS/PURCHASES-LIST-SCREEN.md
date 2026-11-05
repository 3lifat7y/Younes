# Screen Implementation Plan: Purchases List Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/15-PURCHASES/SCREENS/PURCHASES-LIST-SCREEN.md`  
**Module:** Purchases & Receiving (`15-PURCHASES`)  
**Screen Name:** Supplier Purchase Invoices List  
**Route:** `/purchases`  
**Author:** Senior Frontend Architect & Inventory Specialist  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Purchases List Screen (`PurchasesListComponent` — `purchases-list.component.ts`)
- **Module:** Purchases
- **Purpose**: Displays the complete ledger of supplier purchase invoices. Enables filtering across suppliers, globally unique invoice numbers, date ranges, and invoice statuses (`Draft`, `Received`, `Cancelled`). Houses contextual row actions governed by user roles and invoice statuses per **Decisions 05, 06, and 09**.
- **Route**: `/purchases`
- **User Roles**: Authenticated POS Operators (All authenticated sessions hold the system role `Admin`).
- **Requirement References**: `REQ-PUR-01`, `REQ-PUR-04`, `REQ-PUR-05`, `REQ-PUR-06`, `DEC-05`, `DEC-06`, `DEC-09`, `DEC-11`, `DEC-12`.

---

## B. Screen Structure

```text
+-----------------------------------------------------------------------------------------+
| [PURCHASES HEADER]                                                                      |
| - Title: فواتير المشتريات والتوريد (Purchase Invoices)                                  |
| - Subtitle: تسجيل فواتير الموردين وتأكيد استلام البضائع وإدارة المخزون                 |
| - Action: [+ تسجيل فاتورة مشتريات جديدة (New Purchase Invoice)]                         |
+-----------------------------------------------------------------------------------------+
| [MULTI-CRITERIA FILTER BAR]                                                             |
|  [ 🔍 رقم الفاتورة... ]  [ المورد: كل الموردين v ]  [ الحالة: الكل / مسودة / مستلمة / ملغاة v]|
|  [ من تاريخ: 2026-11-01 ]  [ إلى تاريخ: 2026-11-05 ]  [ تطبيق الفلتر ]                  |
+-----------------------------------------------------------------------------------------+
| [PURCHASE INVOICES DATA TABLE]                                                          |
| +-------------------------------------------------------------------------------------+ |
| | رقم الفاتورة | المورد    | تاريخ الفاتورة | إجمالي الفاتورة | عدد البنود | الحالة | إجراءات | |
| |--------------+-----------+----------------+-----------------+------------+--------+---------| |
| | PI-2026-0091 | الأمل     | 04/11/2026     | 18,500.00 ج.م   | 12 صنفاً   |[مسودة] |[✏️][📦][🗑️]| |
| | PI-2026-0084 | النور     | 01/11/2026     | 32,400.00 ج.م   | 25 صنفاً   |[مستلمة]|[👁][✏️*][🚫*]| |
| | PI-2026-0072 | العالمية  | 25/10/2026     | 12,000.00 ج.م   | 8 أصناف    |[ملغاة] |[👁]     | |
| +-------------------------------------------------------------------------------------+ |
| (* إجراءات التعديل والإلغاء للفواتير المستلمة متاحة للمستخدمين المصادق عليهم - DEC-09)  |
| [PAGINATION: صفحة 1 من 10]                                                              |
+-----------------------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Table Design**: Dark Purple surface (`#1C1426`), Muted Purple header (`#30213D`), Purple Border (`#453157`).
- **Status Badges**:
  - `Draft`: Amber badge (`#78350F` / `#FCD34D`).
  - `Received`: Green badge (`#14532D` / `#4ADE80`).
  - `Cancelled`: Red badge (`#7F1D1D` / `#FCA5A5`).
- **Row Action Icons**:
  - Confirm Receiving (`[📦]`): Warm Gold (`#F2BE45`).
  - Cancel (`[🚫]`): Red outline (`text-[#EF4444]`).

---

## D. User Interactions & Action Rules

### Actions by Invoice Status:
1. **If Status is `Draft`**:
   - `[✏️] تعديل المسودة`: Navigates to `/purchases/:id/edit`.
   - `[📦] تأكيد الاستلام`: Calls `POST /api/v1/purchases/{id}/confirm-receiving`, initializing or incrementing physical stock (Decision 11).
   - `[🗑️] حذف المسودة`: Calls `DELETE /api/v1/purchases/{id}` (permitted for drafts per Decision 06).
2. **If Status is `Received`**:
   - `[👁] عرض التفاصيل`: Navigates to `/purchases/:id`.
   - `[✏️] تعديل`: Available for authenticated operators (holding `Admin` role) per Decision 09.
   - `[🚫] إلغاء الفاتورة`: Opens `PurchaseCancelModal` (Decision 06 & 09).
   - `[🗑️] حذف`: **Disabled / Prohibited**. (Decision 06: Received purchases cannot be deleted).
3. **If Status is `Cancelled`**:
   - `[👁] عرض التفاصيل`: View-only mode.

---

## E. Data Requirements

### API Contract:
- **HTTP Method**: `GET`
- **Endpoint**: `/api/v1/purchases`
- **Query Parameters**: `supplierId`, `invoiceNumber`, `fromDate`, `toDate`, `status`.
- **Response Body (`IReadOnlyList<PurchaseInvoiceSummaryDto>`)**:
  ```json
  [
    {
      "id": 91,
      "invoiceNumber": "PI-2026-0091",
      "supplierId": 5,
      "supplierName": "شركة الأمل للعطور",
      "invoiceDate": "2026-11-04T00:00:00Z",
      "totalAmount": 18500.00,
      "status": "Draft",
      "totalItemsCount": 12,
      "createdAtUtc": "2026-11-04T12:00:00Z"
    }
  ]
  ```

---

## F. Validation & Access Enforcement

- **Decision 06 Enforcement**: Calling `DELETE /api/v1/purchases/{id}` on a received invoice returns 400 Bad Request. The UI prevents this by hiding or disabling delete on received rows and pointing to cancel.
- **Decision 09 Enforcement**: Edit and cancel actions require authentication (`401 Unauthorized` if unauthenticated). Because all authenticated sessions hold the system role `Admin`, all authenticated users have access to these actions.

---

## G. Screen States

1. **Loading**: Skeleton data table.
2. **Success**: Invoices populated with correct status badges.
3. **Empty**: "لم يتم العثور على فواتير مشتريات — اضغط تسجيل فاتورة جديدة".
4. **Error**: Red alert banner with retry button.

---

## H. Dependencies

- **Components**: `<app-data-table>`, `<app-button>`, `<app-badge>`, `<app-input>`, `<app-select>`.
- **Modals**: `<app-purchase-cancel-modal>`.
- **Services**: `PurchasesService`, `SuppliersService`, `InventoryService`.

---

## I. Implementation Tasks

1. **Task 15-01-01**: Build `PurchasesListComponent` (`purchases-list.component.ts`) with multi-criteria filter bar using Signals.
2. **Task 15-01-02**: Implement contextual row actions based on status.
3. **Task 15-01-03**: Integrate confirm receiving method and stock refresh via `PurchasesService`.

---

## J. Acceptance Criteria

- Filters function smoothly across supplier, status, date, and invoice number.
- Drafts can be deleted cleanly.
- Received invoices cannot be deleted, exposing cancel to authenticated operators.
- Confirm receiving transitions invoice to `Received` and updates inventory.
