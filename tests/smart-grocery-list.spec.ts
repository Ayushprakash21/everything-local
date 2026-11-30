import { test, expect } from '@playwright/test';

const API_BASE = 'https://everything-local-api.everything-local.workers.dev/api';
const WEB_BASE = 'https://everybazar.everything-local.workers.dev';

test.describe('EveryBazaar AI Smart Grocery List', () => {
  test('API: auth, upload validation, Hindi/mixed OCR extraction, unit normalization, matching, 3-mode optimisation & idempotent cart merge', async ({
    request,
  }) => {
    // 1. Unauthenticated access must fail with 401
    const unauth = await request.get(`${API_BASE}/v1/smart-lists`);
    expect(unauth.status()).toBe(401);

    // 2. Register a fresh customer for isolated test
    const uniqueSuffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const regRes = await request.post(`${API_BASE}/auth/register`, {
      data: {
        name: 'SmartList Tester',
        email: `smartlist_${uniqueSuffix}@example.com`,
        phone: `98${uniqueSuffix.slice(-8)}`,
        password: 'TestPassword123!',
      },
    });
    expect(regRes.status()).toBe(201);
    const regJson = await regRes.json();
    const token = regJson.token as string;
    expect(token).toBeTruthy();

    const headers = { Authorization: `Bearer ${token}` };

    // 3. Create Smart Grocery List
    const createRes = await request.post(`${API_BASE}/v1/smart-lists`, {
      headers,
      data: { title: 'Test Monthly List', monthlyBudgetPaise: 800000 },
    });
    expect(createRes.status()).toBe(201);
    const { list } = await createRes.json();
    expect(list.id).toBeTruthy();

    // 4. Reject unsupported file upload (e.g. text/plain)
    const badUpload = await request.post(`${API_BASE}/v1/smart-lists/${list.id}/uploads`, {
      headers,
      multipart: {
        file: {
          name: 'bad.txt',
          mimeType: 'text/plain',
          buffer: Buffer.from('not an image'),
        },
      },
    });
    expect(badUpload.status()).toBe(400);

    // 5. Accept valid PNG upload (>= 512 bytes) and verify LOW_RESOLUTION flagging (<8KB) + multi-page PDF + deletion
    const pngHeader = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]),
      Buffer.alloc(600, 0x41),
    ]);
    const goodUpload = await request.post(`${API_BASE}/v1/smart-lists/${list.id}/uploads`, {
      headers,
      multipart: {
        file: {
          name: 'grocery-list.png',
          mimeType: 'image/png',
          buffer: pngHeader,
        },
      },
    });
    expect(goodUpload.status()).toBe(201);
    const { upload } = await goodUpload.json();
    expect(upload.qualityStatus).toBe('LOW_RESOLUTION');

    const pdfUpload = await request.post(`${API_BASE}/v1/smart-lists/${list.id}/uploads`, {
      headers,
      multipart: {
        pageCount: '3',
        file: {
          name: 'monthly-list.pdf',
          mimeType: 'application/pdf',
          buffer: Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(1024, 0x20)]),
        },
      },
    });
    expect(pdfUpload.status()).toBe(201);
    const { upload: pdfUp } = await pdfUpload.json();
    const delUpload = await request.delete(`${API_BASE}/v1/smart-lists/${list.id}/uploads/${pdfUp.id}`, { headers });
    expect(delUpload.status()).toBe(200);

    // 6. Process printed + Hindi/mixed + written price + ambiguous + duplicate lines
    const procRes = await request.post(`${API_BASE}/v1/smart-lists/${list.id}/process`, {
      headers,
      data: {
        uploadId: upload.id,
        rawText: [
          'Aashirvaad Atta 5 kg ₹240',
          'Toor Dal 2kg',
          'doodh 1 l',
          'doodh 1 l', // duplicate should deduplicate
          'Amul Butter 500 g',
          '1 dozen eggs',
          '??? unreadable item',
        ].join('\n'),
      },
    });
    expect(procRes.status()).toBe(200);
    const { items, duplicatesRemoved, structuredSchema } = await procRes.json();
    expect(items.length).toBeGreaterThanOrEqual(5);
    expect(duplicatesRemoved).toBeGreaterThanOrEqual(1);
    expect(structuredSchema.items.length).toBe(items.length);
    expect(structuredSchema.items[0]).toHaveProperty('product_name');
    expect(structuredSchema.items[0]).toHaveProperty('needs_confirmation');

    const attaItem = items.find((i: any) => i.productName.toLowerCase().includes('atta'));
    expect(attaItem?.writtenPricePaise).toBe(24000);

    const milkItems = items.filter((i: any) => i.productName.toLowerCase().includes('milk'));
    expect(milkItems.length).toBe(1); // duplicate 'doodh 1 l' lines deduplicated
    expect(milkItems[0].quantity).toBe(1);

    const ambiguousItem = items.find((i: any) => Boolean(i.isAmbiguous));
    expect(ambiguousItem).toBeTruthy();

    // 7. Match products & compare live Indore prices
    const matchRes = await request.post(`${API_BASE}/v1/smart-lists/${list.id}/match-products`, {
      headers,
      data: { lat: 22.7196, lng: 75.8577 },
    });
    expect(matchRes.status()).toBe(200);
    const { matches } = await matchRes.json();
    expect(matches.length).toBe(items.length);
    for (const m of matches) {
      expect(['HIGH', 'MEDIUM', 'LOW']).toContain(m.confidenceTier);
      expect(['IN_STOCK', 'OUT_OF_STOCK', 'NOT_FOUND']).toContain(m.availability);
      expect(m.matchReason).toBeTruthy();
      if (m.bestMatch && m.item.brand) {
        expect(
          m.bestMatch.brand.toLowerCase().includes(m.item.brand.toLowerCase()) ||
            m.bestMatch.productName.toLowerCase().includes(m.item.brand.toLowerCase())
        ).toBe(true);
      }
    }

    const compRes = await request.post(`${API_BASE}/v1/smart-lists/${list.id}/compare-prices`, {
      headers,
      data: { lat: 22.7196, lng: 75.8577 },
    });
    expect(compRes.status()).toBe(200);
    const compJson = await compRes.json();
    expect(compJson.city).toBe('Indore');
    expect(compJson.verifiedAt).toBeTruthy();
    for (const c of compJson.comparisons) {
      for (const q of c.merchantQuotes) {
        expect(q.deliveryEligible).toBe(true);
        expect(q.storeOperatingStatus).toBe('OPEN');
        expect(q.stockStatus).toBe('IN_STOCK');
        expect(typeof q.isStalePrice).toBe('boolean');
      }
    }

    // 8. 3-mode basket optimisation
    const optRes = await request.post(`${API_BASE}/v1/smart-lists/${list.id}/optimise`, {
      headers,
      data: { strategy: 'LOWEST_COST', lat: 22.7196, lng: 75.8577 },
    });
    expect(optRes.status()).toBe(200);
    const optJson = await optRes.json();
    expect(optJson.strategies.LOWEST_COST).toBeTruthy();
    expect(optJson.strategies.FEWER_STORES).toBeTruthy();
    expect(optJson.strategies.PREFERRED_BRANDS).toBeTruthy();
    expect(optJson.strategies.SINGLE_STORE).toBeTruthy();
    expect(typeof optJson.unfulfilledEssentialCount).toBe('number');
    expect(optJson.strategies.LOWEST_COST.totalPayablePaise).toBeLessThanOrEqual(
      optJson.strategies.FEWER_STORES.totalPayablePaise
    );
    expect(optJson.strategies.FEWER_STORES.merchantCount).toBeLessThanOrEqual(
      optJson.strategies.LOWEST_COST.merchantCount
    );

    // Verify delivery fee rules (0 if >= 29900 paise, 2500 paise if < 29900)
    for (const st of optJson.recommended.allocations) {
      if (st.subtotalPaise >= 29900) {
        expect(st.deliveryFeePaise).toBe(0);
      } else {
        expect(st.deliveryFeePaise).toBe(2500);
      }
      if (st.subtotalPaise < 19900) {
        expect(st.meetsMinOrder).toBe(false);
      }
    }

    // 9. Approve (with live price & stock revalidation) & Idempotent add-to-cart
    const approveRes = await request.post(`${API_BASE}/v1/smart-lists/${list.id}/approve`, {
      headers,
    });
    expect(approveRes.status()).toBe(200);
    const approveJson = await approveRes.json();
    expect(approveJson.revalidatedAt).toBeTruthy();

    const cartItemsPayload = optJson.recommended.allocations.flatMap((st: any) =>
      st.items.map((it: any) => ({ productId: it.productId, quantity: it.requestedQty || 1 }))
    );

    if (cartItemsPayload.length > 0) {
      // Seed an existing unrelated item in the cart first to verify preservation
      const storesRes = await request.get(`${API_BASE}/customer/stores?lat=22.7196&lng=75.8577`);
      let preExistingProductId: string | null = null;
      if (storesRes.ok()) {
        const storesJson = await storesRes.json();
        const firstStore = (storesJson.stores || [])[0];
        if (firstStore) {
          const storeDetail = await request.get(`${API_BASE}/customer/stores/${firstStore.id}`);
          if (storeDetail.ok()) {
            const detailJson = await storeDetail.json();
            const unrelated = (detailJson.products || []).find(
              (p: any) => p.stock > 0 && !cartItemsPayload.some((c: any) => c.productId === p.id)
            );
            if (unrelated) {
              preExistingProductId = unrelated.id;
              await request.post(`${API_BASE}/customer/cart/items`, {
                headers,
                data: { productId: unrelated.id, quantity: 1 },
              });
            }
          }
        }
      }

      const idempotencyKey = `test-idem-${uniqueSuffix}`;
      const add1 = await request.post(`${API_BASE}/v1/smart-lists/${list.id}/add-to-cart`, {
        headers,
        data: { idempotencyKey, items: cartItemsPayload },
      });
      expect(add1.status()).toBe(200);
      const add1Json = await add1.json();
      expect(add1Json.success).toBe(true);

      // Verify pre-existing cart item is preserved alongside smart list items
      if (preExistingProductId) {
        const cartCheck = await request.get(`${API_BASE}/customer/cart`, { headers });
        expect(cartCheck.status()).toBe(200);
        const cartJson = await cartCheck.json();
        const itemsInCart = cartJson.cart?.items || [];
        expect(itemsInCart.some((ci: any) => ci.productId === preExistingProductId)).toBe(true);
      }

      // Repeat with same idempotencyKey -> deduplicated
      const add2 = await request.post(`${API_BASE}/v1/smart-lists/${list.id}/add-to-cart`, {
        headers,
        data: { idempotencyKey, items: cartItemsPayload },
      });
      expect(add2.status()).toBe(200);
      const add2Json = await add2.json();
      expect(add2Json.deduplicated).toBe(true);
    }

    // 10. Verify Monthly Budget Guardian analytics & saved preferences
    const bgRes = await request.get(`${API_BASE}/v1/smart-lists`, { headers });
    expect(bgRes.status()).toBe(200);
    const bgJson = await bgRes.json();
    expect(bgJson.budgetGuardian).toBeTruthy();
    expect(Array.isArray(bgJson.budgetGuardian.monthlyHistory)).toBe(true);
    expect(bgJson.budgetGuardian.priceMovements).toBeTruthy();
    expect(Array.isArray(bgJson.budgetGuardian.replenishmentRecommendations)).toBe(true);
    expect(bgJson.budgetGuardian.preferences.monthlyBudgetPaise).toBe(800000);

    // 11. Security: Cross-customer isolation (Customer B cannot read/modify/approve/delete Customer A's list)
    const regB = await request.post(`${API_BASE}/auth/register`, {
      data: {
        name: 'Customer B',
        email: `smartlist_b_${uniqueSuffix}@example.com`,
        phone: `97${uniqueSuffix.slice(-8)}`,
        password: 'TestPassword123!',
      },
    });
    expect(regB.status()).toBe(201);
    const { token: tokenB } = await regB.json();
    const headersB = { Authorization: `Bearer ${tokenB}` };

    const getB = await request.get(`${API_BASE}/v1/smart-lists/${list.id}`, { headers: headersB });
    expect(getB.status()).toBe(403);
    const approveB = await request.post(`${API_BASE}/v1/smart-lists/${list.id}/approve`, { headers: headersB });
    expect(approveB.status()).toBe(403);
    const delB = await request.delete(`${API_BASE}/v1/smart-lists/${list.id}`, { headers: headersB });
    expect(delB.status()).toBe(403);
    const fileB = await request.get(`${API_BASE}/v1/smart-lists/${list.id}/uploads/${upload.id}/file`, {
      headers: headersB,
    });
    expect(fileB.status()).toBe(403);

    // 12. 20-item E2E correction + matching + optimisation scenario
    const list20Res = await request.post(`${API_BASE}/v1/smart-lists`, {
      headers,
      data: { title: '20-Item Monthly List', monthlyBudgetPaise: 1000000 },
    });
    expect(list20Res.status()).toBe(201);
    const { list: list20 } = await list20Res.json();

    const twentyLines = [
      'Aashirvaad Atta 5 kg',
      'Toor Dal 2 kg',
      'Amul Milk 1 l',
      'Amul Butter 500 g',
      'Fortune Oil 1 l',
      'Tata Salt 1 kg',
      'Basmati Rice 5 kg',
      'Chini 2 kg',
      'Moong Dal 1 kg',
      'Chana Dal 1 kg',
      'Haldi Powder 200 g',
      'Mirchi Powder 200 g',
      'Jeera 200 g',
      'Tea 500 g',
      'Coffee 200 g',
      'Poha 1 kg',
      'Besan 1 kg',
      'Suji 1 kg',
      '??? unclear item 1',
      '??? unclear item 2',
    ].join('\n');

    const proc20 = await request.post(`${API_BASE}/v1/smart-lists/${list20.id}/process`, {
      headers,
      data: { rawText: twentyLines },
    });
    expect(proc20.status()).toBe(200);
    const { items: items20 } = await proc20.json();
    expect(items20.length).toBe(20);

    const unclear20 = items20.filter((i: any) => Boolean(i.isAmbiguous));
    expect(unclear20.length).toBe(2);
    for (const u of unclear20) {
      const fix = await request.patch(`${API_BASE}/v1/smart-lists/${list20.id}/items/${u.id}`, {
        headers,
        data: { productName: 'Paneer', quantity: 1, unit: 'pack', isAmbiguous: false, isApproved: true },
      });
      expect(fix.status()).toBe(200);
    }

    const match20 = await request.post(`${API_BASE}/v1/smart-lists/${list20.id}/match-products`, {
      headers,
      data: { lat: 22.7196, lng: 75.8577 },
    });
    expect(match20.status()).toBe(200);
    const opt20 = await request.post(`${API_BASE}/v1/smart-lists/${list20.id}/optimise`, {
      headers,
      data: { strategy: 'LOWEST_COST', lat: 22.7196, lng: 75.8577 },
    });
    expect(opt20.status()).toBe(200);

    // 13. Remembering + Autocomplete + Preferences Memory + Server Duplicate
    const acRes = await request.get(`${API_BASE}/v1/smart-lists/autocomplete?q=atta`, { headers });
    expect(acRes.status()).toBe(200);
    const acJson = await acRes.json();
    expect(Array.isArray(acJson.suggestions)).toBe(true);

    const putPref = await request.put(`${API_BASE}/v1/smart-lists/preferences`, {
      headers,
      data: { preferredBrands: ['Aashirvaad', 'Amul'], vegOnly: true, suggestionsEnabled: true },
    });
    expect(putPref.status()).toBe(200);

    const getPref = await request.get(`${API_BASE}/v1/smart-lists/preferences`, { headers });
    expect(getPref.status()).toBe(200);
    const prefJson = await getPref.json();
    expect(prefJson.preferences.preferredBrands).toContain('Aashirvaad');
    expect(prefJson.preferences.vegOnly).toBe(true);

    const dupRes = await request.post(`${API_BASE}/v1/smart-lists/${list20.id}/duplicate`, { headers });
    expect(dupRes.status()).toBe(201);
    const dupJson = await dupRes.json();
    expect(dupJson.list.title).toContain('(Copy)');

    const renameRes = await request.patch(`${API_BASE}/v1/smart-lists/${dupJson.list.id}`, {
      headers,
      data: { title: 'Monthly Grocery' },
    });
    expect(renameRes.status()).toBe(200);

    const delPref = await request.delete(`${API_BASE}/v1/smart-lists/preferences`, { headers });
    expect(delPref.status()).toBe(200);
  });

  test('UI: Home Monthly Grocery List entry point navigates cleanly with zero console errors', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.goto(WEB_BASE, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Monthly Grocery List')).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('button', { name: /Scan My Grocery List/i })).toBeVisible();

    await page.getByRole('button', { name: /Scan My Grocery List/i }).click();
    await expect(page.getByText('AI Smart Grocery List')).toBeVisible({ timeout: 10000 });
    expect(errors).toEqual([]);
  });
});
