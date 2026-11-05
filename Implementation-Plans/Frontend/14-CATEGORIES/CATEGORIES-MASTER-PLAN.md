# Categories Master Implementation Plan
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/14-CATEGORIES/CATEGORIES-MASTER-PLAN.md`  
**Module:** Categories Master Data (`14-CATEGORIES`)  
**Author:** Senior Frontend Architect & Catalog Specialist  
**Date:** November 5, 2026  
**Status:** Approved Master Plan  

---

## 1. Overview & Architectural Role

The Categories Module manages the taxonomic classification of perfumes, cosmetics, oils, and body sprays for Younes Perfumes & Cosmetics.

```mermaid
graph TD
    CAT_LIST["Categories List View (/categories)"] --> CAT_CRUD["Category CRUD Operations"]
    
    CAT_CRUD -->|POST /api/v1/categories| CREATE["Create Category (Unique Name, Optional Description)"]
    CAT_CRUD -->|PUT /api/v1/categories/{id}| UPDATE["Update Category Details"]
    CAT_CRUD -->|DELETE /api/v1/categories/{id}| DELETE["Soft-Delete Category"]
    
    CAT_LIST -.->|Dynamic Lookup Cache| LOOKUP["GET /api/v1/categories/lookup<br>(Lightweight ID + Name)"]
    LOOKUP --> PROD_DROPDOWN["Product Creation & Edit Dropdown"]
    LOOKUP --> INV_FILTER["Inventory Query Filter Dropdown"]
```

### Core Approved Invariants:
1. **Dynamic Database Sourcing**: All category dropdowns across the application fetch dynamically from `GET /api/v1/categories/lookup`; zero hardcoded category values exist in the codebase.
2. **Category Name Uniqueness**: Category names are unique across the system ($\le 100$ characters). Duplicate submissions return 409 Conflict.
3. **Soft-Delete Integrity**: Deleting a category executes a soft-delete (`IsDeleted = true`). Existing products referencing the category retain their relational integrity.
4. **Relational Scope Boundary**: Categories categorize `Products`. No `Brand` entities exist (sourcing is strictly Supplier).

---

## 2. Screens in This Module

1. **[Categories List Screen](file:///d:/Projects/Unes/Implementation-Plans/Frontend/14-CATEGORIES/SCREENS/CATEGORIES-LIST-SCREEN.md)**: Search, review, edit, and soft-delete categories.
2. **[Category Create / Edit Modal](file:///d:/Projects/Unes/Implementation-Plans/Frontend/14-CATEGORIES/SCREENS/CATEGORY-CREATE-EDIT-MODAL.md)**: Modal form for adding or updating category records with live name uniqueness checks.

---

## 3. Implementation Tasks

1. **Task 14-00-01**: Implement `CategoriesService` (`categories.service.ts`) calling all category CRUD and lookup endpoints via `HttpClient`.
2. **Task 14-00-02**: Build `CategoriesListComponent` with search filtering and row actions using Signals.
3. **Task 14-00-03**: Build `CategoryCreateEditModalComponent` with Reactive Form validation.
4. **Task 14-00-04**: Write tests ensuring category edits propagate immediately to product dropdown lookups.

---

## 4. Acceptance Criteria

- Category names enforce uniqueness with clear 409 conflict feedback.
- Category lookups update across product dropdowns upon creation or edit.
- Soft-delete prevents accidental catalog data corruption.
