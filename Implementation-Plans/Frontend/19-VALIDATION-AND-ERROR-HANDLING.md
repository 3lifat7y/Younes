# Validation & Error Handling Architecture
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/19-VALIDATION-AND-ERROR-HANDLING.md`  
**Module:** Cross-Cutting Frontend Architecture  
**Author:** Senior Frontend Architect & Systems Engineer  
**Date:** November 5, 2026  
**Status:** Approved Architecture Baseline  

---

## 1. Overview & RFC 7807 Standard Compliance

The .NET 10 backend standardizes all error and validation responses on **RFC 7807 Problem Details for HTTP APIs** (`application/problem+json`). The frontend implements a unified error interceptor and translation pipeline to convert backend error objects into localized Arabic field-level errors, modal dialogs, or non-intrusive alert toasts.

```mermaid
graph TD
    API_ERR[Backend Returns HTTP Error Response] --> HTTP_INTERCEPT[Functional errorInterceptor (HttpInterceptorFn)]
    
    HTTP_INTERCEPT --> STATUS_BRANCH{HTTP Status Code}
    
    STATUS_BRANCH -->|400 Bad Request| PARSE_RFC[Parse RFC 7807 Problem Details<br>Extract errors dictionary]
    STATUS_BRANCH -->|401 Unauthorized| HANDLE_401[Invalid Token or PIN<br>AuthService clears session -> Router /login]
    STATUS_BRANCH -->|403 Forbidden| HANDLE_403[Access Denied<br>Show Alert Toast]
    STATUS_BRANCH -->|404 Not Found| HANDLE_404[Resource Missing / DEC-11 Notice]
    STATUS_BRANCH -->|409 Conflict| HANDLE_409[Duplicate Entity Index<br>e.g. DEC-05 Purchase Inv #]
    STATUS_BRANCH -->|429 Rate Limit| HANDLE_429[Auth Rate Limit Triggered<br>Show Cooldown Warning]
    STATUS_BRANCH -->|500 Server Error| HANDLE_500[Global Error Handler / Toast]
    
    PARSE_RFC --> FORM_BIND{Is Active Form Open?}
    FORM_BIND -->|Yes| SET_ERRORS[formGroup.get field .setErrors<br>Highlight invalid control]
    FORM_BIND -->|No| TOAST_ALERT[ToastService alerts user]
```

---

## 2. RFC 7807 Problem Details Client Parser (`error.interceptor.ts`)

```typescript
import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { ToastService } from '../services/toast.service';

export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  errors?: Record<string, string[]>;
}

export function parseProblemDetails(error: HttpErrorResponse): { title: string; detail: string; fieldErrors: Record<string, string> } {
  if (error.error && typeof error.error === 'object') {
    const data = error.error as ProblemDetails;
    const fieldErrors: Record<string, string> = {};

    if (data.errors) {
      for (const [key, messages] of Object.entries(data.errors)) {
        const normalizedKey = key.charAt(0).toLowerCase() + key.slice(1);
        fieldErrors[normalizedKey] = messages[0];
      }
    }

    return {
      title: data.title || 'حدث خطأ في معالجة الطلب',
      detail: data.detail || 'يرجى مراجعة البيانات المدخلة والمحاولة مجدداً.',
      fieldErrors
    };
  }

  return {
    title: 'خطأ في الاتصال',
    detail: 'تعذر الاتصال بخادم المتجر. يرجى التحقق من اتصال الشبكة.',
    fieldErrors: {}
  };
}

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const toastService = inject(ToastService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        authService.clearSession();
        router.navigate(['/login']);
        toastService.showError('انتهت صلاحية الجلسة أو الرمز غير صحيح — يرجى إدخال رمز PIN مجدداً');
      } else if (error.status === 403) {
        toastService.showWarning('غير مصرح لك بتنفيذ هذه العملية');
      } else if (error.status === 429) {
        toastService.showWarning('تم تجاوز معدل محاولات الدخول المسموح — يرجى الانتظار ثوانٍ معدودة');
      } else if (error.status >= 500) {
        toastService.showError('حدث خطأ في خادم النظام. يرجى المحاولة لاحقاً');
      }

      return throwError(() => error);
    })
  );
};
```

---

## 3. Angular Reactive Forms Mirroring FluentValidation Rules

Client forms use strongly-typed **Angular Reactive Forms** (`FormGroup`, `FormControl`, `FormArray`, `Validators`) and custom validator functions mirroring backend FluentValidation rules:

### 3.1 Shared System PIN Validators (`^[0-9]{6,8}$`)
```typescript
import { AbstractControl, ValidationErrors, ValidatorFn, FormGroup, FormControl, Validators } from '@angular/forms';

export const pinNumericPattern = /^[0-9]{6,8}$/;

export function pinValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return { required: true };
    return pinNumericPattern.test(control.value) ? null : { invalidPin: 'يجب أن يتكون رمز النظام من 6 إلى 8 أرقام فقط.' };
  };
}

