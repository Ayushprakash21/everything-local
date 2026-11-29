import { test, expect } from '@playwright/test';

const BASE_URL = 'https://everybazar.everything-local.workers.dev';
const API_BASE = 'https://everything-local-api.everything-local.workers.dev';

test.describe('EveryBazaar Admin Console Left Sidebar & RBAC', () => {
  test('Backend RBAC enforces 403 on unauthenticated admin console requests', async ({ request }) => {
    const res = await request.get(`${API_BASE}/api/admin/console/overview`);
    expect(res.status()).toBe(403);
    const resUsers = await request.get(`${API_BASE}/api/admin/console/admin-users`);
    expect(resUsers.status()).toBe(403);
  });

  test('Direct /admin URL renders governance gate when logged out', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/admin`, { waitUntil: 'networkidle' });
    await expect(page.getByText('Central Governance Portal')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign In as Admin' })).toBeVisible();
  });

  test('Admin left sidebar, collapse, groups, URL routing, overview & zero console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.route('**/api/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user: {
            id: 'usr-demo-super-admin',
            name: 'Super Admin',
            email: 'admin@everythinglocal.in',
            phone: '9893000000',
            role: 'ADMIN',
          },
        }),
      });
    });

    await page.goto(`${BASE_URL}/admin`, { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      localStorage.setItem('el_token', 'playwright-admin-session');
    });
    await page.reload({ waitUntil: 'networkidle' });

    const sidebar = page.locator('aside[aria-label="Admin navigation sidebar"]');
    await expect(sidebar).toBeVisible({ timeout: 15000 });
    const box = await sidebar.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(240);

    // Screenshot desktop overview
    await page.screenshot({ path: 'tests/screenshots/admin-desktop-overview.png', fullPage: false });

    // Collapse & expand sidebar
    await page.getByRole('button', { name: 'Collapse sidebar' }).click();
    await expect(sidebar).toHaveCSS('width', '68px');
    await page.getByRole('button', { name: 'Expand sidebar' }).click();
    await expect(sidebar).toHaveCSS('width', '250px');

    // Navigate to Product Image Studio via sidebar
    await sidebar.getByRole('button', { name: 'Product Image Studio' }).click();
    await expect(page).toHaveURL(/\/admin\/product_imagery/);
    await expect(page.getByText('AI Commercial Product Imagery Studio')).toBeVisible({ timeout: 15000 });
    await page.screenshot({ path: 'tests/screenshots/admin-desktop-imagery.png', fullPage: false });

    // Navigate to Brands, Inventory, Categories
    await sidebar.getByRole('button', { name: 'Brands Management' }).click();
    await expect(page).toHaveURL(/\/admin\/brands/);
    await sidebar.getByRole('button', { name: 'Categories & Subcategories' }).click();
    await expect(page).toHaveURL(/\/admin\/categories/);

    // Browser back button works
    await page.goBack();
    await expect(page).toHaveURL(/\/admin\/brands/);

    // Mobile drawer test
    await page.setViewportSize({ width: 390, height: 844 });
    const menuBtn = page.getByRole('button', { name: 'Open admin menu' });
    await expect(menuBtn).toBeVisible();
    await menuBtn.click();
    await page.screenshot({ path: 'tests/screenshots/admin-mobile-drawer.png', fullPage: false });
    await page.getByRole('button', { name: 'Close admin sidebar' }).click();

    expect(errors).toHaveLength(0);
  });
});
