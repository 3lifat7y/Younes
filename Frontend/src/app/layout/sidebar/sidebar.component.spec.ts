import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SidebarComponent } from './sidebar.component';

describe('SidebarComponent', () => {
  let component: SidebarComponent;
  let fixture: ComponentFixture<SidebarComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SidebarComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(SidebarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the sidebar component', () => {
    expect(component).toBeTruthy();
  });

  it('should display the Arabic brand name "يونس" at the top of the sidebar', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const brandElement = compiled.querySelector('h1');
    expect(brandElement).toBeTruthy();
    expect(brandElement?.textContent?.trim()).toContain('يونس');
  });

  it('should render a toggle button at the top of the sidebar', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const toggleButton = compiled.querySelector('button[aria-label="طي القائمة الجانبية"], button[aria-label="توسيع القائمة الجانبية"]');
    expect(toggleButton).toBeTruthy();
  });

  it('should emit toggleCollapse when the top toggle button is clicked', () => {
    spyOn(component.toggleCollapse, 'emit');
    const compiled = fixture.nativeElement as HTMLElement;
    const toggleButton = compiled.querySelector('button[aria-label="طي القائمة الجانبية"]') as HTMLButtonElement;
    expect(toggleButton).toBeTruthy();

    toggleButton.click();
    expect(component.toggleCollapse.emit).toHaveBeenCalled();
  });

  it('should hide labels and display icons only when collapsed is true', () => {
    fixture.componentRef.setInput('collapsed', true);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    // Labels should not be rendered
    const textLabels = compiled.querySelectorAll('nav a span.truncate');
    expect(textLabels.length).toBe(0);

    // Collapsed header shows "يونس" and expand toggle button
    const expandButton = compiled.querySelector('button[aria-label="توسيع القائمة الجانبية"]');
    expect(expandButton).toBeTruthy();
  });

  it('should completely omit the old admin section ("مسؤول المركز", "مشغل النظام", "Role: Admin")', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const content = compiled.textContent || '';
    expect(content).not.toContain('مسؤول المركز');
    expect(content).not.toContain('Role: Admin');
    expect(content).not.toContain('مشغل النظام');
  });

  describe('Active Route Isolation (Bug Fix #2)', () => {
    it('should enforce exact matching for /sales to prevent simultaneous activation with /sales/credit', () => {
      const salesOptions = component.getRouterLinkActiveOptions('/sales');
      expect(salesOptions.exact).toBeTrue();
    });

    it('should allow subset matching for /sales/credit so child actions remain active', () => {
      const creditOptions = component.getRouterLinkActiveOptions('/sales/credit');
      expect(creditOptions.exact).toBeFalse();
    });

    it('should enforce exact matching for /dashboard and /pos', () => {
      expect(component.getRouterLinkActiveOptions('/dashboard').exact).toBeTrue();
      expect(component.getRouterLinkActiveOptions('/pos').exact).toBeTrue();
    });

    it('should allow subset matching for catalog and intake routes', () => {
      expect(component.getRouterLinkActiveOptions('/products').exact).toBeFalse();
      expect(component.getRouterLinkActiveOptions('/purchases').exact).toBeFalse();
      expect(component.getRouterLinkActiveOptions('/customers').exact).toBeFalse();
    });
  });
});
