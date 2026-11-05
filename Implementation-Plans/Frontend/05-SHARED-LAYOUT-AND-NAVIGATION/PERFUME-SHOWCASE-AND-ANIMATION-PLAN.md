# Sidebar Perfume Showcase & Botanical Animation Implementation Plan
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/PERFUME-SHOWCASE-AND-ANIMATION-PLAN.md`  
**Module:** Shared Layout & Navigation / Visual Assets  
**Author:** Senior UI Designer & Frontend Animation Specialist  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## 1. Asset Profile & Placement Objectives

The lower section of the global navigation Sidebar is reserved for the supplied luxury perfume visual asset:

- **Source Asset**: `_A presence, an emotion, a moment__.jpg` (`media_1793882774252_cf4ecf8f.jpg`).
- **Target Asset Path**: `public/assets/images/perfume-sidebar-noble.jpg`.
- **Dimensions**: 585 px width $\times$ 1024 px height (portrait aspect ratio ~9:16).
- **Core Elements**:
  - Rectangular red glass flacon with label **DIVINY NOBLE PRESENCE**.
  - Natural weathered wooden log base.
  - Finely shredded dried red botanical petals (saffron / herbs) distributed on the wood surface, clustered heavily on the left.
  - Glossy, reflective dark counter reflecting the bottle and wood.
  - Deep crimson photographic vignette background.

### Placement & Theming Rules:
1. **Sidebar Integration**: The visual sits permanently in the lower portion of the Dark Purple (`#1C1426`) sidebar, above the footer user bar.
2. **Palette Separation**: The deep red background of this image is an asset-specific photograph; it MUST NOT displace the primary application palette (Deep Plum `#100B18`, Dark Purple `#1C1426`, and Golden Yellow `#F2BE45`).
3. **Atmospheric Dissolve**: Gradient overlays smoothly blend the image's top edge and reflective bottom edge directly into Dark Purple (`#1C1426`), preventing harsh rectangular borders.

---

## 2. Botanical Swaying Animation Requirement & Invariants

The user specification mandates a subtle, organic swaying motion applied to the dried botanical material resting on the wood to the left of the perfume flacon:

```text
       +---------------------------------------------------+
       |                  [DARK RED BG]                    |
       |                                                   |
       |                     +-------+                     |
       |                     |  CAP  |                     |
       |                     +---+---+                     |
       |                   +-----+-----+                   |
       |                   |  DIVINY   |                   |
       |                   |   NOBLE   |  <-- PERFUME BOTTLE:
       |                   | PRESENCE  |      MUST REMAIN 100%
       |                   +-----+-----+      STATIONARY & FROZEN
       |                         |                         |
       |        [BOTANICALS]     |     [BOTANICALS]        |
       |         (LEFT SIDE)  \=====//                     |
       |           ~~~~~      =======                      |
       |       <-- SWAY -->   [ WOOD ]                     |
       |                      ========                     |
       |           ~~~~~     /=======\\                    |
       |      [REFLECTION]        |   [REFLECTION]         |
       +---------------------------------------------------+
```

### Invariants:
1. **Zero Bottle Distortion**: The perfume bottle, rectangular cap, and label text must remain 100% stable, sharp, and stationary.
2. **Zero Global Wobble**: The whole image container must NEVER rotate, tilt, or shake.
3. **Subtle & Organic**: Amplitude must not exceed $\pm 1.5\text{ px}$ of translation and $0.8^\circ$ of rotation; timing must follow a gentle 6-second wave cycle.
4. **Accessible**: Must support `prefers-reduced-motion: reduce` by immediately disabling CSS keyframes.

---

## 3. Technical Feasibility Analysis & Asset Constraint

> [!WARNING]
> **Single Flattened Raster Constraint:**  
> The supplied image is a single flattened JPEG file without an alpha channel. The botanicals, perfume bottle, wood, and background are permanently merged into one raster pixel grid.

### Architecture Options Evaluated:

#### Option A: Isolated Transparent Botanical Layer (Production Target)
- The graphic designer provides a secondary transparent PNG asset (`perfume-botanicals-left-layer.png`) containing only the cut-out botanical petals from the left wooden quadrant.
- The base image is rendered statically, while the transparent overlay layer sways gently using CSS keyframes.
- **Verdict**: Technically flawless, zero artifacts, preserves 100% bottle integrity. Documented as a pending graphic deliverable.

