# Shared UI Components & Design Primitives Implementation Plan
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/SHARED-COMPONENTS-PLAN.md`  
**Module:** Shared Application Layout & Components  
**Author:** Senior Frontend Architect & Design Systems Lead  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## 1. Overview & Architecture of Shared Primitives

The shared component library forms the foundational design system of the Younes Perfumes & Cosmetics POS. Every component is built to balance luxury aesthetics (Deep Plum, Dark Purple, Gold) with strict POS ergonomics: high touch targets ($\ge 44\text{ px}$), high text contrast (WCAG AA/AAA), keyboard accessibility, and zero input lag.

All components reside in `src/components/ui/` and are built on headless **Radix UI** primitives styled with **Tailwind CSS v4** and CSS custom properties.

---

## 2. Core Shared Component Specifications

### 2.1 Luxury Button (`<Button />`)
- **Variants**:
  - `primary`: Golden Yellow background (`#F2BE45`), Dark Purple text (`#1C1426`), font weight SemiBold (600), subtle gold shadow (`shadow-[0_2px_12px_rgba(242,190,69,0.3)]`). Hover: Warm Gold (`#D99B32`). Active: `#C68923`.
  - `secondary`: Muted Purple background (`#30213D`), Off White text (`#F4EFF8`), border (`#453157`). Hover: `#3C2B4D`.
  - `danger`: Muted Red background (`#7F1D1D`), border (`#EF4444`), text White (`#FEF2F2`). Used for Delete Draft, Cancel Purchase.
  - `outline`: Transparent background, 1.5px Warm Gold border (`#D99B32`), Warm Gold text.
  - `ghost`: Transparent background, Muted Text (`#B9AFC2`). Hover: text `#F4EFF8`, bg `#30213D`.
- **Sizes**:
  - `sm`: $32\text{ px}$ height, text $13\text{ px}$
  - `md`: $42\text{ px}$ height, text $15\text{ px}$ (default)
  - `lg`: $50\text{ px}$ height, text $16\text{ px}$
  - `keypad`: $64\text{ px}$ height, text $22\text{ px}$ bold (for Cashier PIN pad and POS quick tenders)

### 2.2 Text & Barcode Input (`<Input />`)
- **Appearance**: Muted Purple background (`#30213D`), Purple Border (`#453157`), Off White text (`#F4EFF8`), placeholder (`#8E829B`).
- **Focus State**: Golden Yellow outline ring (`ring-2 ring-[#F2BE45] border-transparent`).
- **Specializations**:
  - `BarcodeScannerInput`: Includes integrated scanner icon, autofocus, and enter-key capture.
  - `CurrencyInput`: Prefixed with EGP (`ج.م`), tabular figures alignment, rejects negative numbers.

### 2.3 Dynamic Combobox / Dropdown (`<Select />`)
- **Purpose**: Dynamic database lookups for Categories (`GET /api/v1/categories/lookup`) and Suppliers (`GET /api/v1/suppliers/lookup`).
- **Features**: Typeahead filtering, keyboard navigation (arrow keys + enter), virtualized list for $>100$ items, and quick "+ Add New" button.

### 2.4 High-Density POS Data Table (`<DataTable />`)
- **Container**: Elevated panel with Dark Purple background (`#1C1426`) and border (`#453157`).
- **Header**: Muted Purple surface (`#30213D`), uppercase Muted Text (`#B9AFC2`), sort indicators.
- **Row Styling**: Alternating subtle rows, hover highlight (`hover:bg-[#30213D]/70`), selected row gold indicator bar.
- **Features**: Multi-column sorting, sticky header for long lists, pagination controls with page size selector (10, 20, 50, 100), and empty state fallback.

### 2.5 Luxury Dialog Modal (`<Modal />`)
- **Backdrop**: Deep Plum overlay with high blur: `bg-[#100B18]/80 backdrop-blur-sm`.
- **Card**: Muted Purple surface (`#30213D`), 1px gold/purple border (`border-[#453157]`), rounded $16\text{ px}$.
- **Focus Management**: Focus trap, Escape key dismiss, and auto-focus on primary action button.

