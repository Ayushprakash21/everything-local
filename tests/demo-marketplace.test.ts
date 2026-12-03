import { describe, it, expect, beforeAll } from 'vitest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import workerApp from '../server/src/worker';
import { prisma } from '../server/src/db';
import { seedDemoMarketplace } from '../scripts/seed-demo-marketplace';

const JWT_SECRET = process.env.JWT_SECRET || 'everybazar-local-dev-secret-change-in-production';
const DEMO_PW = process.env.DEMO_ACCOUNT_PASSWORD || 'DemoPass@2026!';

function makeEnv(envName: 'staging' | 'production', enableDemo: string) {
  return {
    JWT_SECRET,
    ENVIRONMENT: envName,
    ENABLE_DEMO_ACCOUNTS: enableDemo,
    __PRISMA_OVERRIDE__: prisma,
  } as any;
}

async function callWorker(
  path: string,
  method = 'GET',
  token?: string,
  body?: any,
  env = makeEnv('staging', 'true')
) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await workerApp.request(
    `http://localhost${path}`,
    {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    },
    env
  );
  const text = await res.text();
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { _raw: text };
  }
  return { status: res.status, body: json };
}

describe('Phase 21 — Complete Synthetic DEMO Marketplace & Isolation', () => {
  let liveCustToken = '';
  let liveProdId = '';
  let liveStoreId = '';

  beforeAll(async () => {
    const ts = Date.now();
    const pwHash = await bcrypt.hash('LivePass@123', 8);

    const liveCust = await prisma.user.create({
      data: { email: `p21_live_c_${ts}@test.local`, name: 'Live Cust', passwordHash: pwHash, role: 'CUSTOMER' },
    });
    const liveMerch = await prisma.user.create({
      data: { email: `p21_live_m_${ts}@test.local`, name: 'Live Merch', passwordHash: pwHash, role: 'MERCHANT' },
    });
    const liveStore = await prisma.store.create({
      data: {
        name: `P21 Live Store ${ts}`,
        slug: `p21-live-store-${ts}`,
        ownerId: liveMerch.id,
        category: 'Grocery',
        addressLine: 'Palasia, Indore',
        city: 'Indore',
        pincode: '452001',
        latitude: 22.7196,
        longitude: 75.8577,
        serviceRadiusKm: 3.0,
        isVerified: true,
        isOpen: true,
      },
    });
    const liveProd = await prisma.product.create({
      data: {
        storeId: liveStore.id,
        name: `P21 Genuine Live Item ${ts}`,
        category: 'Grocery',
        pricePaise: 26000,
        mrpPaise: 28000,
        stock: 30,
        isAvailable: true,
        environment: 'LIVE',
      },
    });

    liveCustToken = jwt.sign({ userId: liveCust.id, id: liveCust.id, email: liveCust.email, role: 'CUSTOMER' }, JWT_SECRET);
    liveStoreId = liveStore.id;
    liveProdId = liveProd.id;

    // Run idempotent seed twice to verify repeatability and zero impact on LIVE data
    await seedDemoMarketplace(prisma, DEMO_PW);
    const summary = await seedDemoMarketplace(prisma, DEMO_PW);
    expect(summary.merchants).toBe(20);
    expect(summary.stores).toBe(20);
    expect(summary.products).toBe(500);
    expect(summary.customers).toBe(5);
    expect(summary.riders).toBe(5);
    expect(summary.orders).toBe(100);
  }, 60000);

  it('1. Repeatable seeding preserves LIVE records and creates 500 DEMO products', async () => {
    const demoCount = await prisma.product.count({ where: { id: { startsWith: 'demo21-prod-' }, environment: 'DEMO' } });
    expect(demoCount).toBe(500);

    const liveStillIntact = await prisma.product.findUnique({ where: { id: liveProdId } });
    expect(liveStillIntact?.environment).toBe('LIVE');
    expect(liveStillIntact?.stock).toBe(30);
  });

  it('2. Demo login is blocked in production (403) and permitted in staging (200)', async () => {
    const prodAttempt = await callWorker(
      '/api/auth/login',
      'POST',
      undefined,
      { email: 'demo-cust-01@demo.everybazaar.local', password: DEMO_PW },
      makeEnv('production', 'false')
    );
    expect(prodAttempt.status).toBe(403);
    expect(prodAttempt.body.code).toBe('DEMO_ACCOUNTS_DISABLED');

    const stgAttempt = await callWorker(
      '/api/auth/login',
      'POST',
      undefined,
      { email: 'demo-cust-01@demo.everybazaar.local', password: DEMO_PW },
      makeEnv('staging', 'true')
    );
    expect(stgAttempt.status).toBe(200);
    const decoded = jwt.verify(stgAttempt.body.token, JWT_SECRET) as any;
    expect(decoded.isDemoAccount).toBe(true);
    expect(decoded.pilotAuthorized).toBe(true);
  });

  it('3. Strict LIVE/DEMO bidirectional isolation: LIVE customer blocked from DEMO; DEMO customer blocked from LIVE', async () => {
    // Ordinary LIVE customer cannot view or cart demo21-prod-001
    const liveViewDemo = await callWorker('/api/customer/products/demo21-prod-001', 'GET', liveCustToken);
    expect(liveViewDemo.status).toBe(404);
    const liveCartDemo = await callWorker('/api/customer/cart/items', 'POST', liveCustToken, {
      storeId: 'demo21-store-01',
      productId: 'demo21-prod-001',
      quantity: 1,
    });
    expect(liveCartDemo.status).toBe(403);

    // Demo customer cannot view or cart LIVE product
    const demoLogin = await callWorker('/api/auth/login', 'POST', undefined, {
      email: 'demo-cust-01@demo.everybazaar.local',
      password: DEMO_PW,
    });
    const demoTok = demoLogin.body.token;

    const demoViewLive = await callWorker(`/api/customer/products/${liveProdId}`, 'GET', demoTok);
    expect(demoViewLive.status).toBe(404);
    const demoCartLive = await callWorker('/api/customer/cart/items', 'POST', demoTok, {
      storeId: liveStoreId,
      productId: liveProdId,
      quantity: 1,
    });
    expect(demoCartLive.status).toBe(403);
  });

  it('4. Demo merchant ownership, DEMO product creation & order lifecycle + Demo rider OTP delivery', async () => {
    const cTok = (await callWorker('/api/auth/login', 'POST', undefined, { email: 'demo-cust-02@demo.everybazaar.local', password: DEMO_PW })).body.token;
    const m1Tok = (await callWorker('/api/auth/login', 'POST', undefined, { email: 'demo-merch-01@demo.everybazaar.local', password: DEMO_PW })).body.token;
    const m2Tok = (await callWorker('/api/auth/login', 'POST', undefined, { email: 'demo-merch-02@demo.everybazaar.local', password: DEMO_PW })).body.token;
    const r1Tok = (await callWorker('/api/auth/login', 'POST', undefined, { email: 'demo-rider-01@demo.everybazaar.local', password: DEMO_PW })).body.token;

    // Demo merchant creates a product -> forced environment = 'DEMO'
    const createProd = await callWorker('/api/merchant/products', 'POST', m1Tok, {
      name: '[DEMO] Fresh Lassi',
      pricePaise: 22000,
      stock: 15,
      category: 'Dairy & Bakery',
    });
    expect(createProd.status).toBe(201);
    const dbNewProd = await prisma.product.findUnique({ where: { id: createProd.body.id } });
    expect(dbNewProd?.environment).toBe('DEMO');

    // Customer adds demo product and checks out (< ₹199 rejected, >= ₹199 accepted with ₹25 fee)
    await callWorker('/api/customer/cart/items', 'POST', cTok, {
      storeId: 'demo21-store-01',
      productId: createProd.body.id,
      quantity: 1,
    });
    const co = await callWorker('/api/customer/orders/multi-store', 'POST', cTok, {
      deliveryAddress: 'Palasia, Indore',
      customerLat: 22.7196,
      customerLng: 75.8577,
      paymentMethod: 'COD',
      idempotencyKey: `DEMO21-E2E-${Date.now()}`,
    });
    expect(co.status).toBe(201);
    expect(co.body.parentOrder.totalDeliveryFeePaise).toBe(2500);
    const pId = co.body.parentOrder.id;
    const cId = co.body.childOrders[0].id;

    await callWorker(`/api/customer/orders/${pId}/pay`, 'POST', cTok, { paymentMethod: 'COD' });

    // Merchant 2 cannot access Merchant 1's order
    const m2Cross = await callWorker(`/api/merchant/orders/${cId}/status`, 'POST', m2Tok, { status: 'ACCEPTED' });
    expect(m2Cross.status).toBe(404);

    // Merchant 1 accepts -> prepares -> READY_FOR_PICKUP (auto-dispatches to demo rider)
    await callWorker(`/api/merchant/orders/${cId}/status`, 'POST', m1Tok, { status: 'ACCEPTED' });
    await callWorker(`/api/merchant/orders/${cId}/status`, 'POST', m1Tok, { status: 'PREPARING' });
    const rdy = await callWorker(`/api/merchant/orders/${cId}/status`, 'POST', m1Tok, { status: 'READY_FOR_PICKUP' });
    expect(rdy.status).toBe(200);
    const taskId = rdy.body.dispatch.task.id;
    const dbTask = await prisma.deliveryTask.findUnique({ where: { id: taskId } });
    expect(dbTask?.riderId?.startsWith('demo21-')).toBe(true);

    // Demo rider completes delivery with OTP
    await callWorker(`/api/delivery-partner/tasks/${taskId}/accept`, 'POST', r1Tok, {});
    await callWorker(`/api/delivery-partner/tasks/${taskId}/arrive`, 'POST', r1Tok, {});
    await callWorker(`/api/delivery-partner/tasks/${taskId}/pickup`, 'POST', r1Tok, { otp: dbTask!.pickupOtp });
    const del = await callWorker(`/api/delivery-partner/tasks/${taskId}/deliver`, 'POST', r1Tok, { otp: dbTask!.deliveryOtp });
    expect(del.status).toBe(200);

    const parentAfter = await prisma.parentOrder.findUnique({ where: { id: pId } });
    expect(parentAfter?.status).toBe('DELIVERED');
  });

  it('5. Demo reset is forbidden in production (403) & for non-admins (403), and safely resets demo data in staging', async () => {
    const adminTok = (await callWorker('/api/auth/login', 'POST', undefined, { email: 'demo-admin@demo.everybazaar.local', password: DEMO_PW })).body.token;

    // Non-admin rejected
    const nonAdmin = await callWorker('/api/admin/demo/reset', 'POST', liveCustToken, {});
    expect(nonAdmin.status).toBe(403);

    // Production env rejected
    const prodReset = await callWorker('/api/admin/demo/reset', 'POST', adminTok, {}, makeEnv('production', 'false'));
    expect(prodReset.status).toBe(403);
    expect(prodReset.body.code).toBe('DEMO_RESET_FORBIDDEN');

    // Staging env succeeds and leaves LIVE product untouched
    const stgReset = await callWorker('/api/admin/demo/reset', 'POST', adminTok, {}, makeEnv('staging', 'true'));
    expect(stgReset.status).toBe(200);
    expect(stgReset.body.success).toBe(true);
    expect(stgReset.body.resetProducts).toBeGreaterThanOrEqual(500);

    const liveStillIntact = await prisma.product.findUnique({ where: { id: liveProdId } });
    expect(liveStillIntact?.stock).toBe(30);
  });
});
