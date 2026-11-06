import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { TokenStorageService } from '../services/token-storage.service';
import { ProblemDetails, ParsedApiError } from '../models/problem-details.model';

/**
 * Helper function to parse ASP.NET Core 10 RFC 7807 Problem Details
 * from an HttpErrorResponse. Normalizes field keys for frontend form binding.
 */
export function parseProblemDetails(error: HttpErrorResponse): ParsedApiError {
  const status = error.status || 500;

  if (error.error && typeof error.error === 'object') {
    const raw = error.error as ProblemDetails;
    const fieldErrors: Record<string, string> = {};

    if (raw.errors && typeof raw.errors === 'object') {
      for (const [key, messages] of Object.entries(raw.errors)) {
        if (Array.isArray(messages) && messages.length > 0) {
          // Normalize key casing (camelCase) for form control binding
          const normalizedKey = key.charAt(0).toLowerCase() + key.slice(1);
          fieldErrors[normalizedKey] = messages[0];
        }
      }
    }

    return {
      status,
      title: raw.title || getFallbackTitleForStatus(status),
      detail: raw.detail || 'يرجى مراجعة البيانات المدخلة والمحاولة مجدداً.',
      fieldErrors,
      raw
    };
  }

  return {
    status,
    title: getFallbackTitleForStatus(status),
    detail: typeof error.error === 'string' && error.error.length > 0
      ? error.error
      : 'تعذر الاتصال بخادم المتجر. يرجى التحقق من اتصال الشبكة.',
    fieldErrors: {},
    raw: null
  };
}

function getFallbackTitleForStatus(status: number): string {
  switch (status) {
    case 400:
      return 'بيانات الطلب غير صالحة (Bad Request)';
    case 401:
      return 'انتهت صلاحية الجلسة أو غير مصرح (Unauthorized)';
    case 404:
      return 'العنصر المطلوب غير موجود (Not Found)';
    case 409:
      return 'تعارض في بيانات النظام (Conflict)';
    case 429:
      return 'تم تجاوز معدل المحاولات المسموح بها (Too Many Requests)';
    case 500:
      return 'خطأ داخلي في خادم النظام (Internal Server Error)';
    default:
      return `خطأ في معالجة الطلب (${status})`;
  }
}

/**
 * Functional HTTP Error Interceptor for Angular 19.
 * Parses RFC 7807 problem details and routes or notifies based on HTTP status codes.
 * Excludes /auth/login from 401 redirect logic to preserve user-friendly form error animations.
 * Reference: Implementation-Plans/Frontend/19-VALIDATION-AND-ERROR-HANDLING.md
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const tokenStorage = inject(TokenStorageService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const parsed = parseProblemDetails(error);

      switch (error.status) {
        case 400:
          // Bad Request - Handled by reactive forms or callers using parsed.fieldErrors
          break;

        case 401:
          // Unauthorized - Session expired or invalid token
          // Do not redirect if the request was to the login endpoint itself
          if (!req.url.includes('/auth/login')) {
            tokenStorage.clearToken();
            const rawUrl = router.url || '';
            const returnUrl = rawUrl && !rawUrl.startsWith('/login') ? rawUrl : '/dashboard';
            router.navigate(['/login'], {
              queryParams: { returnUrl }
            });
          }
          break;

        case 404:
          // Not Found - DEC-11 unreceived stock or missing entity
          break;

        case 409:
          // Conflict - Duplicate purchase invoice number (DEC-05), category, or phone
          break;

        case 429:
          // Too Many Requests - Auth rate limit triggered on IP address
          break;

        case 500:
          // Internal Server Error
          break;

        default:
          break;
      }

      // Re-throw with parsed error metadata attached
      return throwError(() => Object.assign(error, { parsedError: parsed }));
    })
  );
};
