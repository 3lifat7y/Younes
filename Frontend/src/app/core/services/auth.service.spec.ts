import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { TokenStorageService } from './token-storage.service';
import { environment } from '../../../environments/environment';
import { LoginResponseDto } from '../models/auth.models';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let tokenStorage: TokenStorageService;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    const routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        TokenStorageService,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: routerSpy }
      ]
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    tokenStorage = TestBed.inject(TokenStorageService);
    router = TestBed.inject(Router) as jasmine.SpyObj<Router>;

    tokenStorage.clearToken();
    sessionStorage.clear();
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should authenticate with PIN, store token and session claims', () => {
    const mockResponse: LoginResponseDto = {
      token: 'jwt-pos-token-12345',
      username: 'System',
      role: 'Admin',
      expiresAtUtc: '2026-11-05T20:00:00Z'
    };

    service.loginWithPin('123456').subscribe((res) => {
      expect(res).toEqual(mockResponse);
    });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ pin: '123456' });

    req.flush(mockResponse);

    expect(tokenStorage.getToken()).toBe('jwt-pos-token-12345');
    expect(service.userRole()).toBe('Admin');
    expect(service.username()).toBe('System');
    expect(service.expiresAtUtc()).toBe('2026-11-05T20:00:00Z');
    expect(service.isAuthenticated()).toBeTrue();
  });

  it('should call GET /api/v1/auth/me on getCurrentUser()', () => {
    const mockProfile = { id: 1, name: 'System Admin' };

    service.getCurrentUser().subscribe((res) => {
      expect(res).toEqual(mockProfile);
    });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/me`);
    expect(req.request.method).toBe('GET');

    req.flush(mockProfile);
  });

  it('should clear token and session claims on clearSession()', () => {
    tokenStorage.setToken('jwt-pos-token-12345');
    service.userRole.set('Admin');
    service.username.set('System');

    service.clearSession();

    expect(tokenStorage.getToken()).toBeNull();
    expect(service.userRole()).toBeNull();
    expect(service.username()).toBeNull();
    expect(service.expiresAtUtc()).toBeNull();
    expect(service.isAuthenticated()).toBeFalse();
  });

  it('should clear session and navigate to /login on logout()', () => {
    tokenStorage.setToken('jwt-pos-token-12345');
    service.logout();

    expect(tokenStorage.getToken()).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
