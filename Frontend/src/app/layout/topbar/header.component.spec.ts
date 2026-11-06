import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HeaderComponent } from './header.component';
import { CairoDateService } from '../../core/services/cairo-date.service';
import { InactivityLockService } from '../../core/services/inactivity-lock.service';
import { ThemeService } from '../../core/services/theme.service';

describe('HeaderComponent', () => {
  let component: HeaderComponent;
  let fixture: ComponentFixture<HeaderComponent>;
  let cairoDateService: CairoDateService;
  let inactivityLockService: jasmine.SpyObj<InactivityLockService>;
  let themeService: ThemeService;

  beforeEach(async () => {
    const lockSpy = jasmine.createSpyObj('InactivityLockService', ['executeLock']);

    await TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        CairoDateService,
        ThemeService,
        { provide: InactivityLockService, useValue: lockSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(HeaderComponent);
    component = fixture.componentInstance;
    cairoDateService = TestBed.inject(CairoDateService);
    inactivityLockService = TestBed.inject(InactivityLockService) as jasmine.SpyObj<InactivityLockService>;
    themeService = TestBed.inject(ThemeService);
    fixture.detectChanges();
  });

  afterEach(() => {
    cairoDateService.ngOnDestroy();
  });

  it('should create the header component', () => {
    expect(component).toBeTruthy();
  });

  it('should render date and time in the exact horizontal center with absolute positioning', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const centerClockContainer = compiled.querySelector('.absolute.left-1\\/2.-translate-x-1\\/2');
    expect(centerClockContainer).toBeTruthy();
  });

  it('should render a subtle visual separator between date and time', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const separator = compiled.querySelector('.absolute.left-1\\/2 span[aria-hidden="true"]');
    expect(separator).toBeTruthy();
  });

  it('should display date and time with English digits (0-9) and no Arabic-Indic digits', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const centerContainer = compiled.querySelector('.absolute.left-1\\/2');
    const textContent = centerContainer?.textContent || '';

    // Verify text is present
    expect(textContent.length).toBeGreaterThan(0);

    // Verify digits are strictly English (0-9)
    expect(/[0-9]/.test(textContent)).toBeTrue();

    // Verify no Arabic-Indic digits (٠-٩) exist
    expect(/[٠-٩]/.test(textContent)).toBeFalse();
  });

  it('should display Arabic-only application name and omit English subtitles', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('يونس للعطور ومستحضرات التجميل');
    expect(compiled.textContent).not.toContain('YOUNES PERFUMES & COSMETICS');
  });

  it('should trigger manual lock when lock button is clicked', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const lockButton = compiled.querySelector('button[title*="قفل الشاشة"]') as HTMLButtonElement;
    expect(lockButton).toBeTruthy();

    lockButton.click();
    expect(inactivityLockService.executeLock).toHaveBeenCalledWith('Manual');
  });

  it('should render theme toggle button and toggle theme between dark and light', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const themeButton = compiled.querySelector('button[title*="الوضع"]') as HTMLButtonElement;
    expect(themeButton).toBeTruthy();

    const initialTheme = themeService.currentTheme();
    themeButton.click();
    fixture.detectChanges();

    expect(themeService.currentTheme()).not.toBe(initialTheme);
  });
});
