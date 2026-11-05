# Screen Implementation Plan: Change Credentials Screen
## Younes Perfumes & Cosmetics POS System (يونس للعطور ومستحضرات التجميل)

**Document Reference:** `Implementation-Plans/Frontend/16-SETTINGS/SCREENS/CHANGE-CREDENTIALS-SCREEN.md`  
**Module:** Settings & User Administration (`16-SETTINGS`)  
**Screen Name:** Change Username & Password  
**Route:** `/settings/credentials`  
**Author:** Senior Frontend Architect & Security Engineer  
**Date:** November 5, 2026  
**Status:** Approved Implementation Plan  

---

## A. Screen Overview

- **Screen Name**: Change Credentials Screen (`ChangeCredentialsScreen.tsx`)
- **Module:** Settings & Security
- **Purpose**: Enables the currently authenticated user to update their account credentials. Houses two independent security forms: changing the login username (**REQ-SET-01**) and changing the login password (**REQ-SET-02**), both protected by mandatory current password verification.
- **Route**: `/settings/credentials`
- **User Roles**: Cashier, Administrator (all authenticated users).
- **Requirement References**: `REQ-SET-01`, `REQ-SET-02`, `DEC-12`.

---

## B. Screen Structure

```text
+-----------------------------------------------------------------------------------------+
| [CREDENTIALS HEADER]                                                                    |
| - Back Link: [<- العودة إلى الإعدادات]                                                  |
| - Title: تغيير بيانات الدخول (اسم المستخدم وكلمة المرور)                                |
+-----------------------------------------------------------------+-----------------------+
| [LEFT 50%: CHANGE USERNAME FORM (REQ-SET-01)]                   | [RIGHT 50%: PASSWORD] |
|                                                                 |                       |
|  [CHANGE USERNAME CARD]                                         | [CHANGE PASSWORD CARD]|
|                                                                 |                       |
|  كلمة المرور الحالية (Current Password) *                       | كلمة المرور الحالية * |
|  [ ••••••••••••••••••                                    ]      | [ •••••••••••••••••• ]|
|                                                                 |                       |
|  اسم المستخدم الجديد (New Username) *                           | كلمة المرور الجديدة * |
|  [ ahmed_pos                                             ]      | [ •••••••••••••••••• ]|
|  (يجب أن يكون فريداً وغير مستخدم)                               | (6 أحرف على الأقل)    |
|                                                                 |                       |
|  [ حفظ اسم المستخدم الجديد ]                                    | تأكيد كلمة المرور *   |
|                                                                 | [ •••••••••••••••••• ]|
|                                                                 |                       |
|                                                                 | [ تحديث كلمة المرور ] |
+-----------------------------------------------------------------+-----------------------+
```

---

## C. Design Requirements

- **Canvas Background**: Deep Plum (`#100B18`).
- **Cards**: Muted Purple background (`#30213D`), Purple Border (`#453157`), rounded $16\text{ px}$.
- **Inputs**: Dark Purple background (`#1C1426`), Off White text (`#F4EFF8`), focus ring in Golden Yellow (`#F2BE45`).
- **Submit Buttons**: Golden Yellow (`#F2BE45`) with Dark Purple text (`#1C1426`).

---

## D. User Interactions

1. **Change Username Flow**:
   - User types current password and new desired username.
   - Submits `POST /api/v1/auth/change-username`.
   - On success: toast confirms "تم تغيير اسم المستخدم بنجاح".
2. **Change Password Flow**:
   - User types current password, new password, and confirms new password.
   - Submits `POST /api/v1/auth/change-password`.
   - On success: toast confirms "تم تحديث كلمة المرور بنجاح".

---

## E. Data Requirements

### API Contracts:
1. **Change Username**: `POST /api/v1/auth/change-username`
   - Request Body:
     ```json
     {
       "currentPassword": "CurrentPassword123!",
       "newUsername": "ahmed_pos"
     }
     ```
   - Response: `204 NoContent`.
2. **Change Password**: `POST /api/v1/auth/change-password`
   - Request Body:
     ```json
     {
       "currentPassword": "CurrentPassword123!",
       "newPassword": "NewSecurePassword456!"
     }
     ```
   - Response: `204 NoContent`.

---

## F. Validation & Security Rules

- **Current Password Required**: Both forms require valid current password verification on backend. Wrong password returns 400 Bad Request.
- **Username Uniqueness**: Duplicate username returns 409 Conflict: "Username is already taken."
- **Password Confirmation**: Client schema verifies `newPassword === confirmPassword`.

---

## G. Screen States

1. **Initial**: Both forms blank with password masking active.
2. **Submitting (Username)**: Spinner on username button.
3. **Submitting (Password)**: Spinner on password button.
4. **Success**: Form fields reset; success notification displayed.
5. **Error**: Field-level validation or server error feedback.

---

## H. Dependencies

- **Components**: `<Button />`, `<Input />`, `<Card />`.
- **API**: `authApi.changeUsername`, `authApi.changePassword`.

---

## I. Implementation Tasks

1. **Task 16-02-01**: Build `ChangeCredentialsScreen.tsx` two-column layout.
2. **Task 16-02-02**: Implement Zod validation schemas for both forms.
3. **Task 16-02-03**: Integrate mutation hooks and handle 409 Conflict.

---

## J. Acceptance Criteria

- Authenticated user can change their username and password independently.
- Incorrect current password fails validation cleanly without session disruption.
- Duplicate usernames display clear Arabic conflict error.
