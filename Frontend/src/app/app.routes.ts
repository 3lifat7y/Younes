import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { AppShellComponent } from './layout/shell/app-shell.component';

/**
 * Application Route Tree for Younes Perfumes & Cosmetics POS
 * Authenticated routes are framed by the AppShellComponent layout.
 * Reference: Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/NAVIGATION-PLAN.md
 */
export const routes: Routes = [
  // Public Route: Shared System PIN Quick Login (Phase 03)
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

      // Operational Dashboard & Daily Cairo Feed (Phase 04 / Phase 13)
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard-overview.component').then((m) => m.DashboardOverviewComponent),
      },

      // Cashier POS Register & Sales Workspace (Phase 08)
      {
        path: 'pos',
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

      // Historical Sales Review & Auditing (Phase 09)
      {
        path: 'sales',
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/sales/sales-history-list.component').then((m) => m.SalesHistoryListComponent),
          },
          // Outstanding Sales Credit Invoices & Payments (Phase 10)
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

      // Products Catalog & Code 128 Barcodes (Phase 05)
      {
        path: 'products',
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

      // Physical Inventory Monitoring (Phase 07)
      {
        path: 'inventory',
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

      // Purchases & Goods Receiving (Phase 06)
      {
        path: 'purchases',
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
          }
        ]
      },

      // Customers Registry & Independent Balance Management (Phase 11)
      {
        path: 'customers',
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

      // Categories Master Data (Phase 04)
      {
        path: 'categories',
        loadComponent: () =>
          import('./features/categories/categories-list.component').then((m) => m.CategoriesListComponent),
      },

      // Suppliers Master Data & Vendor Registry (Phase 04)
      {
        path: 'suppliers',
        loadComponent: () =>
          import('./features/suppliers/suppliers-list.component').then((m) => m.SuppliersListComponent),
      },

      // Sales Returns & Refunds (Pending Backend Extension GAP-01)
      {
        path: 'returns',
        loadComponent: () =>
          import('./features/returns/returns-workflow.component').then((m) => m.ReturnsWorkflowComponent),
      },

      // System Security & Settings (DEC-13 Shared System PIN)
      {
        path: 'settings',
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/settings/settings-overview.component').then((m) => m.SettingsOverviewComponent),
          },
          {
            path: 'pin',
            loadComponent: () =>
              import('./features/settings/change-system-pin.component').then((m) => m.ChangeSystemPinComponent),
          }
        ]
      }
    ]
  },

  // Fallback Wildcard Navigation
  {
    path: '**',
    redirectTo: ''
  }
];
