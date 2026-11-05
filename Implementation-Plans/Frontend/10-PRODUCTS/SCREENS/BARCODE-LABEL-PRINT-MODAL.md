# Screen Implementation Plan: Barcode Thermal Label Print Modal
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/10-PRODUCTS/SCREENS/BARCODE-LABEL-PRINT-MODAL.md`  
**Module:** Products Catalog (`10-PRODUCTS`)  
**Screen Name:** Barcode Thermal Label Print Modal  
**Route:** Modal Overlay on `/products` and `/products/:id`  
**Author:** Senior Frontend Architect & Barcode Specialist  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Barcode Thermal Label Print Modal (`BarcodeLabelPrintModalComponent` — `barcode-label-print-modal.component.ts`)
- **Module**: Products Catalog / Barcode Engine
- **Purpose**: Generates and previews printable adhesive thermal barcode labels formatted for standard thermal label rolls (e.g. $38\text{ mm} \times 25\text{ mm}$ or $50\text{ mm} \times 30\text{ mm}$). Allows cashiers and managers to specify the copy count and print labels with strictly the 4 approved fields per **Decision 01**.
- **Route**: Modal dialog launched from Products List, Product Details, or Purchase Receiving confirmation.
- **User Roles**: Single system role `Admin` assigned to all authenticated sessions.
- **Requirement References**: `REQ-PRD-07`, `REQ-PRD-08`, `REQ-PRD-11`, `DEC-01`, `DEC-02`, `DEC-03`, `DEC-12`.

---

## B. Screen Structure

```text
+-------------------------------------------------------------------------+
| [MODAL HEADER]                                                          |
| - Title: طباعة ملصقات الباركود الحرارية (Barcode Label Print)           |
| - Close Button: [X]                                                     |
+-------------------------------------------------------------------------+
| [LABEL PHYSICAL PREVIEW BOX] (White label sticker mockup on dark canvas)|
|                                                                         |
|   +-------------------------------------------------------+             |
|   |  عطر رويال عود 100مل (Product Name)                   |             |
|   |                                                       |             |
|   |         ||||| | |||| ||| ||||| || |||| ||             |             |
|   |                    100001                             |             |
|   |                                                       |             |
|   |  السعر: 850.00 ج.م (Selling Price strictly - DEC-01)  |             |
|   +-------------------------------------------------------+             |
|                                                                         |
|  [i] قاعدة النظام (DEC-01): يُعرض سعر البيع فقط على ملصق الباركود؛      |
|      سعر الشراء واسم المورد محجوبان تماماً لحماية أسرار المتجر.         |
+-------------------------------------------------------------------------+
| [PRINT CONFIGURATION FORM]                                              |
|                                                                         |
|  عدد النسخ المطلوبة للطباعة (Copies):                                   |
|  [-] [ 10 ] [+]   (أزرار سريعة: [ 5 ]  [ 10 ]  [ 25 ]  [ 50 ]  [ 100 ]) |
|                                                                         |
|  مقاس الملصق الحراري:                                                   |
|  [ 38mm x 25mm (قياسي لعطور يونس)                                     v]|
|                                                                         |
|  [ إلغاء ]                 [ 🖨 تأكيد وإرسال أمر الطباعة (Print Labels) ]|
+-------------------------------------------------------------------------+
```

---

## C. Design Requirements

- **Modal Surface**: Muted Purple background (`#30213D`), Purple Border (`#453157`), rounded $16\text{ px}$.
- **Label Mockup Box**: Centered pure white card (`bg-[#FFFFFF] text-[#000000]`) with sharp black text and barcode lines, demonstrating exact thermal printer visual contrast.
- **Selling Price Highlight on Mockup**: Bold Arabic numerals (`850.00 ج.م`) rendered clearly beneath the barcode lines.
- **Print Button**: Golden Yellow (`#F2BE45`) with Dark Purple bold text (`#1C1426`).

---

## D. User Interactions

1. **Adjusting Copy Count**: Use `+` / `-` buttons, click quick preset pills (`5`, `10`, `25`, `50`), or type directly into numeric input.
2. **Selecting Label Size**: Choose between standard roll dimensions ($38\text{ mm} \times 25\text{ mm}$ or $50\text{ mm} \times 30\text{ mm}$).
3. **Submitting Print Action**:
   - Compiles thermal CSS print template multiplying copies by the selected count.
   - Triggers native `window.print()` with `@media print` rules tailored to continuous thermal label media.
   - Closes modal and displays confirmation toast: "تم إرسال أمر طباعة 10 ملصقات إلى الطابعة الحرارية".

---

## E. Data Requirements

### API Contract:
- **Fetch Label Data**: `GET /api/v1/products/{id}/barcode/label`
- **Response Body (`BarcodeLabelDto`)**:
  ```json
  {
    "productName": "عطر رويال عود 100مل",
    "sellingPrice": 850.00,
    "barcodeImageBase64": "iVBORw0KGgoAAAANSUhEUgAA...",
    "barcodeNumber": "100001"
  }
  ```

---

## F. Strict Field Invariants (Decision 01)

> [!IMPORTANT]
> **DEC-01 & REQ-PRD-08 Enforcement:**  
> The barcode label payload and rendering strictly include:
> 1. Product Name (`productName`)
> 2. **Selling Price** (`sellingPrice`)
> 3. Barcode Image (`barcodeImageBase64`)
> 4. Sequential Barcode Number (`barcodeNumber`)  
> **Purchase Price and Supplier Name are strictly excluded from the payload, template, and rendered label.**

---

## G. Screen States

1. **Loading**: Modal displays loading spinner while fetching label DTO.
2. **Ready**: High-contrast white label preview rendered with active copy selector.
3. **Printing**: Button shows animated print icon.
4. **No Barcode State**: If product lacks a barcode, modal prompts user to generate a barcode first before printing.

---

## H. Dependencies

- **Components**: `<app-modal>`, `<app-button>`, `<app-input>`.
- **CSS**: `@media print` thermal page rules with `@page { size: 38mm 25mm; margin: 0; }`.
- **Services**: `ProductsService`, `ThermalPrinterService`.

---

## I. Implementation Tasks

1. **Task 10-05-01**: Build `BarcodeLabelPrintModalComponent` (`barcode-label-print-modal.component.ts`) with physical sticker mockup.
2. **Task 10-05-02**: Implement thermal label `@media print` styles supporting dynamic page breaks across copy counts.
3. **Task 10-05-03**: Add unit test verifying that purchase price and supplier name NEVER appear in the rendered label DOM.

---

## J. Acceptance Criteria

- Label preview strictly matches Decision 01 (Selling Price, Name, Image, Number).
- Purchase Price and Supplier Name are 100% absent from the markup.
- Specified copy count prints cleanly across physical thermal label media.
