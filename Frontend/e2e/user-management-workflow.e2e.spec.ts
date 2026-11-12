import { test, expect } from '@playwright/test';

test.describe('User Management End-to-End Workflows & Routing Isolation', () => {
  let currentAdminUser = {
    token: 'jwt-admin-token-mock',
    id: 1,
    userId: 1,
    fullName: 'المدير العام',
    phoneNumber: '01004799796',
    role: 'Admin',
    assignedSections: ['Dashboard', 'Sales', 'Products', 'Inventory', 'Purchases', 'Categories', 'Customers', 'Settings'],
    expiresAtUtc: '2026-11-20T10:00:00Z'
  };

  const mockSections = [
    { key: 'Dashboard', title: 'لوحة التحكم', description: 'مؤشرات الأداء' },
    { key: 'Sales', title: 'المبيعات ونقاط البيع', description: 'الكاشير والفواتير' },
    { key: 'Products', title: 'دليل المنتجات والباركود', description: 'المنتجات والأسعار' },
    { key: 'Inventory', title: 'مراقبة المخزون والتنبيهات', description: 'المستودع' },
    { key: 'Purchases', title: 'المشتريات والتوريد', description: 'الموردين' },
    { key: 'Categories', title: 'التصنيفات والماركات', description: 'الأصناف' },
    { key: 'Customers', title: 'سجل العملاء والأرصدة', description: 'العملاء' },
    { key: 'Settings', title: 'إعدادات النظام', description: 'الإعدادات والأمان' }
  ];

  let currentUsersList = [
    {
      id: 1,
      fullName: 'المدير العام',
      phoneNumber: '01004799796',
      role: 'Admin',
      isActive: true,
      assignedSections: ['Dashboard', 'Sales', 'Products', 'Inventory', 'Purchases', 'Categories', 'Customers', 'Settings'],
      createdAtUtc: '2026-11-01T10:00:00Z'
    },
    {
      id: 2,
      fullName: 'أحمد كاشير',
      phoneNumber: '01011223344',
      role: 'User',
      isActive: true,
      assignedSections: ['Sales', 'Products'],
      createdAtUtc: '2026-11-05T12:00:00Z'
    }
  ];

  test.beforeEach(async ({ page }) => {
    currentAdminUser = {
      token: 'jwt-admin-token-mock',
      id: 1,
      userId: 1,
      fullName: 'المدير العام',
      phoneNumber: '01004799796',
      role: 'Admin',
      assignedSections: ['Dashboard', 'Sales', 'Products', 'Inventory', 'Purchases', 'Categories', 'Customers', 'Settings'],
      expiresAtUtc: '2026-11-20T10:00:00Z'
    };

    currentUsersList = [
      {
        id: 1,
        fullName: 'المدير العام',
        phoneNumber: '01004799796',
        role: 'Admin',
        isActive: true,
        assignedSections: ['Dashboard', 'Sales', 'Products', 'Inventory', 'Purchases', 'Categories', 'Customers', 'Settings'],
        createdAtUtc: '2026-11-01T10:00:00Z'
      },
      {
        id: 2,
        fullName: 'أحمد كاشير',
        phoneNumber: '01011223344',
        role: 'User',
        isActive: true,
        assignedSections: ['Sales', 'Products'],
        createdAtUtc: '2026-11-05T12:00:00Z'
      }
    ];

    // Mock user login and token storage
    await page.addInitScript((adminData) => {
      sessionStorage.setItem('younes_pos_jwt_token', adminData.token);
      localStorage.setItem('younes_pos_jwt_token', adminData.token);
      sessionStorage.setItem('younes_pos_user_info', JSON.stringify(adminData));
      localStorage.setItem('younes_pos_user_info', JSON.stringify(adminData));
    }, currentAdminUser);

    // Mock API calls
    await page.route('**/api/v1/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(currentAdminUser)
      });
    });

    await page.route('**/api/v1/users/sections', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockSections)
      });
    });

    await page.route('**/api/v1/users?**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          totalCount: currentUsersList.length,
          items: currentUsersList,
          pageNumber: 1,
          pageSize: 50
        })
      });
    });

    await page.route('**/api/v1/users', async (route) => {
      if (route.request().method() === 'POST') {
        const body = route.request().postDataJSON();
        const newUser = {
          id: currentUsersList.length + 1,
          fullName: body.fullName,
          phoneNumber: body.phoneNumber,
          role: body.role || 'User',
          isActive: true,
          assignedSections: body.assignedSections || ['Sales'],
          createdAtUtc: new Date().toISOString()
        };
        currentUsersList.push(newUser);
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify(newUser)
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            totalCount: currentUsersList.length,
            items: currentUsersList,
            pageNumber: 1,
            pageSize: 50
          })
        });
      }
    });

    await page.route('**/api/v1/users/**', async (route) => {
      const url = route.request().url();
      const method = route.request().method();
      const idMatch = url.match(/\/users\/(\d+)/);
      const id = idMatch ? Number(idMatch[1]) : 0;
      const targetUser = currentUsersList.find(u => u.id === id);

      if (url.endsWith('/sections') && method === 'PUT') {
        const body = route.request().postDataJSON();
        if (targetUser) {
          targetUser.assignedSections = body.sections;
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(targetUser)
        });
      } else if (url.endsWith('/status') && method === 'PUT') {
        const body = route.request().postDataJSON();
        if (targetUser) {
          targetUser.isActive = body.isActive;
        }
        await route.fulfill({ status: 204 });
      } else if (method === 'PUT') {
        const body = route.request().postDataJSON();
        if (targetUser) {
          targetUser.fullName = body.fullName;
          targetUser.phoneNumber = body.phoneNumber;
        }
        if (id === currentAdminUser.userId && targetUser) {
          currentAdminUser.fullName = targetUser.fullName;
          currentAdminUser.phoneNumber = targetUser.phoneNumber;
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(targetUser)
        });
      } else if (method === 'GET') {
        if (targetUser) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(targetUser)
          });
        } else {
          await route.fulfill({ status: 404 });
        }
      }
    });
  });

  test('Sidebar Isolation: navigating to /settings/users must NOT highlight /settings simultaneously', async ({ page }) => {
    await page.goto('/settings/users');
    await page.waitForLoadState('networkidle');

    // Sidebar Users link must be active
    const usersLink = page.locator('aside a[href="/settings/users"]');
    await expect(usersLink).toBeVisible();
    await expect(usersLink).toHaveClass(/active-nav-item/);

    // Sidebar System Settings link must NOT have active-nav-item
    const settingsLink = page.locator('aside a[href="/settings"]');
    await expect(settingsLink).toBeVisible();
    await expect(settingsLink).not.toHaveClass(/active-nav-item/);
  });

  test('Dedicated Page: Add User workflow at /settings/users/create occupies full main content area', async ({ page }) => {
    await page.goto('/settings/users');

    // Click Add New User button
    await page.click('text=إضافة مستخدم جديد');
    await expect(page).toHaveURL(/.*settings\/users\/create/);

    // Verify it is a dedicated page (not a modal)
    await expect(page.locator('main h1')).toContainText('إضافة مستخدم جديد للنظام');
    await expect(page.locator('nav[aria-label="مسار التنقل"]')).toBeVisible();

    // Fill form
    await page.fill('input[formControlName="fullName"]', 'سارة أحمد كاشير');
    await page.fill('input[formControlName="phoneNumber"]', '01022334455');
    await page.fill('input[formControlName="password"]', 'Password@1234');

    // Toggle Products section
    await page.click('text=دليل المنتجات والباركود');

    // Submit
    await page.click('button[type="submit"]');

    // Should redirect back to /settings/users
    await expect(page).toHaveURL(/.*settings\/users$/);
    await expect(page.locator('text=سارة أحمد كاشير')).toBeVisible();
  });

  test('Dedicated Page: Edit User workflow at /settings/users/:id/edit', async ({ page }) => {
    await page.goto('/settings/users/2/edit');
    await page.waitForLoadState('networkidle');

    // Verify dedicated page title and breadcrumbs
    await expect(page.locator('main h1')).toContainText('تعديل');
    await expect(page.locator('input[formControlName="fullName"]')).toHaveValue('أحمد كاشير');

    // Edit full name
    await page.fill('input[formControlName="fullName"]', 'أحمد كاشير الفرع الرئيسي');
    await page.click('button[type="submit"]');

    // Redirects to list and shows updated name
    await expect(page).toHaveURL(/.*settings\/users$/);
    await expect(page.locator('text=أحمد كاشير الفرع الرئيسي')).toBeVisible();
  });

  test('Dedicated Page: Edit Permissions workflow at /settings/users/:id/permissions', async ({ page }) => {
    await page.goto('/settings/users/2/permissions');
    await page.waitForLoadState('networkidle');

    // Verify dedicated page title
    await expect(page.locator('main h1')).toContainText('صلاحيات الوصول لأقسام النظام');
    await expect(page.locator('text=أحمد كاشير')).toBeVisible();

    // Toggle Inventory section
    await page.click('text=مراقبة المخزون والتنبيهات');

    // Save permissions
    await page.click('button:has-text("حفظ الصلاحيات المحددة")');

    // Redirects back to list
    await expect(page).toHaveURL(/.*settings\/users$/);
  });

  test('Super Admin Name Editing: updates full name on dedicated page and immediately updates top header', async ({ page }) => {
    await page.goto('/settings/users/1/edit');
    await page.waitForLoadState('networkidle');

    // Verify Super Admin page load
    await expect(page.locator('main h1')).toContainText('تعديل');
    await expect(page.locator('input[formControlName="fullName"]')).toHaveValue('المدير العام');

    // Update Super Admin full name
    await page.fill('input[formControlName="fullName"]', 'د. يونس - المدير العام');
    await page.click('button[type="submit"]');

    // Redirects to list and reflects new name in table
    await expect(page).toHaveURL(/.*settings\/users$/);
    await expect(page.locator('text=د. يونس - المدير العام')).toBeVisible();

    // Top header immediately updates operator display
    await expect(page.locator('header')).toContainText('د. يونس - المدير العام');
  });

  test('Invoice Creator Audit Trail: Displays "سجل الفاتورة بواسطة" in Sales Invoice Details', async ({ page }) => {
    const mockInvoiceDetails = {
      id: 101,
      invoiceNumber: 'INV-20261112-0101',
      invoiceDateTimeLocal: '12/11/2026 08:30 م',
      totalAmount: 1250,
      paidAmount: 1250,
      remainingAmount: 0,
      status: 'Completed',
      paymentStatus: 'Paid',
      customerName: 'كريم عادل',
      items: [
        {
          productId: 1,
          productName: 'عطر مسك الختام 100 مل',
          quantitySold: 1,
          sellingPricePerUnit: 1250,
          lineTotal: 1250
        }
      ],
      cashierUserName: 'أحمد كاشير',
      cashierPhoneNumber: '01011223344',
      recordedByUserName: 'أحمد كاشير الفرع الرئيسي'
    };

    await page.route('**/api/v1/sales/101/details', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockInvoiceDetails)
      });
    });

    await page.goto('/sales/101');
    await page.waitForLoadState('networkidle');

    // Verify creator attribution element
    const recordedByCard = page.locator('#invoiceRecordedBy');
    await expect(recordedByCard).toBeVisible();
    await expect(recordedByCard).toContainText('أحمد كاشير الفرع الرئيسي');
    await expect(page.locator('text=سجل الفاتورة بواسطة:')).toBeVisible();
  });
});
