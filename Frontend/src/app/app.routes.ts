import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { sectionGuard, adminGuard } from './core/guards/section.guard';
import { purchaseDraftDeactivateGuard } from './core/guards/purchase-draft-deactivate.guard';
import { AppShellComponent } from './layout/shell/app-shell.component';

/**
 * Application Route Tree for Younes Perfumes & Cosmetics POS
 * Optimized with Angular 19 route-level code splitting (loadComponent)
 * to deliver ultra-light initial JS bundle size and instant startup on low-end hardware.
 */
export const routes: Routes = [
  // Public Route: Phone & Password Login
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/system-pin-login.component').then((m) => m.SystemPinLoginComponent),
  },

  // Protected Routes Group: Authenticated Operations framed by AppShellComponent
  {
    path: '',
    component: AppShellComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard'
      },

      // Operational Dashboard & Daily Cairo Feed
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard-overview.component').then((m) => m.DashboardOverviewComponent),
        canActivate: [sectionGuard('Dashboard')]
      },

      // Cashier POS Register & Sales Workspace
      {
        path: 'pos',
        canActivate: [sectionGuard('Sales')],
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/pos/pos-cashier-register.component').then((m) => m.PosCashierRegisterComponent),
          },
          {
            path: ':draftId',
            loadComponent: () =>
              import('./features/pos/pos-cashier-register.component').then((m) => m.PosCashierRegisterComponent),
          }
        ]
      },

      // Historical Sales Review & Auditing
      {
        path: 'sales',
        canActivate: [sectionGuard('Sales')],
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/sales/sales-history-list.component').then((m) => m.SalesHistoryListComponent),
          },
          // Outstanding Sales Credit Invoices & Payments
          {
            path: 'credit',
            children: [
              {
                path: '',
                loadComponent: () =>
                  import('./features/sales/outstanding-invoices-list.component').then((m) => m.OutstandingInvoicesListComponent),
              },
              {
                path: ':id/pay',
                loadComponent: () =>
                  import('./features/sales/outstanding-payment-collection.component').then((m) => m.OutstandingPaymentCollectionComponent),
              }
            ]
          },
          {
            path: ':id',
            loadComponent: () =>
              import('./features/sales/sales-invoice-details.component').then((m) => m.SalesInvoiceDetailsComponent),
          }
        ]
      },

      // Products Catalog & Code 128 Barcodes
      {
        path: 'products',
        canActivate: [sectionGuard('Products')],
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/products/products-list.component').then((m) => m.ProductsListComponent),
          },
          {
            path: 'create',
            loadComponent: () =>
              import('./features/products/product-create.component').then((m) => m.ProductCreateComponent),
          },
          {
            path: ':id',
            loadComponent: () =>
              import('./features/products/product-details.component').then((m) => m.ProductDetailsComponent),
          },
          {
            path: ':id/edit',
            loadComponent: () =>
              import('./features/products/product-edit.component').then((m) => m.ProductEditComponent),
          }
        ]
      },

      // Physical Inventory Monitoring
      {
        path: 'inventory',
        canActivate: [sectionGuard('Inventory')],
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/inventory/inventory-list.component').then((m) => m.InventoryListComponent),
          },
          {
            path: ':productId',
            loadComponent: () =>
              import('./features/inventory/product-stock-details.component').then((m) => m.ProductStockDetailsComponent),
          }
        ]
      },

      // Purchases & Goods Receiving
      {
        path: 'purchases',
        canActivate: [sectionGuard('Purchases')],
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/purchases/purchases-list.component').then((m) => m.PurchasesListComponent),
          },
          {
            path: 'create',
            loadComponent: () =>
              import('./features/purchases/purchase-create-edit-draft.component').then((m) => m.PurchaseCreateEditDraftComponent),
            canDeactivate: [purchaseDraftDeactivateGuard]
          },
          {
            path: ':id',
            loadComponent: () =>
              import('./features/purchases/purchase-details.component').then((m) => m.PurchaseDetailsComponent),
          },
          {
            path: ':id/edit',
            loadComponent: () =>
              import('./features/purchases/purchase-create-edit-draft.component').then((m) => m.PurchaseCreateEditDraftComponent),
            canDeactivate: [purchaseDraftDeactivateGuard]
          }
        ]
      },

      // Customers Registry & Independent Balance Management
      {
        path: 'customers',
        canActivate: [sectionGuard('Customers')],
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/customers/customers-list.component').then((m) => m.CustomersListComponent),
          },
          {
            path: ':id',
            loadComponent: () =>
              import('./features/customers/customer-details.component').then((m) => m.CustomerDetailsComponent),
          }
        ]
      },

      // Categories Master Data
      {
        path: 'categories',
        loadComponent: () =>
          import('./features/categories/categories-list.component').then((m) => m.CategoriesListComponent),
        canActivate: [sectionGuard('Categories')]
      },

      // Suppliers Master Data & Vendor Registry
      {
        path: 'suppliers',
        loadComponent: () =>
          import('./features/suppliers/suppliers-list.component').then((m) => m.SuppliersListComponent),
        canActivate: [sectionGuard('Suppliers', 'Purchases')]
      },

      // Sales Returns & Refunds
      {
        path: 'returns',
        loadComponent: () =>
          import('./features/returns/returns-workflow.component').then((m) => m.ReturnsWorkflowComponent),
        canActivate: [sectionGuard('Sales')]
      },

      // System Security & Settings
      {
        path: 'settings',
        canActivate: [sectionGuard('Settings')],
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/settings/settings-overview.component').then((m) => m.SettingsOverviewComponent),
          },
          {
            path: 'profile',
            loadComponent: () =>
              import('./features/settings/user-profile-edit.component').then((m) => m.UserProfileEditComponent),
          },
          {
            path: 'users',
            canActivate: [adminGuard],
            children: [
              {
                path: '',
                loadComponent: () =>
                  import('./features/users/users-management.component').then((m) => m.UsersManagementComponent),
              },
              {
                path: 'create',
                loadComponent: () =>
                  import('./features/users/user-create.component').then((m) => m.UserCreateComponent),
              },
              {
                path: ':id/edit',
                loadComponent: () =>
                  import('./features/users/user-edit.component').then((m) => m.UserEditComponent),
              },
              {
                path: ':id/permissions',
                loadComponent: () =>
                  import('./features/users/user-permissions.component').then((m) => m.UserPermissionsComponent),
              }
            ]
          },
          {
            path: 'pin',
            redirectTo: ''
          }
        ]
      },
      {
        path: 'profile',
        redirectTo: 'settings/profile',
        pathMatch: 'full'
      }
    ]
  },

  // Fallback Wildcard Navigation
  {
    path: '**',
    redirectTo: ''
  }
];
