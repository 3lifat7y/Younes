# Screen Implementation Plan: Products List Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/10-PRODUCTS/SCREENS/PRODUCTS-LIST-SCREEN.md`  
**Module:** Products Catalog (`10-PRODUCTS`)  
**Screen Name:** Product Catalog Management  
**Route:** `/products`  
**Author:** Senior Frontend Architect & Catalog Specialist  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Products List Screen (`ProductsListComponent` — `products-list.component.ts`)
- **Module**: Products Catalog
- **Purpose**: Displays the central master catalog of perfumes and cosmetics. Provides real-time name search, dynamic category and supplier dropdown filtering, commercial pricing review (Selling Price vs Default Purchase Price), barcode assignment indicators, and row-level actions (Edit, View Details, Print Label, Soft-Delete).
- **Route**: `/products`
- **User Roles**: Authenticated POS Operator (System role `Admin`).
- **Requirement References**: `REQ-PRD-01`, `REQ-PRD-05`, `REQ-PRD-10`, `DEC-01`, `DEC-02`, `DEC-12`.

---

## B. Screen Structure

```text
+-----------------------------------------------------------------------------------------+
| [PRODUCTS HEADER]                                                                       |
| - Title: دليل المنتجات والعطور (Product Catalog)                                        |
| - Subtitle: إدارة بيانات العطور ومستحضرات التجميل وتوليد وطباعة الباركود                 |
| - Header Action: [+ إضافة منتج جديد (Create Product)]                                   |
+-----------------------------------------------------------------------------------------+
| [SEARCH & MULTI-CRITERIA FILTER BAR]                                                    |
|  [ 🔍 بحث باسم المنتج أو الباركود... ]  [ التصنيف: كل التصنيفات v ] [ المورد: كل الموردين v]|
+-----------------------------------------------------------------------------------------+
| [PRODUCTS DATA TABLE]                                                                   |
| +-------------------------------------------------------------------------------------+ |
| | # | اسم المنتج          | التصنيف | المورد    |سعر الشراء الافتراضي| سعر البيع|الباركود|إجراءات | |
| |---+---------------------+---------+-----------+--------------------+----------+--------+--------| |
| | 1 | عطر رويال عود 100مل | عطور    | شركة الأمل| 550.00 ج.م         | 850.00ج.م| 100001 |[👁][✏️][🏷️]| |
| | 2 | مسك الختام 50مل     | زيوت    | شركة النور| 280.00 ج.م         | 450.00ج.م| 100002 |[👁][✏️][🏷️]| |
| | 3 | سيروم للشعر         | تجميل   | العالمية  | 150.00 ج.م         | 250.00ج.م| [توليد]|[👁][✏️][+] | |
| +-------------------------------------------------------------------------------------+ |
| [PAGINATION: صفحة 1 من 15]                                                              |
+-----------------------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Create Product Button**: Golden Yellow (`#F2BE45`) with Dark Purple text (`#1C1426`).
- **Table Design**: Dark Purple surface (`#1C1426`), header in Muted Purple (`#30213D`), Warm Gold row hover.
- **Selling Price Column**: Highlighted in Off White (`#F4EFF8`) bold.
- **Barcode Badge**:
  - Assigned: Monospace font pill with warm gold border (`border-[#D99B32] text-[#F4EFF8]`).
  - Unassigned: Small amber button "[+ توليد باركود]".

---

## D. User Interactions

1. **Search Input**: Typeahead filtering by product name.
2. **Category / Supplier Filter**: Dropdowns dynamically populated via `GET /api/v1/categories/lookup` and `GET /api/v1/suppliers/lookup`.
3. **Generate Barcode Button**: Calls `POST /api/v1/products/{id}/barcode`, assigns next sequential number, and updates row.
4. **Print Label Button (`[🏷️]`)**: Opens the Barcode Thermal Label Print Modal.
5. **Edit Button (`[✏️]`)**: Opens Edit Product Modal / navigates to `/products/:id/edit`.
6. **Soft-Delete Action**: Admin confirmation dialog: "هل أنت متأكد من حذف هذا المنتج؟ لن تتمكن من بيعه مجدداً". Calls `DELETE /api/v1/products/{id}`.

---

## E. Data Requirements

### API Contract:
- **Query Endpoint**: `GET /api/v1/products`
- Parameters: `searchTerm` (string), `categoryId` (int?), `supplierId` (int?).
- Response (`IReadOnlyList<ProductDto>`):
  ```json
  [
    {
      "id": 14,
      "name": "عطر رويال عود 100مل",
      "categoryId": 2,
      "categoryName": "عطور شرقية",
      "supplierId": 5,
      "supplierName": "شركة الأمل للعطور",
      "defaultPurchasePrice": 550.00,
      "sellingPrice": 850.00,
      "barcodeNumber": "100001",
      "createdAtUtc": "2026-11-05T01:30:00Z"
    }
  ]
  ```

---

## F. Validation & Invariants

- **Isolated Product Creation Rule (DEC-11)**: Does not display or attempt to edit inventory quantities from this screen.
- **Sequential Barcode Rule (DEC-03)**: Barcode numbers display strictly sequential strings (`100001`...).

---

## G. Screen States

1. **Loading**: Skeleton table placeholder.
2. **Success**: Catalog rows populated.
3. **Empty**: "لم يتم العثور على منتجات مطابقة — اضغط إضافة منتج لإدراج أول عطر في الدليل".
4. **Delete Success**: Row disappears; toast confirms "تم حذف المنتج بنجاح".

---

## H. Dependencies

- **Components**: `<app-data-table>`, `<app-button>`, `<app-input>`, `<app-select>`, `<app-badge>`.
- **Modals**: `<app-barcode-label-print-modal>`, `<app-product-create>`.
- **Services**: `ProductsService`, `CategoriesService`, `SuppliersService`.

---

## I. Implementation Tasks

1. **Task 10-01-01**: Build `ProductsListComponent` (`products-list.component.ts`) with filter dropdowns and Signals.
2. **Task 10-01-02**: Integrate dynamic lookup services (`CategoriesService`, `SuppliersService`).
3. **Task 10-01-03**: Implement row actions (Details, Edit, Print Label, Soft Delete).

---

## J. Acceptance Criteria

- Products list displays active catalog with correct commercial prices.
- Dynamic dropdown filters update results instantly.
- Soft-delete removes product from list and refreshes query cache.