export function pinMatchValidator(): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const newPin = group.get('newPin')?.value;
    const confirmPin = group.get('confirmPin')?.value;
    return newPin && confirmPin && newPin !== confirmPin ? { pinMismatch: 'رمز الدخول الجديد وتأكيده غير متطابقين.' } : null;
  };
}

// System PIN Login Form
export function createLoginForm(): FormGroup {
  return new FormGroup({
    pin: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, pinValidator()]
    })
  });
}

// Change System PIN Form
export function createChangePinForm(): FormGroup {
  return new FormGroup({
    currentPin: new FormControl<string>('', { nonNullable: true }),
    newPin: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, pinValidator()]
    }),
    confirmPin: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required]
    })
  }, { validators: [pinMatchValidator()] });
}
```

### 3.2 Product Creation Form (Decision 11: Zero Stock / Zero Barcode)
```typescript
export function createProductForm(): FormGroup {
  return new FormGroup({
    name: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(200)]
    }),
    categoryId: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(1)]
    }),
    supplierId: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(1)]
    }),
    defaultPurchasePrice: new FormControl<number>(0, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0)]
    }),
    sellingPrice: new FormControl<number>(0, {
      nonNullable: true,
      validators: [Validators.required, (c) => c.value > 0 ? null : { minPrice: 'سعر البيع يجب أن يكون أكبر من صفر' }]
    })
    // Note: Strictly NO quantity or barcode controls per DEC-03 and DEC-11
  });
}
```

### 3.3 Purchase Invoice Intake Form (Decision 05: Unique Invoice Number)
```typescript
import { FormArray } from '@angular/forms';

export function createPurchaseInvoiceForm(): FormGroup {
  return new FormGroup({
    invoiceNumber: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)]
    }),
    supplierId: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(1)]
    }),
    invoiceDate: new FormControl<string>(new Date().toISOString().substring(0, 10), {
      nonNullable: true,
      validators: [Validators.required]
    }),
    items: new FormArray<FormGroup>([], {
      validators: [(control) => (control as FormArray).length > 0 ? null : { noItems: true }]
    })
  });
}
```

### 3.4 Multi-Tender Payment Form
```typescript
export function createTenderForm(): FormGroup {
  return new FormGroup({
    cashAmount: new FormControl<number>(0, { nonNullable: true, validators: [Validators.min(0)] }),
    walletAmount: new FormControl<number>(0, { nonNullable: true, validators: [Validators.min(0)] })
  }, {
    validators: [(group) => {
      const cash = group.get('cashAmount')?.value || 0;
      const wallet = group.get('walletAmount')?.value || 0;
      return (cash + wallet) > 0 ? null : { zeroTender: 'يجب سداد جزء من المبلغ أو حفظ المسودة.' };
    }]
  });
}
```

---

## 4. HTTP Status Code Handling Matrix

| HTTP Status | Trigger Condition in POS Backend | Frontend Interceptor & UI Response |
| :---: | :--- | :--- |
| **400 BadRequest** | Validation failure (e.g. overpayment $\text{Paid} > \text{Total}$, invalid PIN length, or calling DELETE on received purchase DEC-06). | Maps `errors` object to Reactive Form `FormControl.setErrors()`; displays localized toast. |
| **401 Unauthorized** | Expired JWT bearer token or wrong PIN. | Clears local token via `AuthService.clearSession()`; displays toast; navigates to `/login`. |
| **403 Forbidden** | Access denied by server policy (rarely encountered as all authenticated sessions hold the single `Admin` role). | Displays warning toast: "غير مصرح لك بتنفيذ هذه العملية". User remains on current screen. |
| **404 NotFound** | Unreceived product stock lookup (DEC-11) or missing draft ID. | Intercepts specifically for DEC-11 to display informative "غير مستلم بعد" badge rather than crash. |
| **409 Conflict** | Unique constraint violation (e.g. duplicate Purchase Invoice Number DEC-05, duplicate Phone Number, duplicate Category). | Highlights conflicting form control with server error message: "هذه القيمة مسجلة مسبقاً في النظام ويجب أن تكون فريدة". |
| **429 TooManyRequests** | Auth rate limiting triggered after multiple rapid requests on IP address. | Displays countdown alert: "تم تجاوز معدل محاولات الدخول المسموح — يرجى الانتظار ثوانٍ معدودة قبل المحاولة مجدداً". |
| **500 InternalServerError** | Unhandled server exception. | Global error handler captures crash, offering "إعادة المحاولة" button while keeping terminal alive. |

---

## 5. Angular Global Error Handler

To prevent unexpected runtime exceptions from crashing the entire POS register during a live transaction:
- **`GlobalErrorHandler implements ErrorHandler`**: Provided at root (`{ provide: ErrorHandler, useClass: GlobalErrorHandler }`) to log uncaught exceptions and alert cashiers without breaking the UI view tree.
- **Graceful Fallback UI**: Reusable standalone component `<app-empty-state>` or error banner provides instant "إعادة المحاولة" action while preserving uncommitted cashier cart state in `PosTerminalStoreService`.
