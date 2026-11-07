import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { AppShellComponent } from './layout/shell/app-shell.component';

// Eagerly loaded feature components for optimized single/compact bundle production
import { SystemPinLoginComponent } from './features/auth/system-pin-login.component';
import { DashboardOverviewComponent } from './features/dashboard/dashboard-overview.component';
import { PosCashierRegisterComponent } from './features/pos/pos-cashier-register.component';
import { SalesHistoryListComponent } from './features/sales/sales-history-list.component';
import { OutstandingInvoicesListComponent } from './features/sales/outstanding-invoices-list.component';
import { OutstandingPaymentCollectionComponent } from './features/sales/outstanding-payment-collection.component';
import { SalesInvoiceDetailsComponent } from './features/sales/sales-invoice-details.component';
import { ProductsListComponent } from './features/products/products-list.component';
import { ProductCreateComponent } from './features/products/product-create.component';
import { ProductDetailsComponent } from './features/products/product-details.component';
import { ProductEditComponent } from './features/products/product-edit.component';
import { InventoryListComponent } from './features/inventory/inventory-list.component';
import { ProductStockDetailsComponent } from './features/inventory/product-stock-details.component';
import { PurchasesListComponent } from './features/purchases/purchases-list.component';
import { PurchaseCreateEditDraftComponent } from './features/purchases/purchase-create-edit-draft.component';
import { PurchaseDetailsComponent } from './features/purchases/purchase-details.component';
import { CustomersListComponent } from './features/customers/customers-list.component';
import { CustomerDetailsComponent } from './features/customers/customer-details.component';
import { CategoriesListComponent } from './features/categories/categories-list.component';
import { SuppliersListComponent } from './features/suppliers/suppliers-list.component';
import { ReturnsWorkflowComponent } from './features/returns/returns-workflow.component';
import { SettingsOverviewComponent } from './features/settings/settings-overview.component';
import { ChangeSystemPinComponent } from './features/settings/change-system-pin.component';

/**
 * Application Route Tree for Younes Perfumes & Cosmetics POS
 * Authenticated routes are framed by the AppShellComponent layout.
 * Optimized with eager component resolution to generate a compact, unified production bundle
 * suitable for hosts requiring manual file manager uploads without dozens of fragmented chunks.
 * Reference: Implementation-Plans/Frontend/05-SHARED-LAYOUT-AND-NAVIGATION/NAVIGATION-PLAN.md
 */
export const routes: Routes = [
  // Public Route: Shared System PIN Quick Login (Phase 03)
  {
    path: 'login',
    component: SystemPinLoginComponent,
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
        component: DashboardOverviewComponent,
      },

      // Cashier POS Register & Sales Workspace (Phase 08)
      {
        path: 'pos',
        children: [
          {
            path: '',
            component: PosCashierRegisterComponent,
          },
          {
            path: ':draftId',
            component: PosCashierRegisterComponent,
          }
        ]
      },

      // Historical Sales Review & Auditing (Phase 09)
      {
        path: 'sales',
        children: [
          {
            path: '',
            component: SalesHistoryListComponent,
          },
          // Outstanding Sales Credit Invoices & Payments (Phase 10)
          {
            path: 'credit',
            children: [
              {
                path: '',
                component: OutstandingInvoicesListComponent,
              },
              {
                path: ':id/pay',
                component: OutstandingPaymentCollectionComponent,
              }
            ]
          },
          {
            path: ':id',
            component: SalesInvoiceDetailsComponent,
          }
        ]
      },

      // Products Catalog & Code 128 Barcodes (Phase 05)
      {
        path: 'products',
        children: [
          {
            path: '',
            component: ProductsListComponent,
          },
          {
            path: 'create',
            component: ProductCreateComponent,
          },
          {
            path: ':id',
            component: ProductDetailsComponent,
          },
          {
            path: ':id/edit',
            component: ProductEditComponent,
          }
        ]
      },

      // Physical Inventory Monitoring (Phase 07)
      {
        path: 'inventory',
        children: [
          {
            path: '',
            component: InventoryListComponent,
          },
          {
            path: ':productId',
            component: ProductStockDetailsComponent,
          }
        ]
      },

      // Purchases & Goods Receiving (Phase 06)
      {
        path: 'purchases',
        children: [
          {
            path: '',
            component: PurchasesListComponent,
          },
          {
            path: 'create',
            component: PurchaseCreateEditDraftComponent,
          },
          {
            path: ':id',
            component: PurchaseDetailsComponent,
          },
          {
            path: ':id/edit',
            component: PurchaseCreateEditDraftComponent,
          }
        ]
      },

      // Customers Registry & Independent Balance Management (Phase 11)
      {
        path: 'customers',
        children: [
          {
            path: '',
            component: CustomersListComponent,
          },
          {
            path: ':id',
            component: CustomerDetailsComponent,
          }
        ]
      },

      // Categories Master Data (Phase 04)
      {
        path: 'categories',
        component: CategoriesListComponent,
      },

      // Suppliers Master Data & Vendor Registry (Phase 04)
      {
        path: 'suppliers',
        component: SuppliersListComponent,
      },

      // Sales Returns & Refunds (Pending Backend Extension GAP-01)
      {
        path: 'returns',
        component: ReturnsWorkflowComponent,
      },

      // System Security & Settings (DEC-13 Shared System PIN)
      {
        path: 'settings',
        children: [
          {
            path: '',
            component: SettingsOverviewComponent,
          },
          {
            path: 'pin',
            component: ChangeSystemPinComponent,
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
