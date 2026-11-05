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
    API_ERR[Backend Returns HTTP Error Response] --> AXIOS_INTERCEPT[Axios Response Interceptor]
    
    AXIOS_INTERCEPT --> STATUS_BRANCH{HTTP Status Code}
    
    STATUS_BRANCH -->|400 Bad Request| PARSE_RFC[Parse RFC 7807 Problem Details<br>Extract errors dictionary]
    STATUS_BRANCH -->|401 Unauthorized| HANDLE_401[Invalid Token or PIN<br>Redirect to /login]
    STATUS_BRANCH -->|403 Forbidden| HANDLE_403[Access Denied<br>Show Alert Toast]
    STATUS_BRANCH -->|404 Not Found| HANDLE_404[Resource Missing / DEC-11 Notice]
    STATUS_BRANCH -->|409 Conflict| HANDLE_409[Duplicate Entity Index<br>e.g. DEC-05 Purchase Inv #]
    STATUS_BRANCH -->|429 Rate Limit| HANDLE_429[Auth Rate Limit Triggered<br>Show Cooldown Warning]
    STATUS_BRANCH -->|500 Server Error| HANDLE_500[Top-Level Error Banner / Log]
    
    PARSE_RFC --> FORM_BIND{Is Active Form Open?}
    FORM_BIND -->|Yes| SET_ERRORS[react-hook-form setError<br>Highlight invalid input in red]
    FORM_BIND -->|No| TOAST_ALERT[Render Global Error Toast]
```

---

## 2. RFC 7807 Problem Details Client Parser (`apiClient.ts`)

```typescript
export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  errors?: Record<string, string[]>;
}

export function parseProblemDetails(error: unknown): { title: string; detail: string; fieldErrors: Record<string, string> } {
  if (axios.isAxiosError(error) && error.response?.data) {
    const data = error.response.data as ProblemDetails;
    const fieldErrors: Record<string, string> = {};

    if (data.errors) {
      for (const [key, messages] of Object.entries(data.errors)) {
        // Normalize camelCase field names to form field keys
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
```

---

## 3. Client-Side Zod Schemas Mirroring FluentValidation

To provide instant validation feedback before making network requests, client forms use **Zod** schemas matching the backend FluentValidation rules:

### 3.1 Shared System PIN Schemas (`^[0-9]{6,8}$`)
```typescript
export const systemPinSchema = z.object({
  pin: z
    .string()
    .min(1, 'الرمز السري مطلوب.')
    .regex(/^[0-9]{6,8}$/, 'يجب أن يتكون رمز النظام من 6 إلى 8 أرقام فقط.')
});

export const changeSystemPinSchema = z.object({
  currentPin: z.string().optional(),
  newPin: z
    .string()
    .min(1, 'الرمز الجديد مطلوب.')
    .regex(/^[0-9]{6,8}$/, 'يجب أن يتكون رمز الدخول الجديد من 6 إلى 8 أرقام فقط.'),
  confirmPin: z.string().min(1, 'تأكيد الرمز مطلوب.')
}).refine((data) => data.newPin === data.confirmPin, {
  message: 'رمز الدخول الجديد وتأكيده غير متطابقين.',
  path: ['confirmPin']
});
```

### 3.2 Product Creation Schema (Decision 11: Zero Stock / Zero Barcode)
```typescript
export const createProductSchema = z.object({
  name: z.string().min(1, 'اسم المنتج مطلوب.').max(200, 'الاسم لا يتجاوز 200 حرف.'),
  categoryId: z.number().int().positive('يجب اختيار التصنيف.'),
  supplierId: z.number().int().positive('يجب اختيار المورد.'),
  defaultPurchasePrice: z.number().min(0, 'سعر الشراء الافتراضي يجب أن يكون 0 أو أكبر.'),
  sellingPrice: z.number().gt(0, 'سعر البيع للجمهور يجب أن يكون أكبر من صفر.')
  // Note: NO quantity or barcode fields allowed in schema!
});
```

### 3.3 Purchase Invoice Intake Schema (Decision 05: Unique Invoice Number)
```typescript
export const createPurchaseInvoiceSchema = z.object({
  invoiceNumber: z.string().min(1, 'رقم فاتورة المورد إلزامي وفريد.').max(100),
  supplierId: z.number().int().positive('يجب اختيار المورد.'),
  invoiceDate: z.string().min(1, 'تاريخ الفاتورة مطلوب.'),
  items: z.array(
    z.object({
      productId: z.number().int().positive(),
      quantity: z.number().int().gt(0, 'الكمية يجب أن تكون أكبر من صفر.'),
      actualPurchasePricePerUnit: z.number().gt(0, 'سعر الشراء الفعلي يجب أن يكون أكبر من صفر.')
    })
  ).min(1, 'يجب إضافة صنف واحد على الأقل في فاتورة المشتريات.')
});
```

### 3.4 Multi-Tender Payment Schema
```typescript
export const checkoutTenderSchema = z.object({
  cashAmount: z.number().min(0),
  walletAmount: z.number().min(0)
}).refine(data => (data.cashAmount + data.walletAmount) > 0, {
  message: 'يجب سداد جزء من المبلغ أو اختيار حفظ المسودة للعميل.',
  path: ['cashAmount']
});
```

---

## 4. HTTP Status Code Handling Matrix

| HTTP Status | Trigger Condition in POS Backend | Frontend Interceptor & UI Response |
| :---: | :--- | :--- |
| **400 BadRequest** | Validation failure (e.g. overpayment $\text{Paid} > \text{Total}$, invalid PIN length, or calling DELETE on received purchase DEC-06). | Maps `errors` object to React Hook Form field errors; displays localized toast. |
| **401 Unauthorized** | Expired JWT bearer token or wrong PIN. | Clears local token; displays toast: "انتهت صلاحية الجلسة أو الرمز غير صحيح — يرجى إدخال رمز PIN مجدداً"; navigates to `/login`. |
| **403 Forbidden** | Access denied by server policy (rarely encountered as all authenticated sessions hold the single `Admin` role). | Displays warning toast: "غير مصرح لك بتنفيذ هذه العملية". User remains on current screen. |
| **404 NotFound** | Unreceived product stock lookup (DEC-11) or missing draft ID. | Intercepts specifically for DEC-11 to display informative "غير مستلم بعد" badge rather than crash. |
| **409 Conflict** | Unique constraint violation (e.g. duplicate Purchase Invoice Number DEC-05, duplicate Phone Number, duplicate Category). | Highlights conflicting field in red with: "هذه القيمة مسجلة مسبقاً في النظام ويجب أن تكون فريدة". |
| **429 TooManyRequests** | Auth rate limiting triggered after multiple rapid requests on IP address. | Displays countdown alert: "تم تجاوز معدل محاولات الدخول المسموح — يرجى الانتظار ثوانٍ معدودة قبل المحاولة مجدداً". |
| **500 InternalServerError** | Unhandled server exception. | Error boundary captures crash, offering "إعادة المحاولة" button while keeping terminal alive. |

---

## 5. React Component Error Boundary

To prevent unexpected rendering exceptions from crashing the entire POS register during a live transaction:
- **`ErrorBoundary.tsx`**: Wraps the route outlet and individual complex widgets (e.g. Cart Table, Botanical Perfume Showcase).
- **Graceful Fallback**: Renders an isolated fallback card with a "تحديث المكون" button without losing uncommitted cashier input.
