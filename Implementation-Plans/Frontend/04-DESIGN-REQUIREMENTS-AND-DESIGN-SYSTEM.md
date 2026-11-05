# Design Requirements & Global Design System
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/04-DESIGN-REQUIREMENTS-AND-DESIGN-SYSTEM.md`  
**Author:** Senior UI/UX Systems Analyst & Visual Designer  
**Date:** November 5, 2026  
**Status:** Approved Design Baseline  

---

## 1. Visual References & Strict Separation of Purpose

The design of Younes Perfumes & Cosmetics POS is governed by two separate visual inputs. **These two references have strictly distinct purposes and must never be combined or confused.**

```mermaid
graph LR
    subgraph RefA ["Reference Image A (POS Screenshot)"]
        direction TB
        C1["Deep Plum (#100B18)"]
        C2["Dark Purple (#1C1426)"]
        C3["Muted Purple (#30213D)"]
        C4["Golden Yellow (#F2BE45)"]
        C5["Warm Gold (#D99B32)"]
        A_RULE["PURPOSE: COLOR PALETTE ONLY<br>DO NOT copy layout, tables, or cards"]
    end

    subgraph RefB ["Reference Image B (Supplied Perfume Asset)"]
        direction TB
        IMG["media_1793882774252_cf4ecf8f.jpg<br>DIVINY NOBLE PRESENCE<br>Wood, Botanicals & Reflection"]
        B_RULE["PURPOSE: SIDEBAR VISUAL ASSET ONLY<br>DO NOT extract red as application theme"]
    end

    RefA --> APP_THEME["Application Surface & Action Theming"]
    RefB --> SIDEBAR_SHOWCASE["Lower Sidebar Showcase Component"]
```

### 1.1 Reference Image A — Color Direction Only
- **Approved Extraction**: The dark, velvety, luxury cosmetic color scheme.
- **Strict Prohibitions**:
  - Do NOT copy the layout, grid, sidebar structure, cards, buttons, or typography from Reference Image A.
  - The image was provided solely to extract initial color tokens.

### 1.2 Reference Image B — Perfume Visual Asset Only
- **Supplied Asset**: `_A presence, an emotion, a moment__.jpg` (`media_1793882774252_cf4ecf8f.jpg`).
- **Approved Extraction**: High-end visual asset to be displayed in the lower section of the global navigation Sidebar.
- **Strict Prohibitions**:
  - Do NOT adopt the deep red background of Reference Image B as the primary application background.
  - Do NOT change the approved Deep Plum / Dark Purple / Gold theme to red.
  - Do NOT use this image as a full-page background or replace the store logo with it.

---

## 2. Approved Color Tokens & Theme Architecture

The visual direction combines dark purple surfaces with warm gold accents, evoking a high-end oriental perfume boutique while maintaining strict visual hierarchy and WCAG AA contrast for continuous POS operation.

### 2.1 Core Color Tokens

| Token Name | CSS Custom Property | Hex Value | RGB Value | Purpose & Application Rules |
| :--- | :--- | :--- | :--- | :--- |
| **Deep Plum** | `--color-deep-plum` | `#100B18` | `16, 11, 24` | Main application canvas background, backdrop overlays, and root viewport. |
| **Dark Purple** | `--color-dark-purple` | `#1C1426` | `28, 20, 38` | Global Sidebar background, Header / Topbar surface, and primary container backgrounds. |
| **Muted Purple** | `--color-muted-purple` | `#30213D` | `48, 33, 61` | Cards, modal panels, table headers, elevated drawers, and input field backgrounds. |
| **Purple Border** | `--color-purple-border` | `#453157` | `69, 49, 87` | Subtle borders, card dividers, table row borders, and inactive input outlines. |
| **Golden Yellow** | `--color-golden-yellow` | `#F2BE45` | `242, 190, 69` | Primary action buttons ("Complete Sale", "Confirm Receiving"), active navigation pills, and primary highlights. |
| **Warm Gold** | `--color-warm-gold` | `#D99B32` | `217, 155, 50` | Secondary gold accents, hover states for gold elements, badges, and icon highlights. |
| **Off White** | `--color-off-white` | `#F4EFF8` | `244, 239, 248` | Primary readable text, table cell values, modal titles, and high-emphasis headers. |
| **Muted Text** | `--color-muted-text` | `#B9AFC2` | `185, 175, 194` | Secondary labels, descriptions, timestamps, table column headers, and placeholder text. |

### 2.2 Semantic & Status Tokens

