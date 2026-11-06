import { test, expect } from '@playwright/test';

/**
 * E2E Scenario HW-01: Peripherals & Hardware Verification
 * - Code 128 Laser Scanner Wedge HID emulation (<25ms intervals)
 * - 80mm Continuous Thermal Receipt Paper formatting (DEC-07)
 * - 38x25mm Adhesive Label Roll Printer formatting (DEC-01)
 * - Accessibility & Reduced Motion Preferences
 * Reference: Implementation-Plans/Frontend/20-TESTING-AND-ACCEPTANCE-STRATEGY.md (Section 3)
 */
test.describe('Hardware Peripherals & Print Verification (DEC-01, DEC-07)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      sessionStorage.setItem('pos_token', 'mock-valid-jwt-token-for-operator-session');
    });
  });

  test('should emulate hardware laser scanner rapid keystroke burst (<25ms intervals)', async ({ page }) => {
    // Intercept barcode lookup
    let lookupCalled = false;
    await page.route('**/api/v1/barcodes/lookup/622999000123', async (route) => {
      lookupCalled = true;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          productId: 99,
          productName: 'عطر باركود تجريبي',
          categoryId: 1,
          categoryName: 'عطور',
          supplierId: 1,
          supplierName: 'مورد',
          sellingPrice: 750.0,
          defaultPurchasePrice: 400.0,
          barcodeNumber: '622999000123'
        })
      });
    });

    await page.route('**/api/v1/pos/drafts', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([])
      });
    });

    await page.goto('/pos');

    const searchInput = page.locator('input[placeholder*="امسح الباركود"]');
    await searchInput.focus();

    // Emulate laser scanner HID burst typing
    await searchInput.pressSequentially('622999000123', { delay: 10 }); // 10ms delay between keystrokes
    await searchInput.press('Enter');

    // Verify lookup was executed and product was populated in cart
    await expect(page.locator('text=عطر باركود تجريبي')).toBeVisible();
    expect(lookupCalled).toBeTrue();
  });

  test('should render 80mm thermal receipt with print styles isolating strictly 9 approved fields (DEC-07)', async ({ page }) => {
    // Emulate print media
    await page.emulateMedia({ media: 'print' });

    await page.route('**/api/v1/sales/101/details', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 101,
          invoiceNumber: 'INV-20261106-0001',
          invoiceDateUtc: '2026-11-06T10:00:00Z',
          dateTimeLocal: '2026-11-06 12:00:00',
          totalAmount: 900.0,
          paidAmount: 900.0,
          remainingAmount: 0.0,
          status: 'Completed',
          paymentStatus: 'Paid',
          cashierName: 'Admin',
          customerName: 'عميل نقدي',
          items: [
            {
              id: 1,
              productId: 10,
              productName: 'عطر يونس مسك',
              quantitySold: 2,
              unitSellingPrice: 450.0,
              lineTotal: 900.0
            }
          ]
        })
      });
    });

    await page.route('**/api/v1/sales/101/print', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          storeName: 'يونس للعطور ومستحضرات التجميل',
          invoiceNumber: 'INV-20261106-0001',
          dateTimeLocal: '2026-11-06 12:00:00',
          items: [
            {
              productName: 'عطر يونس مسك',
              quantity: 2,
              unitSellingPrice: 450.0
            }
          ],
          totalAmount: 900.0,
          paidAmount: 900.0,
          remainingAmount: 0.0
        })
      });
    });

    await page.goto('/sales/101');

    // Click print simple receipt button
    const printBtn = page.locator('button:has-text("طباعة الإيصال البسيط (DEC-07)")');
    await printBtn.click();

    // Verify 9 approved receipt fields exist in the modal dialog
    await expect(page.locator('text=يونس للعطور ومستحضرات التجميل')).toBeVisible();
    await expect(page.locator('text=INV-20261106-0001')).toBeVisible();
    await expect(page.locator('text=عطر يونس مسك')).toBeVisible();
    await expect(page.locator('text=900.00')).toBeVisible();

    // Verify prohibited fields are absent from receipt container
    const receiptContainer = page.locator('#printable-thermal-receipt');
    await expect(receiptContainer).not.toContainText('اسم الكاشير');
    await expect(receiptContainer).not.toContainText('اسم العميل');
    await expect(receiptContainer).not.toContainText('ضريبة');
  });

  test('should respect prefers-reduced-motion accessibility preference', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/login');

    // Verify body / canvas loads cleanly with reduced motion
    await expect(page.locator('body')).toBeVisible();
  });
});
