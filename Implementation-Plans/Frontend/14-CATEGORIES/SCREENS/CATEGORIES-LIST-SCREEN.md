# Screen Implementation Plan: Categories List Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/14-CATEGORIES/SCREENS/CATEGORIES-LIST-SCREEN.md`  
**Module:** Categories Master Data (`14-CATEGORIES`)  
**Screen Name:** Product Categories Management  
**Route:** `/categories`  
**Author:** Senior Frontend Architect & Catalog Specialist  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Categories List Screen (`CategoriesListComponent` — `categories-list.component.ts`)
- **Module:** Categories
- **Purpose**: Displays the complete list of product categories in Younes Perfumes & Cosmetics. Enables search by category name, creation of new categories, editing of descriptions, and safe soft-deletion.
- **Route**: `/categories`
- **User Roles**: Authenticated POS Operator (System role `Admin`).
- **Requirement References**: `REQ-CAT-01`, `DEC-12`.

---

## B. Screen Structure

```text
+-----------------------------------------------------------------------------------------+
| [CATEGORIES HEADER]                                                                     |
| - Title: تصنيفات المنتجات والعطور (Product Categories)                                  |
| - Subtitle: إدارة تصنيفات العطور ومستحضرات التجميل لتنظيم الدليل والمخزون              |
| - Header Action: [+ إضافة تصنيف جديد (Create Category)]                                 |
+-----------------------------------------------------------------------------------------+
| [SEARCH BAR]                                                                            |
|  [ 🔍 بحث باسم التصنيف...                                                             ] |
+-----------------------------------------------------------------------------------------+
| [CATEGORIES DATA TABLE]                                                                 |
| +-------------------------------------------------------------------------------------+ |
| | # | اسم التصنيف          | الوصف والملاحظات                    | تاريخ الإضافة |إجراءات | |
| |---+----------------------+-------------------------------------+---------------+--------| |
| | 1 | عطور شرقية رجالية    | العطور التي تحتوي على دهن العود...  | 01/11/2026    |[✏️][🗑️] | |
| | 2 | عطور نسائية فرنسية   | العطور الزهرية والباردة             | 01/11/2026    |[✏️][🗑️] | |
| | 3 | مستحضرات العناية     | لوشنات وسيروم العناية بالبشرة       | 02/11/2026    |[✏️][🗑️] | |
| +-------------------------------------------------------------------------------------+ |
+-----------------------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Table Design**: Dark Purple surface (`#1C1426`), Muted Purple header (`#30213D`), Purple Border (`#453157`).
- **Create Button**: Golden Yellow (`#F2BE45`) with Dark Purple text (`#1C1426`).
- **Action Icons**: Edit (`#F4EFF8`), Delete (`#EF4444`).

---

## D. User Interactions

1. **Search**: Debounced real-time filter by category name.
2. **Create Action**: Opens `CategoryCreateEditModal`.
3. **Edit Action**: Opens modal prefilled with category name and description.
4. **Delete Action**: Confirmation dialog; calls `DELETE /api/v1/categories/{id}`.

---

## E. Data Requirements

### API Contract:
- **HTTP Method**: `GET`
- **Endpoint**: `/api/v1/categories`
- **Query Parameter**: `searchTerm` (string?)
- **Response Body (`IReadOnlyList<CategoryDto>`)**:
  ```json
  [
    {
      "id": 2,
      "name": "عطور شرقية رجالية",
      "description": "العطور التي تحتوي على دهن العود والمسك والعنبر",
      "createdAtUtc": "2026-11-01T10:00:00Z"
    }
  ]
  ```

---

## F. Validation & Invariants

- **Soft Delete Safety**: Deleted categories remain in database (`IsDeleted = true`), preserving referential integrity for existing catalog items.

---

## G. Screen States

1. **Loading**: Skeleton table placeholder.
2. **Success**: Categories list loaded.
3. **Empty**: "لا توجد تصنيفات مطابقة للبحث — اضغط إضافة تصنيف جديد".
4. **Delete Success**: Toast confirms "تم حذف التصنيف بنجاح".

---

## H. Dependencies

- **Components**: `<app-data-table>`, `<app-button>`, `<app-input>`.
- **Modal**: `<app-category-create-edit-modal>`.
- **Services**: `CategoriesService`.

---

## I. Implementation Tasks

1. **Task 14-01-01**: Build `CategoriesListComponent` (`categories-list.component.ts`) with search input using Signals.
2. **Task 14-01-02**: Integrate `CategoriesService` query and soft-delete method.
3. **Task 14-01-03**: Invalidate both categories list and dynamic lookups upon mutation.

---

## J. Acceptance Criteria

- Lists categories accurately with descriptions.
- Instant search filtering by name.
- Soft delete executes safely with immediate UI removal.
