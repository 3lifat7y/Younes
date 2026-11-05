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

  it('should render the botanical sway element container', () => {
    const swayElement = fixture.nativeElement.querySelector('.botanical-sway-element');
    expect(swayElement).toBeTruthy();
  });
});
