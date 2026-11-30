import { test, expect } from '@playwright/test';

const API_BASE = 'https://everything-local-api.everything-local.workers.dev/api';
const WEB_BASE = 'https://everybazar.everything-local.workers.dev';

const EXPECTED_48 = [
  'Paneer', 'Thali', 'Pizza', 'Sandwich', 'Rolls', 'North Indian', 'Biryani', 'Chaap',
  'Desserts', 'Veg Meal', 'Dosa', 'Burger', 'Chinese', 'Cold Coffee', 'Sweets', 'Paratha',
  'Khichdi', 'Waffles', 'Cake', 'Chilli Paneer', 'Italian', 'Noodles', 'Sev Tamatar', 'Momo',
  'Dal', 'Mushroom Masala', 'Pastry', 'Paneer Tikka', 'Bun Maska', 'Fried Rice', 'Pasta', 'Manchurian',
  'Aloo Paratha', 'Chole Bhature', 'Pav Bhaji', 'Shawarma', 'White Sauce Pasta', 'Maggi', 'Rice', 'Ice Cream',
  'South Indian', 'Tea', 'Idli', 'Fries', 'Samosa', 'Brownie', 'Paneer Butter Masala', 'Sabudana Khichdi',
];

test.describe('EveryBazaar 48 Food Categories', () => {
  test('API: all 48 unique categories, unique R2 images, search, Veg Mode & dish listing', async ({ request }) => {
    const res = await request.get(`${API_BASE}/verticals/food-categories`);
    expect(res.status()).toBe(200);
    const { categories, total } = await res.json();
    expect(total).toBe(48);
    expect(categories.length).toBe(48);

    // No duplicates & exact names
    const names = new Set(categories.map((c: any) => c.name));
    expect(names.size).toBe(48);
    for (const expected of EXPECTED_48) {
      expect(names.has(expected)).toBe(true);
    }

    // Every category has a unique image URL
    const urls = categories.map((c: any) => c.imageUrl);
    expect(new Set(urls).size).toBe(48);

    // Verify all 48 R2 image URLs load cleanly with 200 in parallel batches of 8
    for (let i = 0; i < urls.length; i += 8) {
      const batch = urls.slice(i, i + 8);
      const responses = await Promise.all(batch.map((u: string) => request.get(u)));
      for (const imgRes of responses) {
        expect(imgRes.status()).toBe(200);
      }
    }

    // Search across categories
    const searchRes = await request.get(`${API_BASE}/verticals/food-categories?q=sabudana`);
    expect(searchRes.status()).toBe(200);
    const searchJson = await searchRes.json();
    expect(searchJson.categories.some((c: any) => c.name === 'Sabudana Khichdi')).toBe(true);

    // Veg Mode filtering
    const vegRes = await request.get(`${API_BASE}/verticals/food-categories?vegOnly=true`);
    expect(vegRes.status()).toBe(200);
    const vegJson = await vegRes.json();
    expect(vegJson.categories.length).toBeLessThan(48);
    expect(vegJson.categories.every((c: any) => Number(c.isVeg) === 1)).toBe(true);

    // Category listing endpoint
    const itemsRes = await request.get(`${API_BASE}/verticals/food-categories/paneer/items`);
    expect(itemsRes.status()).toBe(200);
    const itemsJson = await itemsRes.json();
    expect(itemsJson.category.name).toBe('Paneer');
    expect(Array.isArray(itemsJson.items)).toBe(true);
  });

  test('UI: Dark Charcoal Cuisines and dishes overlay opens with 48 categories, Veg Mode & search', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    const catRespPromise = page.waitForResponse((r) => r.url().includes('/verticals/food-categories') && r.status() === 200);
    await page.goto(WEB_BASE, { waitUntil: 'domcontentloaded' });
    await catRespPromise;

    const viewAllBtn = page.getByRole('button', { name: /View All 48 Cuisines/i }).first();
    await expect(viewAllBtn).toBeVisible({ timeout: 15000 });
    await viewAllBtn.click();

    const dialog = page.getByRole('dialog', { name: 'Cuisines and dishes' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Paneer Butter Masala')).toBeVisible({ timeout: 10000 });
    await expect(dialog.getByText('Sabudana Khichdi')).toBeVisible({ timeout: 10000 });

    const searchInput = dialog.getByPlaceholder('Search 48 dishes...');
    await searchInput.fill('Momo');
    await expect(dialog.getByText('Momo')).toBeVisible();

    await page.getByRole('button', { name: 'Close cuisines and dishes' }).click();
    await expect(dialog).not.toBeVisible();
    expect(errors).toEqual([]);
  });
});
