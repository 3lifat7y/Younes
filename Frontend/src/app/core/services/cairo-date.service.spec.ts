import { TestBed } from '@angular/core/testing';
import { CairoDateService } from './cairo-date.service';

describe('CairoDateService', () => {
  let service: CairoDateService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [CairoDateService]
    });
    service = TestBed.inject(CairoDateService);
  });

  afterEach(() => {
    service.ngOnDestroy();
  });

  it('should be created and produce formatted Cairo date time', () => {
    expect(service).toBeTruthy();
    const formatted = service.formatCurrentTime();
    expect(formatted).toBeTruthy();
    expect(typeof formatted).toBe('string');
  });

  it('should format date only in Cairo timezone', () => {
    const formattedDate = service.formatDateOnly(new Date('2026-11-05T12:00:00Z'));
    expect(formattedDate).toBeTruthy();
  });
});