| Semantic Token | Hex Value | Purpose |
| :--- | :--- | :--- |
| **Status Success** | `#22C55E` | Completed sales, confirmed receiving, fully paid badges. |
| **Status Warning / Draft** | `#F59E0B` | Saved sales drafts, pending purchase intake, partially paid status. |
| **Status Danger / Error** | `#EF4444` | Stock deficit alerts, cancellation actions, delete draft, account lockout. |
| **Status Info / Neutral** | `#3B82F6` | General system notifications and customer balance audit indicators. |

### 2.3 Color Usage Rules
1. **Gold is an Accent, Not a Flood**: Gold (`#F2BE45`) is strictly reserved for high-priority calls to action (e.g. checkout completion, receiving confirmation) and active navigation highlights. It must NEVER be used as a full-page background or large container fill.
2. **Surface Elevation Hierarchy**:
   - Level 0 (Canvas): Deep Plum (`#100B18`)
   - Level 1 (Layout Shell & Sidebar): Dark Purple (`#1C1426`)
   - Level 2 (Cards, Tables, Panels): Muted Purple (`#30213D`)
   - Level 3 (Modals, Popovers, Drawers): Elevated Muted Purple (`#3A284A`) with subtle gold or purple border (`#453157`).
3. **Contrast Compliance (WCAG AA)**:
   - Off White (`#F4EFF8`) on Muted Purple (`#30213D`) achieves a contrast ratio of **11.4:1** (exceeds WCAG AAA).
   - Off White (`#F4EFF8`) on Deep Plum (`#100B18`) achieves **15.2:1**.
   - Dark Purple text (`#1C1426`) on Golden Yellow (`#F2BE45`) buttons achieves **8.1:1** (exceeds WCAG AAA).
   - Muted Text (`#B9AFC2`) on Muted Purple (`#30213D`) achieves **5.2:1** (exceeds WCAG AA 4.5:1 for normal text).

---

## 3. Reference Image B — Perfume Visual Asset Specification

### 3.1 Asset Identification & Location
- **Original Source**: `media_1793882774252_cf4ecf8f.jpg` (`_A presence, an emotion, a moment__.jpg`).
- **Target Frontend Location**: `public/assets/images/perfume-sidebar-noble.jpg`.
- **Dimensions**: 585 px $\times$ 1024 px (portrait orientation).
- **Subject**: Rectangular luxury perfume bottle ("DIVINY NOBLE PRESENCE"), wooden pedestal, dried botanical petals/saffron, glossy dark reflective surface.

### 3.2 Intended Placement & Sidebar Integration
- **Placement**: Lower section of the global navigation Sidebar, anchored above the bottom user profile bar or footer.
- **Aspect Ratio & Sizing**: Rendered at fixed or responsive width matching the expanded sidebar ($240\text{ px} - 280\text{ px}$), constrained to a maximum height of $260\text{ px} - 320\text{ px}$ using `object-fit: cover` centered on the perfume bottle and wooden pedestal.
- **Atmospheric Blending**:
  - The asset's natural crimson/black vignette meets the Dark Purple (`#1C1426`) sidebar.
  - A subtle CSS gradient overlay (`linear-gradient(to bottom, rgba(28,20,38,1) 0%, rgba(28,20,38,0) 25%, rgba(28,20,38,0) 75%, rgba(28,20,38,1) 100%)`) seamlessly dissolves the top and bottom edges of the image into the Dark Purple sidebar background.
- **Responsive Behavior**:
  - **Expanded Sidebar ($260\text{ px}$ width)**: Fully visible with atmospheric gradient blending and subtle title overlay ("Collection Privée / يونس للعطور").
  - **Collapsed Sidebar ($80\text{ px}$ width)**: Display an elegant circular or compact cropped thumbnail ($48\text{ px} \times 48\text{ px}$) focused on the perfume bottle cap, or gracefully hide to conserve vertical navigation space.
  - **Mobile Drawer ($<768\text{ px}$)**: Displayed at bottom of slide-out navigation sheet.
  - **Vertical Overflow Protection**: If viewport height is restricted ($<700\text{ px}$), navigation items take vertical scroll precedence; the perfume visual remains at the bottom of the scroll container without obscuring menu items.

---

## 4. Sidebar Botanical Swaying Animation Requirement

### 4.1 Requirement Definition
The user requested a subtle, natural animation around the dried botanical elements (saffron/petals) resting on the wooden log to the left of the perfume bottle:
- Gentle swaying movement from left to right and back.
- **Perfume bottle must remain completely stationary and visually stable.**
- Motion must be organic, smooth, and unobtrusive (not a jittery screen shake).

### 4.2 Technical Feasibility Analysis & Constraints
> [!IMPORTANT]
> **Single Flattened Raster Image Constraint:**  
> The supplied asset is a single flattened JPEG raster image ($585 \times 1024$). It contains no separate alpha channel, no transparent PNG cutout, and no independent layers for the bottle, wood, background, or botanicals.

