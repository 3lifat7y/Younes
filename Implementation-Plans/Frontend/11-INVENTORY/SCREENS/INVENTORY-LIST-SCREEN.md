# Screen Implementation Plan: Inventory Multi-Criteria List Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/11-INVENTORY/SCREENS/INVENTORY-LIST-SCREEN.md`  
**Module:** Physical Inventory (`11-INVENTORY`)  
**Screen Name:** Inventory Stock Overview  
**Route:** `/inventory`  
**Author:** Senior Frontend Architect & Inventory Specialist  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Inventory List Screen (`InventoryListComponent` — `inventory-list.component.ts`)
- **Module**: Physical Inventory
- **Purpose**: Displays the central physical stock ledger of Younes Perfumes & Cosmetics. Provides multi-criteria querying across Barcode, Product Name, Category, and Supplier, real-time stock levels, low-stock threshold indicators, and last-updated timestamps. Unreceived products are excluded per **Decision 11**.
- **Route**: `/inventory`
- **User Roles**: Authenticated POS Operator (System role `Admin`).
- **Requirement References**: `REQ-INV-01`, `REQ-INV-02`, `DEC-11`, `DEC-12`.

---

## B. Screen Structure

```text
+-----------------------------------------------------------------------------------------+
| [INVENTORY HEADER]                                                                      |
| - Title: إدارة المخزون الفعلي (Physical Inventory)                                      |
| - Subtitle: متابعة الكميات المتوفرة في المتجر والمستودع والتنبيهات الفورية              |
+-----------------------------------------------------------------------------------------+
| [MULTI-CRITERIA FILTER BAR]                                                             |
|  [ ||||| امسح أو اكتب الباركود... ]  [ 🔍 اسم المنتج... ]                                |
|  [ التصنيف: كل التصنيفات       v ]   [ المورد: كل الموردين v ]   [ زر إعادة التعيين ]   |
+-----------------------------------------------------------------------------------------+
| [INVENTORY TOTALS SUMMARY BAR]                                                          |
|  إجمالي الأصناف المتوفرة بالمخزن: 142 صنفاً   |   إجمالي الوحدات الفعلية: 1,840 عبوة    |
+-----------------------------------------------------------------------------------------+
| [PHYSICAL STOCK DATA TABLE]                                                             |
| +-------------------------------------------------------------------------------------+ |
| | الباركود | اسم المنتج          | التصنيف | المورد    |سعر البيع |الكمية المتوفرة| الحالة|آخر تحديث | |
| |----------+---------------------+---------+-----------+----------+---------------+-------+----------| |
| | 100001   | عطر رويال عود 100مل | عطور    | شركة الأمل| 850.00ج.م| 18 عبوة       |[متوفر]| 05/11/26 | |
| | 100002   | مسك الختام 50مل     | زيوت    | شركة النور| 450.00ج.م| 3 عبوات       |[منخفض]| 05/11/26 | |
| | 100015   | دهن عود كمبودي      | عطور    | الأمل     | 1200.00ج | 0 عبوة        |[نافد] | 04/11/26 | |
| +-------------------------------------------------------------------------------------+ |
| [PAGINATION: صفحة 1 من 8]                                                               |
+-----------------------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Table Design**: Dark Purple surface (`#1C1426`), Muted Purple header (`#30213D`), Purple Border (`#453157`).
- **Stock Quantity Badges**:
  - In Stock ($> 5$): Green pill (`#14532D` / `#4ADE80`), bold number.
  - Low Stock ($1 - 5$): Amber pill (`#78350F` / `#FCD34D`), pulsing icon.
  - Out of Stock ($0$): Red pill (`#7F1D1D` / `#FCA5A5`).
- **Barcode Column**: Monospace font pill with warm gold border (`border-[#D99B32]`).

---

## D. User Interactions

1. **Hardware Barcode Scan**: Tapping scanner listener immediately filters table to that exact flacon's stock record.
2. **Text Search**: Real-time debounce filter by product name.
3. **Category / Supplier Filter**: Dropdown changes instantly refetch `GET /api/v1/inventory`.
4. **Row Click**: Navigates to `/inventory/:productId` for detailed stock movement explanation.

---

## E. Data Requirements

### API Contract:
- **HTTP Method**: `GET`
- **Endpoint**: `/api/v1/inventory`
- **Query Parameters**:
  - `barcode`: string?
  - `productName`: string?
  - `categoryId`: int?
  - `supplierId`: int?
- **Response Body (`IReadOnlyList<InventoryItemDto>`)**:
  ```json
  [
    {
      "id": 18,
      "productId": 4,
      "productName": "عطر رويال عود 100مل",
      "barcodeNumber": "100001",
      "categoryId": 2,
      "categoryName": "عطور شرقية",
      "supplierId": 5,
      "supplierName": "شركة الأمل للعطور",
      "sellingPrice": 850.00,
      "availableQuantity": 18,
      "lastUpdatedUtc": "2026-11-05T13:15:00Z"
    }
  ]
  ```

---

## F. Validation & Invariants

- **Exclusion of Unreceived Catalog Items (DEC-11)**: Backend guarantees that products which have not yet had a confirmed purchase receiving are NOT in `InventoryItems` and will not appear in this table.
- **Zero Negative Inventory**: Backend rowversion and conditional SQL updates ensure `availableQuantity >= 0`.

---

## G. Screen States

1. **Loading**: Skeleton data table.
2. **Success**: Physical inventory list populated.
3. **Empty**: "لم يتم العثور على أصناف مخزنية مطابقة للمحددات".
4. **Error**: Alert banner with retry button.

---

## H. Dependencies

- **Components**: `<app-data-table>`, `<app-input>`, `<app-select>`, `<app-badge>`.
- **Services**: `InventoryService`, `BarcodeScannerService`, `CategoriesService`, `SuppliersService`.

---

## I. Implementation Tasks

1. **Task 11-01-01**: Build `InventoryListComponent` (`inventory-list.component.ts`) with multi-criteria filter controls using Signals.
2. **Task 11-01-02**: Integrate `BarcodeScannerService` directly into the search input.
3. **Task 11-01-03**: Implement stock status badge thresholds (Normal, Low $\le 5$, Out $=0$).

---

## J. Acceptance Criteria

- Multi-criteria filter updates table smoothly.
- Barcode scanner input populates filter and displays stock instantly.
- Unreceived products do not clutter physical inventory (Decision 11).
- Out of stock and low stock items are visually emphasized with amber and red badges.
