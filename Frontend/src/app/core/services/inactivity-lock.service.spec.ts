import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { InactivityLockService } from './inactivity-lock.service';
import { AuthService } from './auth.service';
import { LockService } from './lock.service';
import { SessionRestorationService } from './session-restoration.service';
import { CairoDateService } from './cairo-date.service';
import { ToastService } from './toast.service';

describe('InactivityLockService', () => {
  let service: InactivityLockService;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let lockServiceSpy: jasmine.SpyObj<LockService>;
  let restorationSpy: jasmine.SpyObj<SessionRestorationService>;
  let routerSpy: jasmine.SpyObj<Router>;
  let toastSpy: jasmine.SpyObj<ToastService>;
  let cairoDateSpy: jasmine.SpyObj<CairoDateService>;

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['isAuthenticated', 'clearSession']);
    lockServiceSpy = jasmine.createSpyObj('LockService', ['lockTerminal']);
    restorationSpy = jasmine.createSpyObj('SessionRestorationService', ['saveSnapshot']);
    routerSpy = jasmine.createSpyObj('Router', ['navigate'], { url: '/pos' });
    toastSpy = jasmine.createSpyObj('ToastService', ['showWarning']);
    cairoDateSpy = jasmine.createSpyObj('CairoDateService', ['formatCurrentTime']);

    cairoDateSpy.formatCurrentTime.and.returnValue('04:30:00 م');

    TestBed.configureTestingModule({
      providers: [
        InactivityLockService,
        { provide: AuthService, useValue: authServiceSpy },
        { provide: LockService, useValue: lockServiceSpy },
        { provide: SessionRestorationService, useValue: restorationSpy },
        { provide: Router, useValue: routerSpy },
        { provide: ToastService, useValue: toastSpy },
        { provide: CairoDateService, useValue: cairoDateSpy }
      ]
    });

    service = TestBed.inject(InactivityLockService);
  });

  afterEach(() => {
    service.ngOnDestroy();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should do nothing on executeLock if user is not authenticated', () => {
    authServiceSpy.isAuthenticated.and.returnValue(false);

    service.executeLock('AutoLock');

    expect(restorationSpy.saveSnapshot).not.toHaveBeenCalled();
    expect(lockServiceSpy.lockTerminal).not.toHaveBeenCalled();
    expect(authServiceSpy.clearSession).not.toHaveBeenCalled();
    expect(routerSpy.navigate).not.toHaveBeenCalled();
  });

  it('should execute AutoLock workflow when authenticated', () => {
    authServiceSpy.isAuthenticated.and.returnValue(true);

    service.executeLock('AutoLock');

    expect(restorationSpy.saveSnapshot).toHaveBeenCalledWith('/pos');
    expect(lockServiceSpy.lockTerminal).toHaveBeenCalledWith('AutoLock', '04:30:00 م');
    expect(authServiceSpy.clearSession).toHaveBeenCalled();
    expect(toastSpy.showWarning).toHaveBeenCalledWith('تم قفل نقطة البيع تلقائياً لعدم النشاط (10 دقائق)');
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { locked: 'auto' }
    });
  });

  it('should execute Manual lock workflow when authenticated', () => {
    authServiceSpy.isAuthenticated.and.returnValue(true);

    service.executeLock('Manual');

    expect(restorationSpy.saveSnapshot).toHaveBeenCalledWith('/pos');
    expect(lockServiceSpy.lockTerminal).toHaveBeenCalledWith('Manual', '04:30:00 م');
    expect(authServiceSpy.clearSession).toHaveBeenCalled();
    expect(toastSpy.showWarning).toHaveBeenCalledWith('تم قفل نقطة البيع يدوياً');
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { locked: 'manual' }
    });
  });

  it('should record activity without error', () => {
    expect(() => service.recordActivity()).not.toThrow();
  });
});
