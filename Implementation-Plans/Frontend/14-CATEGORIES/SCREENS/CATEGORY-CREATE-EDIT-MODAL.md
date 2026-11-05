# Screen Implementation Plan: Category Create / Edit Modal
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/14-CATEGORIES/SCREENS/CATEGORY-CREATE-EDIT-MODAL.md`  
**Module:** Categories Master Data (`14-CATEGORIES`)  
**Screen Name:** Create or Edit Category Modal  
**Route:** Modal Dialog on `/categories` and Product Form  
**Author:** Senior Frontend Architect & Catalog Specialist  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Category Create / Edit Modal (`CategoryCreateEditModalComponent` — `category-create-edit-modal.component.ts`)
- **Module:** Categories
- **Purpose**: Provides a focused modal dialog for creating a new product category or modifying an existing category's name and descriptive notes. Enforces category name uniqueness and updates dynamic lookup caches upon submission.
- **Route**: Modal dialog launched from Categories List or Product Creation quick add.
- **User Roles**: Single system role `Admin` assigned to all authenticated sessions.
- **Requirement References**: `REQ-CAT-01`, `DEC-12`.

---

## B. Screen Structure

```text
+-------------------------------------------------------------------------+
| [MODAL HEADER]                                                          |
| - Title: إضافة تصنيف منتجات جديد (New Category) / تعديل التصنيف         |
| - Close Button: [X]                                                     |
+-------------------------------------------------------------------------+
| [CATEGORY FORM]                                                         |
|                                                                         |
|  اسم التصنيف (Category Name) *                                          |
|  [ عطور شرقية رجالية                                                  ] |
|  (اسم فريد يميز مجموعة المنتجات في الدليل والمخزون)                     |
|                                                                         |
|  الوصف والملاحظات (Description - اختياري)                               |
|  [ العطور التي تحتوي على دهن العود والمسك والعنبر والروائح الثقيلة... ] |
|                                                                         |
|  [ إلغاء ]                                 [ حفظ التصنيف (Save) ]       |
+-------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Surface**: Muted Purple background (`#30213D`), Purple Border (`#453157`), rounded $16\text{ px}$.
- **Inputs**: Dark Purple background (`#1C1426`), Off White text (`#F4EFF8`), focus ring in Golden Yellow (`#F2BE45`).
- **Submit Button**: Golden Yellow (`#F2BE45`) with Dark Purple text (`#1C1426`).

---

## D. User Interactions

1. **Entering Name**: Types name ($\le 100$ characters).
2. **Entering Description**: Optional textarea ($\le 500$ characters).
3. **Submitting**:
   - Create: Sends `POST /api/v1/categories`.
   - Edit: Sends `PUT /api/v1/categories/{id}`.
4. **Success**: Closes modal; refreshes categories list and `categoriesLookup` query cache.

---

## E. Data Requirements

### API Contracts:
1. **Create Category**: `POST /api/v1/categories`
   - Request Body:
     ```json
     {
       "name": "عطور شرقية رجالية",
       "description": "العطور التي تحتوي على دهن العود والمسك"
     }
     ```
   - Response (`CategoryDto`): Created category with ID.
2. **Update Category**: `PUT /api/v1/categories/{id}`
   - Request Body:
     ```json
     {
       "name": "عطور شرقية فاخرة رجالية",
       "description": "تحديث الوصف التجاري"
     }
     ```

---

## F. Validation & Uniqueness Invariants

- **Name Validation**: Required, $\le 100$ characters, must be unique across all active categories. If duplicate name is submitted, backend returns 409 Conflict: "A category with this name already exists."
- **Description Validation**: Optional, $\le 500$ characters.

---

## G. Screen States

1. **Initial**: Blank form (or prefilled with existing category data).
2. **Submitting**: Spinner on submit button.
3. **Success**: Toast: "تم حفظ التصنيف بنجاح".
4. **Conflict Error (409)**: "اسم التصنيف مستخدم بالفعل — يرجى اختيار اسم فريد".

---

## H. Dependencies

- **Components**: `<app-modal>`, `<app-button>`, `<app-input>`.
- **Services**: `CategoriesService`.

---

## I. Implementation Tasks

1. **Task 14-02-01**: Build `CategoryCreateEditModalComponent` (`category-create-edit-modal.component.ts`) using Angular Reactive Forms (`FormGroup`).
2. **Task 14-02-02**: Add 409 Conflict error mapping to the name form control.
3. **Task 14-02-03**: Refresh `CategoriesService.lookup$` upon successful submission.

---

## J. Acceptance Criteria

- Category is created or updated successfully.
- Duplicate names are rejected with clear Arabic error feedback.
- Newly created categories appear immediately in product dropdowns without full page reload.