### 2.6 Active Drafts & Cart Drawer (`<Drawer />`)
- **Position**: Slides in from right (or left in RTL).
- **Width**: $420\text{ px}$ desktop, $100\text{ vw}$ mobile.
- **Use Cases**: Active sales drafts drawer, quick cart drawer, subsequent payment collection drawer.

### 2.7 Semantic Status Badge (`<Badge />`)

| Status Value | Background Color | Text Color | Border Color |
| :--- | :--- | :--- | :--- |
| `Completed` / `Received` / `Paid` | `#14532D` (Deep Green) | `#4ADE80` (Light Green) | `#22C55E` |
| `Draft` / `PartiallyPaid` | `#78350F` (Deep Amber) | `#FCD34D` (Light Gold) | `#F59E0B` |
| `Cancelled` / `Unpaid` | `#7F1D1D` (Deep Red) | `#FCA5A5` (Light Red) | `#EF4444` |
| `Historical` (Archived Barcode) | `#312E81` (Deep Indigo) | `#A5B4FC` (Light Indigo) | `#6366F1` |

### 2.8 On-Screen Touch Numeric Keypad (`<NumericKeypad />`)
- **Layout**: 3 $\times$ 4 grid (`1` through `9`, `Clear / C`, `0`, `Backspace / ⌫`).
- **Key Dimensions**: $64\text{ px} \times 64\text{ px}$ square buttons with active tactile scale feedback (`active:scale-95`).
- **Sound / Haptic Feedback**: Optional subtle audio click or vibrate on touch devices.

### 2.9 Thermal Simple Receipt Preview (`<SimpleReceiptPreview />`)
- **Strict Invariant (Decision 07)**: Renders strictly the 9 approved items on an 80mm thermal receipt canvas mockup ($300\text{ px}$ display width):
  1. Store Name ("يونس للعطور ومستحضرات التجميل")
  2. Invoice Number
  3. Cairo Date/Time
  4. Item Name
  5. Quantity
  6. Unit Selling Price
  7. Total Amount ($\sum \text{Qty} \times \text{SellingPrice}$, zero tax)
  8. Paid Amount
  9. Remaining Amount
- Excludes cashier name, customer name, payment breakdown, or advertising slogans.

### 2.10 Barcode Thermal Label Preview (`<BarcodeLabelPreview />`)
- **Strict Invariant (Decision 01)**: Displays strictly:
  1. Product Name
  2. Selling Price (Purchase price and supplier name strictly excluded)
  3. Code 128 Barcode Image (Base64 raster or pure SVG)
  4. Barcode Sequential Number (`100001`...)

---

## 3. Implementation Tasks

1. **Task 05-06-01**: Implement `ButtonComponent` and `InputComponent` as Standalone components with TypeScript signal inputs (`input()`, `output()`).
2. **Task 05-06-02**: Implement `DataTableComponent` supporting generic column definitions, sorting, and pagination.
3. **Task 05-06-03**: Implement accessible `ModalComponent` and `DrawerComponent` with backdrop blur, focus trap, and Escape key dismissal.
4. **Task 05-06-04**: Implement `TouchKeypadComponent` with on-screen digit buttons and backspace/clear events.
5. **Task 05-06-05**: Implement `SimpleReceiptPreviewComponent` and `BarcodeLabelPreviewComponent` ensuring 100% adherence to Decisions 01 and 07.

---

## 4. Acceptance Criteria

- All components strictly adhere to the approved color palette tokens.
- All interactive controls provide visible keyboard focus rings (`#F2BE45`).
- Receipt preview and label preview never display prohibited fields (e.g. purchase price on barcode label, customer/cashier on simple receipt).
- Form inputs report RFC 7807 validation errors with distinct red text and borders.
