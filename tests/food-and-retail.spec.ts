import { test, expect } from '@playwright/test';

const BASE_URL = 'https://everybazar.everything-local.workers.dev';

test.describe('Food & Dining vs Retail Shopping Separation', () => {
  test('desktop nav shows Shop, Food, Pharmacy, Services, Wholesale', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    const nav = page.locator('nav[aria-label="Primary navigation"]');
    await expect(nav).toBeVisible();
    for (const label of ['Shop', 'Food', 'Pharmacy', 'Services', 'Wholesale']) {
      await expect(nav.getByRole('button', { name: label })).toBeVisible();
    }
  });

  test('Explore by Category excludes restaurant and service categories', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    const grid = page.locator('section[aria-label="Explore Categories"]');
    await expect(grid).toBeVisible({ timeout: 15000 });
    await expect(grid.getByText('Food Delivery')).toHaveCount(0);
    await expect(grid.getByText('Home Services')).toHaveCount(0);
    await expect(grid.getByText('Sweet Shops & Mithai')).toHaveCount(0);
  });

  test('Food & Dining section and Sweet Shops & Bakeries render separately below retail', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    const foodSection = page.locator('#food-dining-section');
    await expect(foodSection).toBeVisible({ timeout: 15000 });
    await expect(foodSection.getByText('Discover restaurants, cafes and local food favourites near you.')).toBeVisible();
    await expect(foodSection.getByText('North Indian').first()).toBeVisible();
    await expect(foodSection.getByText('Jain Food').first()).toBeVisible();
    await expect(foodSection.getByText('DEMO LISTING').first()).toBeVisible();

    const sweetsSection = page.locator('#sweet-shops-bakeries-section');
    await expect(sweetsSection).toBeVisible();
    await expect(sweetsSection.getByText('Sweet Shops & Bakeries')).toBeVisible();
  });

  test('Clicking Food tab opens dedicated Food & Dining page and restaurant menu modal uses separate cart', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    const nav = page.locator('nav[aria-label="Primary navigation"]');
    await nav.getByRole('button', { name: 'Food' }).click();

    // Retail category grid should not be visible on dedicated Food page
    await expect(page.locator('section[aria-label="Explore Categories"]')).toHaveCount(0);
    const foodSection = page.locator('#food-dining-section');
    await expect(foodSection).toBeVisible();

    // Open first restaurant menu
    await foodSection.getByText('View Menu').first().click();
    await expect(page.getByText('Separate Restaurant Cart')).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: '+ ADD' }).first().click();
    await expect(page.getByText('Place Restaurant Order')).toBeVisible();

    // Verify retail Cart button in header still shows 0 items (no count badge)
    await expect(page.getByRole('button', { name: 'Shopping cart, 0 items' })).toBeVisible();
  });
});
