import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Lower Sidebar Perfume Showcase Component
 * Implements the supplied luxury perfume flacon asset with soft, feathered 4-sided gradient dissolve
 * into the Dark Purple (#1C1426) sidebar background.
 * Ensures zero rectangular edges, no hard card borders, and smooth melting on all four sides and corners.
 * Occupies the full available width of the expanded sidebar with object-fit: cover and proportional crop.
 */
@Component({
  selector: 'app-perfume-showcase',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="w-full flex flex-col items-center select-none overflow-hidden">
      <!-- Full-Width Feathered Perfume Flacon Showcase Container -->
      <div class="relative w-full h-48 sm:h-52 lg:h-56 flex items-center justify-center overflow-hidden">
        <!-- Image with Full Width, Proportional Cover Crop, and 4-Way Gradient Masking -->
        <img
          src="assets/images/perfume-sidebar.jpg"
          alt="عطور يونس الفاخرة"
          class="w-full h-full object-cover pointer-events-none select-none perfume-feathered-image"
          (error)="handleImageError($event)"
        />

        <!-- Multi-directional Vignette Dissolve Overlay to guarantee seamless corner and edge blend with #1C1426 -->
        <div class="absolute inset-0 pointer-events-none feathered-vignette-overlay"></div>

        <!-- Subtle Top & Bottom Blend Gradients into Sidebar Background (#1C1426) -->
        <div class="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[#1C1426] via-[#1C1426]/70 to-transparent pointer-events-none"></div>
        <div class="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#1C1426] via-[#1C1426]/70 to-transparent pointer-events-none"></div>

        <!-- Botanical Sway Accent Indicator -->
        <div class="botanical-sway-element absolute bottom-2 left-3 pointer-events-none opacity-40">
          <span class="text-[9px] text-[#F2BE45]">✤</span>
        </div>

        <!-- Fallback if image fails to load -->
        @if (imageFailed) {
          <div class="absolute inset-0 flex flex-col items-center justify-center bg-transparent p-4 text-center">
            <div class="w-10 h-14 rounded-t-sm rounded-b-md border border-[#F2BE45]/60 flex items-center justify-center relative shadow-[0_0_12px_rgba(242,190,69,0.2)] mb-1.5">
              <div class="w-5 h-2.5 bg-[#F2BE45] absolute -top-2.5 rounded-xs"></div>
              <span class="text-[7px] font-serif tracking-widest text-[#F2BE45] uppercase">Younes</span>
            </div>
            <div class="text-[9px] text-[#D99B32] font-semibold">عطور فاخرة</div>
          </div>
        }
      </div>

      <!-- Subtle Arabic Caption -->
      <div class="w-full py-1 text-center pointer-events-none bg-[#1C1426]">
        <span class="text-[10px] font-medium tracking-wide text-[#D99B32]/80 font-['Cairo',sans-serif]">
          مجموعة العطور الفاخرة
        </span>
      </div>
    </div>
  `,
  styles: [`
    .perfume-feathered-image {
      width: 100% !important;
      height: 100% !important;
      object-fit: cover !important;
      object-position: center center !important;
      /* Soft 4-way gradient mask: naturally fades outer edges into transparent */
      -webkit-mask-image:
        linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%),
        linear-gradient(to bottom, transparent 0%, black 8%, black 90%, transparent 100%);
      -webkit-mask-composite: source-in;

      mask-image:
        linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%),
        linear-gradient(to bottom, transparent 0%, black 8%, black 90%, transparent 100%);
      mask-composite: intersect;
    }

    .feathered-vignette-overlay {
      /* Smooth radial fade dissolving all 4 corners and borders seamlessly into sidebar background */
      background: radial-gradient(
        ellipse 80% 80% at 50% 50%,
        transparent 35%,
        var(--sidebar-vignette-mid, rgba(28, 20, 38, 0.35)) 65%,
        var(--sidebar-vignette-mid2, rgba(28, 20, 38, 0.85)) 85%,
        var(--sidebar-bg, #1C1426) 100%
      );
    }

    @keyframes gentleSway {
      0%, 100% { transform: translateY(0) rotate(0deg); }
      50% { transform: translateY(-2px) rotate(3deg); }
    }

    .botanical-sway-element {
      animation: gentleSway 4s ease-in-out infinite;
    }
  `]
})
export class PerfumeShowcaseComponent {
  imageFailed: boolean = false;

  handleImageError(event: Event): void {
    const target = event.target as HTMLElement;
    target.style.display = 'none';
    this.imageFailed = true;
  }
}
