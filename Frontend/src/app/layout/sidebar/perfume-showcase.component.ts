import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Lower Sidebar Perfume Showcase Component
 * Implements Reference Image B integration with atmospheric gradient dissolve
 * into Dark Purple (#1C1426) and gentle botanical swaying motion.
 * Invariant: Perfume flacon remains 100% stationary and visually stable.
 * Reference: Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/PERFUME-SHOWCASE-AND-ANIMATION-PLAN.md
 */
@Component({
  selector: 'app-perfume-showcase',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="relative w-full rounded-xl overflow-hidden bg-[#1C1426] border border-[#453157]/50 shadow-lg group">
      <!-- Top Atmospheric Gradient Mask dissolving into Dark Purple (#1C1426) -->
      <div class="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[#1C1426] via-[#1C1426]/70 to-transparent z-10 pointer-events-none"></div>

      <!-- Main Showcase Container -->
      <div class="relative w-full h-44 overflow-hidden flex items-center justify-center bg-[#150B14]">
        <!-- Base Perfume Flacon (DIVINY NOBLE PRESENCE) - Strictly 100% Stationary & Stable -->
        <div class="absolute inset-0 flex items-center justify-center">
          <img
            src="assets/images/perfume-sidebar-noble.jpg"
            alt="DIVINY Noble Presence Perfume"
            class="w-full h-full object-cover object-center transition-transform duration-700 select-none pointer-events-none"
            (error)="handleImageError($event)"
          />
        </div>

        <!-- Localized Botanical Swaying Layer (Left Dried Botanicals / Petals) -->
        <!-- Strategy 2: Sinusoidal Sway Mask applied strictly to the left botanical region -->
        <div
          class="absolute inset-0 pointer-events-none overflow-hidden botanical-sway-element"
          style="clip-path: polygon(10% 45%, 45% 42%, 46% 68%, 10% 70%);"
        >
          <img
            src="assets/images/perfume-sidebar-noble.jpg"
            alt=""
            class="w-full h-full object-cover object-center select-none"
          />
        </div>

        <!-- Fallback Aesthetic Visual if raster image is missing from filesystem -->
        @if (imageFailed) {
          <div class="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-[#1C1426] via-[#2A1733] to-[#1C1426] p-4 text-center">
            <!-- Luxury Flacon Icon Silhouette -->
            <div class="w-12 h-16 rounded-t-sm rounded-b-md border-2 border-[#D99B32] flex items-center justify-center relative shadow-[0_0_15px_rgba(217,155,50,0.3)] mb-2">
              <div class="w-6 h-3 bg-[#D99B32] absolute -top-3 rounded-xs"></div>
              <span class="text-[8px] font-serif tracking-widest text-[#F2BE45] uppercase">Noble</span>
            </div>
            <!-- Subtle Botanical Petals Left Indicator with animation -->
            <div class="botanical-sway-element flex items-center gap-1 text-[#D99B32]/70 text-[10px]">
              <span>✤</span>
              <span>Collection Privée</span>
              <span>✤</span>
            </div>
          </div>
        }
      </div>

      <!-- Bottom Atmospheric Gradient Mask dissolving into Dark Purple (#1C1426) -->
      <div class="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#1C1426] via-[#1C1426]/70 to-transparent z-10 pointer-events-none"></div>

      <!-- Luxury Caption Overlay -->
      <div class="absolute inset-x-0 bottom-2 z-20 text-center pointer-events-none">
        <span class="text-[10px] font-medium tracking-widest uppercase text-[#D99B32] bg-[#1C1426]/80 px-2 py-0.5 rounded-full border border-[#D99B32]/30 shadow-sm">
          Collection Privée
        </span>
      </div>
    </div>
  `
})
export class PerfumeShowcaseComponent {
  imageFailed: boolean = false;

  handleImageError(event: Event): void {
    const target = event.target as HTMLElement;
    target.style.display = 'none';
    this.imageFailed = true;
  }
}