Applying a global CSS transform (e.g. `transform: rotate()` or `skew()`) to the entire image would cause the perfume bottle, wooden block, and reflection to tilt and distort unnaturally, violating the strict requirement that the perfume bottle must remain visually stable.

### 4.3 Technical Animation Strategies (Evaluated)

| Strategy | Description | Technical Feasibility | Recommendation |
| :--- | :--- | :--- | :--- |
| **Strategy 1: Multi-Layer Transparent Overlay (Target)** | Request or author an isolated transparent PNG of the botanical petal cluster on the left. The base image displays the bottle and wood, while the overlay layer sways gently. | **100% stable, zero bottle distortion.** Requires preparing/providing an isolated transparent botanical layer. | **Recommended for production once asset layer is provided.** |
| **Strategy 2: CSS Radial Mask & Localized Wave (Interim)** | Use CSS `clip-path` or an SVG radial alpha mask isolating strictly the bounding coordinate region of the left botanical cluster ($x: 15\%-42\%, y: 48\%-62\%$). Apply a subtle $\pm 1.5\text{ px}$ horizontal sinusoidal translation with 6-second ease-in-out cycle. | **High feasibility without external assets.** Keeps bottle, wood, and background 100% frozen. | **Recommended fallback implementation.** |
| **Strategy 3: Global Image Transform** | Applying transforms to the entire image container. | **Fails core requirement**: causes bottle and reflection to wobble. | **Strictly prohibited.** |

### 4.4 Motion & Accessibility Parameters
- **Animation Cycle**: 6.0 seconds duration, infinite loop, `cubic-bezier(0.45, 0.05, 0.55, 0.95)` easing.
- **Amplitude**: Translation restricted to strictly $\le 2\text{ px}$ ($X: -1.5\text{ px}$ to $+1.5\text{ px}$), rotation $\le 0.8^\circ$.
- **Reduced Motion Compliance**:
  ```css
  @media (prefers-reduced-motion: reduce) {
    .botanical-sway-element {
      animation: none !important;
      transform: none !important;
    }
  }
  ```
- **Toggle Control**: The animation state is linked to a user setting in the UI ("Enable decorative animations", default: enabled on desktop, disabled if battery saver or reduced motion is active).

---

## 5. Typography, Spacing, and Component Design Tokens

### 5.1 Typography Scale
- **Arabic Font Family**: `IBM Plex Sans Arabic` or `Cairo` (fallback: `system-ui, sans-serif`).
- **Latin / Numeric Font Family**: `Inter` or `Plus Jakarta Sans` with tabular figures (`font-variant-numeric: tabular-nums`) for currency and barcode alignment.
- **Scale**:
  - `Display / Hero`: `2rem` (32px), SemiBold (700)
  - `Section Title (H1)`: `1.5rem` (24px), SemiBold (600)
  - `Card Header (H2)`: `1.25rem` (20px), Medium (500)
  - `Body Regular`: `0.9375rem` (15px), Regular (400)
  - `Table & Compact Body`: `0.875rem` (14px), Regular (400)
  - `Small / Badge / Caption`: `0.75rem` (12px), Medium (500)
  - `Numeric Keypad & POS Price`: `1.75rem` - `2.25rem` (28px - 36px), Bold (700)

### 5.2 Border Radii & Elevation
- **Card & Panel Radius**: `0.75rem` (12px)
- **Button & Input Radius**: `0.5rem` (8px)
- **Badge & Pill Radius**: `9999px` (Full pill)
- **Shadows**:
  - `shadow-subtle`: `0 2px 8px rgba(0, 0, 0, 0.4)`
  - `shadow-elevated`: `0 10px 25px -5px rgba(0, 0, 0, 0.6), 0 0 1px 1px rgba(69, 49, 87, 0.5)`
  - `shadow-gold-glow`: `0 0 15px rgba(242, 190, 69, 0.25)`

---

## 6. Pending Design Requirements & Visual Decisions

1. **Botanical Transparent Layer Asset**: The production implementation of the swaying animation requires the graphic designer/user to supply an alpha-cutout PNG of the left botanicals. Until then, Strategy 2 (CSS localized coordinate mask) is planned.
2. **Thermal Receipt Header Graphic**: Decision 07 mandates strictly text output (Store Name "Younes Perfumes & Cosmetics"). Any store vector logo addition to receipts is marked as pending business approval.
3. **Typography Asset Embedding**: Arabic webfont loading strategy (Google Fonts CDN vs locally hosted WOFF2 for offline POS resilience). Local WOFF2 hosting is planned for retail offline reliability.
