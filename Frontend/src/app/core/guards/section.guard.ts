import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

/**
 * Functional Route Guard for Section-Based Authorization.
 * Checks whether the active authenticated user has permission for the specified section key
 * (or holds the Admin role which grants universal bypass).
 */
export function sectionGuard(...sectionKeys: string[]): CanActivateFn {
  return (route, state) => {
    const authService = inject(AuthService);
    const toast = inject(ToastService);
    const router = inject(Router);

    if (!authService.isAuthenticated()) {
      return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
    }

    if (sectionKeys.some(key => authService.hasSection(key))) {
      return true;
    }

    toast.error('عفواً، لا تمتلك صلاحية الوصول لهذا القسم');

    // Attempt to redirect to an accessible fallback route
    if (authService.hasSection('Sales')) {
      return router.createUrlTree(['/pos']);
    } else if (authService.hasSection('Dashboard')) {
      return router.createUrlTree(['/dashboard']);
    } else if (authService.hasSection('Products')) {
      return router.createUrlTree(['/products']);
    } else if (authService.hasSection('Purchases') || authService.hasSection('Suppliers')) {
      return router.createUrlTree(['/purchases']);
    }

    return router.createUrlTree(['/login']);
  };
}

/**
 * Functional Route Guard for Admin-Only features (e.g. User Management).
 */
export const adminGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const toast = inject(ToastService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }

  if (authService.isAdmin()) {
    return true;
  }

  toast.error('عفواً، هذه الصفحة مخصصة لمدير النظام فقط');
  return router.createUrlTree(['/']);
};
