import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TouchKeypadComponent } from './touch-keypad.component';

describe('TouchKeypadComponent', () => {
  let component: TouchKeypadComponent;
  let fixture: ComponentFixture<TouchKeypadComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TouchKeypadComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(TouchKeypadComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render 12 keys (1-9, C, 0, Backspace)', () => {
    const buttons = fixture.nativeElement.querySelectorAll('button');
    expect(buttons.length).toBe(12);
  });

  it('should emit keyPress event with correct key value', () => {
    let pressedKey = '';
    component.keyPress.subscribe((key) => {
      pressedKey = key;
    });

    const firstButton = fixture.nativeElement.querySelector('button');
    firstButton.click();
    expect(pressedKey).toBe('1');
  });
});
