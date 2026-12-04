import { describe, it, expect, beforeAll } from 'vitest';
import app from '../server/src/worker';
import { prisma } from '../server/src/db';
import { seedDemoMarketplace } from '../scripts/seed-demo-marketplace';

const DEMO_PW = process.env.DEMO_ACCOUNT_PASSWORD || 'DemoPass@2026!';

const stagingEnv = {
  ENVIRONMENT: 'staging',
  ENABLE_DEMO_ACCOUNTS: 'true',
  JWT_SECRET: process.env.JWT_SECRET || 'everybazar-local-dev-secret-change-in-production',
  __PRISMA_OVERRIDE__: prisma,
};

async function callWorker(path: string, method = 'GET', token?: string, body?: any) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await app.request(
    `http://localhost${path}`,
    {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    },
    stagingEnv as any
  );
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, body: json, text };
}

describe('Phase 22 — Complete 4-App Suite & Distinct Demo Imagery Verification', () => {
  let custToken = '';
  let merchToken = '';
  let merch2Token = '';
  let riderToken = '';
  let adminToken = '';

  beforeAll(async () => {
    await seedDemoMarketplace(prisma, DEMO_PW);
    custToken = (await callWorker('/api/auth/login', 'POST', undefined, { email: 'demo-cust-01@demo.everybazaar.local', password: DEMO_PW })).body.token;
    merchToken = (await callWorker('/api/auth/login', 'POST', undefined, { email: 'demo-merch-01@demo.everybazaar.local', password: DEMO_PW })).body.token;
    merch2Token = (await callWorker('/api/auth/login', 'POST', undefined, { email: 'demo-merch-02@demo.everybazaar.local', password: DEMO_PW })).body.token;
    riderToken = (await callWorker('/api/auth/login', 'POST', undefined, { email: 'demo-rider-01@demo.everybazaar.local', password: DEMO_PW })).body.token;
    adminToken = (await callWorker('/api/auth/login', 'POST', undefined, { email: 'demo-admin@demo.everybazaar.local', password: DEMO_PW })).body.token;
  }, 60000);

  it('1. 500 demo products use distinct real product images (not all single placeholder)', async () => {
    const prods = await prisma.product.findMany({
      where: { environment: 'DEMO', id: { startsWith: 'demo21-' } },
      select: { imageUrl: true },
    });
    expect(prods.length).toBe(500);
    const uniqueImages = new Set(prods.map((p) => p.imageUrl));
    expect(uniqueImages.size).toBeGreaterThan(100);
  });

  it('2. Merchant App APIs: store settings, finance statements & cross-store isolation', async () => {
    const storeRes = await callWorker('/api/merchant/store', 'GET', merchToken);
    expect(storeRes.status).toBe(200);
    expect(storeRes.body.store?.id || storeRes.body.id).toBe('demo21-store-01');

    const finRes = await callWorker('/api/merchant/finance/statements', 'GET', merchToken);
    expect(finRes.status).toBe(200);
    expect(finRes.body.summary).toBeDefined();
    expect(finRes.body.summary.totalGrossSalesFormatted).toBeDefined();
    expect(finRes.body.summary.totalNetPayableFormatted).toBeDefined();

    // Cross-merchant product edit denied
    const crossEdit = await callWorker('/api/merchant/products/demo21-prod-001', 'PUT', merch2Token, { stock: 99 });
    expect(crossEdit.status).toBe(404);
  });

  it('3. Delivery Partner App APIs: profile, active, offers, history, earnings & settlements', async () => {
    const prof = await callWorker('/api/delivery-partner/profile', 'GET', riderToken);
    expect(prof.status).toBe(200);
    expect(prof.body.partner.id).toBe('demo21-rp-01');

    const active = await callWorker('/api/delivery-partner/tasks/active', 'GET', riderToken);
    expect(active.status).toBe(200);
    expect(active.body).toHaveProperty('activeTask');

    const offers = await callWorker('/api/delivery-partner/tasks/offers', 'GET', riderToken);
    expect(offers.status).toBe(200);
    expect(Array.isArray(offers.body.offers)).toBe(true);

    const hist = await callWorker('/api/delivery-partner/tasks/history', 'GET', riderToken);
    expect(hist.status).toBe(200);
    expect(Array.isArray(hist.body.tasks)).toBe(true);

    const earn = await callWorker('/api/delivery-partner/earnings', 'GET', riderToken);
    expect(earn.status).toBe(200);
    expect(typeof earn.body.totalEarningsPaise).toBe('number');
  });

  it('4. Admin Dashboard APIs & DEMO management overview + cross-role denial', async () => {
    // Non-admin rejected
    expect((await callWorker('/api/admin/metrics', 'GET', custToken)).status).toBe(403);
    expect((await callWorker('/api/admin/demo/overview', 'GET', merchToken)).status).toBe(403);
    expect((await callWorker('/api/admin/metrics', 'GET')).status).toBe(403);

    // Admin allowed
    const metrics = await callWorker('/api/admin/metrics', 'GET', adminToken);
    expect(metrics.status).toBe(200);
    expect(metrics.body.metrics.totalStores).toBeGreaterThanOrEqual(20);

    const demoOv = await callWorker('/api/admin/demo/overview', 'GET', adminToken);
    expect(demoOv.status).toBe(200);
    expect(demoOv.body.demoEnabled).toBe(true);
    expect(demoOv.body.counts.products).toBeGreaterThanOrEqual(500);
  });

  it('5. Customer server-side preferences persistence & cross-user isolation', async () => {
    expect((await callWorker('/api/customer/preferences', 'GET')).status).toBe(401);

    const putRes = await callWorker('/api/customer/preferences', 'PUT', custToken, {
      wishlistProducts: [{ id: 'demo21-prod-001', name: 'Test Item' }],
      recentlyViewed: [{ id: 'demo21-prod-002', name: 'Viewed Item' }],
      notifications: [{ id: 'n1', title: 'Hello', body: 'World', createdAt: new Date().toISOString(), read: false }],
    });
    expect(putRes.status).toBe(200);

    const getRes = await callWorker('/api/customer/preferences', 'GET', custToken);
    expect(getRes.status).toBe(200);
    expect(getRes.body.wishlistProducts.length).toBe(1);
    expect(getRes.body.recentlyViewed.length).toBe(1);

    // Other customer has isolated empty preferences
    const otherLogin = await callWorker('/api/auth/login', 'POST', undefined, { email: 'demo-cust-02@demo.everybazaar.local', password: DEMO_PW });
    const otherGet = await callWorker('/api/customer/preferences', 'GET', otherLogin.body.token);
    expect(otherGet.status).toBe(200);
    expect(otherGet.body.wishlistProducts.length).toBe(0);
  });

  it('6. Wholesaler Console APIs, DEMO/LIVE isolation & authorization', async () => {
    expect((await callWorker('/api/wholesale/console/overview', 'GET')).status).toBe(401);

    const wLogin = await callWorker('/api/auth/login', 'POST', undefined, {
      email: 'demo-wholesaler-01@demo.everybazaar.local',
      password: DEMO_PW,
    });
    expect(wLogin.status).toBe(200);
    const wTok = wLogin.body.token;

    const ov = await callWorker('/api/wholesale/console/overview', 'GET', wTok);
    expect(ov.status).toBe(200);
    expect(ov.body.profile.id).toBe('demo21-wp-01');
    expect(ov.body.products.length).toBeGreaterThanOrEqual(4);

    // Inventory update persisted
    const inv = await callWorker('/api/wholesale/console/products/demo21-wprod-01/inventory', 'PATCH', wTok, {
      availableQty: 140,
      lowStockThreshold: 20,
    });
    expect(inv.status).toBe(200);

    // Cross-user cannot access wholesaler inventory
    const crossInv = await callWorker('/api/wholesale/console/products/demo21-wprod-01/inventory', 'PATCH', custToken, {
      availableQty: 1,
    });
    expect(crossInv.status).toBe(403);

    // DEMO/LIVE isolation on public wholesale products
    const publicProds = await callWorker('/api/wholesale/products', 'GET');
    expect(publicProds.status).toBe(200);
    expect((publicProds.body.products || []).some((p: any) => String(p.id).startsWith('demo21-'))).toBe(false);

    const demoProds = await callWorker('/api/wholesale/products', 'GET', wTok);
    expect(demoProds.status).toBe(200);
    expect((demoProds.body.products || []).some((p: any) => String(p.id).startsWith('demo21-'))).toBe(true);
  });

  it('7. Customer Redesign APIs: profile edit, address edit/ownership, rewards & support tickets', async () => {
    // Profile update
    const profRes = await callWorker('/api/customer/profile', 'PUT', custToken, { name: 'Demo Customer 01 Updated' });
    expect(profRes.status).toBe(200);
    expect(profRes.body.user.name).toBe('Demo Customer 01 Updated');

    // Address create + edit + cross-user IDOR denial
    const addrCreate = await callWorker('/api/customer/addresses', 'POST', custToken, {
      label: 'Home',
      addressLine: '101 Palasia Road, Indore',
      city: 'Indore',
      pincode: '452001',
    });
    expect(addrCreate.status).toBe(201);
    const addrId = addrCreate.body.address.id;

    const addrEdit = await callWorker(`/api/customer/addresses/${addrId}`, 'PUT', custToken, {
      label: 'Work',
      landmark: 'Near Palasia Square',
    });
    expect(addrEdit.status).toBe(200);
    expect(addrEdit.body.address.label).toBe('Work');

    const otherLogin = await callWorker('/api/auth/login', 'POST', undefined, { email: 'demo-cust-02@demo.everybazaar.local', password: DEMO_PW });
    const otherTok = otherLogin.body.token;
    const crossAddr = await callWorker(`/api/customer/addresses/${addrId}`, 'PUT', otherTok, { label: 'Hacked' });
    expect(crossAddr.status).toBe(404);

    // Rewards & Wallet placeholder
    const rew = await callWorker('/api/customer/rewards', 'GET', custToken);
    expect(rew.status).toBe(200);
    expect(rew.body.walletEnabled).toBe(false);
    expect(rew.body.walletBalancePaise).toBe(0);

    // Support tickets + cross-user isolation
    const tktPost = await callWorker('/api/customer/support-tickets', 'POST', custToken, {
      category: 'ORDER',
      subject: 'Missing item check',
      message: 'Checking support ticket persistence.',
    });
    expect(tktPost.status).toBe(201);

    const tktList = await callWorker('/api/customer/support-tickets', 'GET', custToken);
    expect(tktList.status).toBe(200);
    expect(tktList.body.tickets.length).toBeGreaterThanOrEqual(1);

    const otherTktList = await callWorker('/api/customer/support-tickets', 'GET', otherTok);
    expect(otherTktList.status).toBe(200);
    expect(otherTktList.body.tickets.length).toBe(0);
  });
});
