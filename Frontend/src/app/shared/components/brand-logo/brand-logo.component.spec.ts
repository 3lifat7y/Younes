import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BrandLogoComponent } from './brand-logo.component';

describe('BrandLogoComponent', () => {
  let fixture: ComponentFixture<BrandLogoComponent>;

  beforeEach(async () => {
    document.documentElement.removeAttribute('data-theme');

    await TestBed.configureTestingModule({
      imports: [BrandLogoComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(BrandLogoComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    document.documentElement.removeAttribute('data-theme');
  });

  it('should render high-contrast wordmark and subtext colors in Dark Mode', () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    fixture.detectChanges();

    const wordmark = fixture.nativeElement.querySelector('.brand-logo-wordmark') as HTMLElement;
    const subtext = fixture.nativeElement.querySelector('.brand-logo-subtext') as HTMLElement;

    expect(wordmark).toBeTruthy();
    expect(subtext).toBeTruthy();
    expect(getComputedStyle(wordmark).color).toBe('rgb(248, 244, 252)');
    expect(getComputedStyle(subtext).color).toBe('rgb(242, 190, 69)');
  });

  it('should switch to high-contrast royal plum and deep amber colors in Light Mode', () => {
    document.documentElement.setAttribute('data-theme', 'light');
    fixture.detectChanges();

    const wordmark = fixture.nativeElement.querySelector('.brand-logo-wordmark') as HTMLElement;
    const subtext = fixture.nativeElement.querySelector('.brand-logo-subtext') as HTMLElement;

    expect(getComputedStyle(wordmark).color).toBe('rgb(28, 16, 40)');
    expect(getComputedStyle(subtext).color).toBe('rgb(146, 64, 14)');
  });

  it('should hide wordmark text when variant is mark', () => {
    fixture.componentRef.setInput('variant', 'mark');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('svg.brand-logo-svg')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.brand-logo-wordmark')).toBeNull();
  });
});
