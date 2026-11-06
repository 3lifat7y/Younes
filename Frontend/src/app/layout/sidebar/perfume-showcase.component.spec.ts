import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PerfumeShowcaseComponent } from './perfume-showcase.component';

describe('PerfumeShowcaseComponent', () => {
  let component: PerfumeShowcaseComponent;
  let fixture: ComponentFixture<PerfumeShowcaseComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PerfumeShowcaseComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(PerfumeShowcaseComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the perfume showcase component', () => {
    expect(component).toBeTruthy();
  });

  it('should render the authentic perfume flacon image asset', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const img = compiled.querySelector('img.perfume-feathered-image') as HTMLImageElement;
    expect(img).toBeTruthy();
    expect(img.getAttribute('src')).toBe('assets/images/perfume-sidebar.jpg');
    expect(img.getAttribute('alt')).toBe('عطور يونس الفاخرة');
  });

  it('should render the feathered vignette overlay for 4-edge smooth dissolve', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const vignette = compiled.querySelector('.feathered-vignette-overlay');
    expect(vignette).toBeTruthy();
  });

  it('should render the botanical sway element container', () => {
    const swayElement = fixture.nativeElement.querySelector('.botanical-sway-element');
    expect(swayElement).toBeTruthy();
  });

  it('should display the Arabic luxury caption', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('مجموعة العطور الفاخرة');
  });
});