#### Option B: CSS Localized Coordinate Masking & Sinusoidal Translation (Immediate Fallback)
- Render the base image statically in the background.
- Render a second duplicate instance in an absolute overlay container clipped strictly to the left botanical region using CSS `clip-path: polygon(12% 48%, 42% 46%, 45% 62%, 15% 65%)` with an SVG feather filter.
- Apply the gentle swaying animation solely to this clipped layer.
- **Verdict**: High feasibility without requiring new graphic files; keeps bottle and reflection completely untouched.

---

## 4. Animation Keyframes & CSS Specification

```css
/* Atmospheric gradient fade blending into Dark Purple (#1C1426) */
.perfume-showcase-container {
  position: relative;
  width: 100%;
  max-height: 280px;
  overflow: hidden;
  border-radius: 12px;
  background-color: #1C1426;
}

.perfume-showcase-overlay-gradient {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(
    to bottom,
    rgba(28, 20, 38, 0.95) 0%,
    rgba(28, 20, 38, 0) 20%,
    rgba(28, 20, 38, 0) 80%,
    rgba(28, 20, 38, 0.98) 100%
  );
  z-index: 2;
}

/* Botanical subtle swaying keyframes */
@keyframes botanicalGentleSway {
  0% {
    transform: translate(0px, 0px) rotate(0deg);
  }
  25% {
    transform: translate(-1.2px, -0.4px) rotate(-0.5deg);
  }
  50% {
    transform: translate(0px, 0px) rotate(0deg);
  }
  75% {
    transform: translate(1.4px, -0.3px) rotate(0.6deg);
  }
  100% {
    transform: translate(0px, 0px) rotate(0deg);
  }
}

.botanical-sway-layer {
  animation: botanicalGentleSway 6.5s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
  transform-origin: 25% 60%;
  will-change: transform;
}

/* Reduced Motion Compliance */
@media (prefers-reduced-motion: reduce) {
  .botanical-sway-layer {
    animation: none !important;
    transform: none !important;
  }
}
```

---

## 5. Responsive & Collapsed States

| Sidebar State | Viewport | Visual Showcase Behavior |
| :--- | :--- | :--- |
| **Expanded ($280\text{ px}$)** | Desktop $\ge 1280\text{ px}$ | Full showcase ($240\text{ px} \times 260\text{ px}$) with atmospheric gradient, subtle gold border frame, and optional Arabic caption: "تشكيلة يونس الخاصة". |
| **Standard ($240\text{ px}$)** | Desktop $1024\text{ px} - 1279\text{ px}$ | Compact showcase ($200\text{ px} \times 220\text{ px}$). |
| **Collapsed Rail ($72\text{ px}$)** | Tablet / Minimized | Displays a circular luxury thumbnail ($48\text{ px} \times 48\text{ px}$) focused on the flacon cap with gold ring border (`border-[#F2BE45]`). |
| **Mobile Drawer** | Mobile $<768\text{ px}$ | Rendered at base of slide-out drawer sheet with height capped at $200\text{ px}$. |

---

## 6. Implementation Tasks

1. **Task 05-05-01**: Place `media_1793882774252_cf4ecf8f.jpg` into `public/assets/images/perfume-sidebar-noble.jpg`.
2. **Task 05-05-02**: Build `PerfumeShowcaseComponent` (`perfume-showcase.component.ts`) Standalone component with layered DOM structure (Base image, atmospheric gradient overlays, botanical sway layer, caption).
3. **Task 05-05-03**: Implement coordinate mask fallback (Option B) for immediate visual preview.
4. **Task 05-05-04**: Add unit tests verifying `prefers-reduced-motion` toggles animation off.

---

## 7. Acceptance Criteria

- Perfume showcase renders cleanly inside the lower sidebar without overflowing or breaking layout.
- The perfume flacon, rectangular cap, and label text remain completely stationary with zero tilt or distortion.
- The botanical swaying animation operates smoothly at 60 fps without causing CPU/GPU spikes.
- Activating `prefers-reduced-motion` immediately disables the animation.
