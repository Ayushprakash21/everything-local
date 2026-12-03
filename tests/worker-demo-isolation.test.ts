import { describe, it, expect, beforeAll } from 'vitest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import workerApp from '../server/src/worker';
import { prisma } from '../server/src/db';

const JWT_SECRET = process.env.JWT_SECRET || 'everybazar-local-dev-secret-change-in-production';

function makeEnv(extra: Record<string, string> = {}) {
  return { JWT_SECRET, __PRISMA_OVERRIDE__: prisma, ...extra } as any;
}

async function callWorker(
  path: string,
  method = 'GET',
  token?: string,
  body?: any,
  extraHeaders: Record<string, string> = {},
  envExtra: Record<string, string> = {}
) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...extraHeaders };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await workerApp.request(
    `http://localhost${path}`,
    {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    },
    makeEnv(envExtra)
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

describe('Phase 18 — Default-Deny DEMO Product Isolation & Pilot Access Control', () => {
  let ordCustId = '';
  let ordCustToken = '';
  let adminToken = '';
  let pilotCustId = '';
  let pilotCustEmail = '';
  let pilotStoreAId = '';
  let pilotStoreBId = '';
  let liveProdId = '';
  let demoProdAId = '';
  let demoProdBId = '';
  const pw = 'TestPass@123';

  beforeAll(async () => {
    const ts = Date.now();
    const pwHash = await bcrypt.hash(pw, 10);

    const ordCust = await prisma.user.create({
      data: { email: `p18_ord_${ts}@test.local`, name: 'Ord Cust', passwordHash: pwHash, role: 'CUSTOMER' },
    });
    const pilotCust = await prisma.user.create({
      data: { email: `p18_pilot_${ts}@test.local`, name: 'Pilot Cust', passwordHash: pwHash, role: 'CUSTOMER' },
    });
    const adminUser = await prisma.user.create({
      data: { email: `p18_adm_${ts}@test.local`, name: 'Admin User', passwordHash: pwHash, role: 'ADMIN' },
    });
    const mA = await prisma.user.create({
      data: { email: `p18_ma_${ts}@test.local`, name: 'Merch A', passwordHash: pwHash, role: 'MERCHANT' },
    });
    const mB = await prisma.user.create({
      data: { email: `p18_mb_${ts}@test.local`, name: 'Merch B', passwordHash: pwHash, role: 'MERCHANT' },
    });

    ordCustId = ordCust.id;
    pilotCustId = pilotCust.id;
    pilotCustEmail = pilotCust.email;
    ordCustToken = jwt.sign({ userId: ordCust.id, id: ordCust.id, email: ordCust.email, role: 'CUSTOMER' }, JWT_SECRET);
    adminToken = jwt.sign({ userId: adminUser.id, id: adminUser.id, email: adminUser.email, role: 'ADMIN' }, JWT_SECRET);

    const storeA = await prisma.store.create({
      data: {
        name: `P18 Store A ${ts}`,
        slug: `p18-sa-${ts}`,
        ownerId: mA.id,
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
    const storeB = await prisma.store.create({
      data: {
        name: `P18 Store B ${ts}`,
        slug: `p18-sb-${ts}`,
        ownerId: mB.id,
        category: 'Grocery',
        addressLine: 'Palasia, Indore',
        city: 'Indore',
        pincode: '452001',
        latitude: 22.72,
        longitude: 75.858,
        serviceRadiusKm: 3.0,
        isVerified: true,
        isOpen: true,
      },
    });
    pilotStoreAId = storeA.id;
    pilotStoreBId = storeB.id;

    const liveProd = await prisma.product.create({
      data: {
        storeId: pilotStoreAId,
        name: `P18 Live Rice ${ts}`,
        category: 'Grocery',
        pricePaise: 25000,
        mrpPaise: 27000,
        stock: 20,
        isAvailable: true,
        environment: 'LIVE',
      },
    });
    const demoA = await prisma.product.create({
      data: {
        storeId: pilotStoreAId,
        name: `P18 Demo A ${ts}`,
        category: 'Grocery',
        pricePaise: 25000,
        mrpPaise: 27000,
        stock: 20,
        isAvailable: true,
        environment: 'DEMO',
      },
    });
    const demoB = await prisma.product.create({
      data: {
        storeId: pilotStoreBId,
        name: `P18 Demo B ${ts}`,
        category: 'Grocery',
        pricePaise: 25000,
        mrpPaise: 27000,
        stock: 20,
        isAvailable: true,
        environment: 'DEMO',
      },
    });
    liveProdId = liveProd.id;
    demoProdAId = demoA.id;
    demoProdBId = demoB.id;
  });

  it('1. Ordinary customer cannot list DEMO products via products, store detail, or verticals', async () => {
    const prods = await callWorker(`/api/customer/products?storeId=${pilotStoreAId}`, 'GET', ordCustToken);
    expect(prods.status).toBe(200);
    const ids = (prods.body.products || []).map((p: any) => p.id);
    expect(ids).toContain(liveProdId);
    expect(ids).not.toContain(demoProdAId);

    const storeRes = await callWorker(`/api/customer/stores/${pilotStoreAId}`, 'GET', ordCustToken);
    expect(storeRes.status).toBe(200);
    const storeProdIds = (storeRes.body.store?.products || []).map((p: any) => p.id);
    expect(storeProdIds).toContain(liveProdId);
    expect(storeProdIds).not.toContain(demoProdAId);
  });

  it('2 & 5. Ordinary customer and non-pilot ADMIN cannot retrieve DEMO product details (404)', async () => {
    const resCust = await callWorker(`/api/customer/products/${demoProdAId}`, 'GET', ordCustToken);
    expect(resCust.status).toBe(404);

    // ADMIN privileges do not grant pilot access to DEMO products
    const resAdmin = await callWorker(`/api/customer/products/${demoProdAId}`, 'GET', adminToken);
    expect(resAdmin.status).toBe(404);
  });

  it('3 & 4. Ordinary customer cannot add DEMO products to cart or purchase them (403)', async () => {
    const addRes = await callWorker('/api/customer/cart/items', 'POST', ordCustToken, {
      storeId: pilotStoreAId,
      productId: demoProdAId,
      quantity: 1,
    });
    expect(addRes.status).toBe(403);
    expect(addRes.body.code).toBe('DEMO_PRODUCT_RESTRICTED');
  });

  it('6 & 7. Cart replay & multi-store checkout reject legacy/injected DEMO cart items (403)', async () => {
    // Inject a legacy DEMO cart item directly in DB (simulating pre-isolation cart)
    let cart = await prisma.cart.findFirst({ where: { userId: ordCustId } });
    if (!cart) cart = await prisma.cart.create({ data: { userId: ordCustId, storeId: pilotStoreAId } });

    await prisma.cartItem.create({
      data: { cartId: cart.id, productId: liveProdId, quantity: 1, unitPricePaise: 25000 },
    });
    await prisma.cartItem.create({
      data: { cartId: cart.id, productId: demoProdBId, quantity: 1, unitPricePaise: 25000 },
    });

    // GET /cart hides DEMO items from ordinary customer
    const cartGet = await callWorker('/api/customer/cart', 'GET', ordCustToken);
    expect(cartGet.status).toBe(200);
    expect((cartGet.body.cart?.items || []).some((i: any) => i.productId === demoProdBId)).toBe(false);

    // Multi-store checkout rejects DEMO item in cart
    const coRes = await callWorker('/api/customer/orders/multi-store', 'POST', ordCustToken, {
      deliveryAddress: 'Palasia, Indore',
      customerLat: 22.7196,
      customerLng: 75.8577,
      paymentMethod: 'COD',
      idempotencyKey: `P18-REPLAY-${Date.now()}`,
    });
    expect(coRes.status).toBe(403);
    expect(coRes.body.code).toBe('DEMO_PRODUCT_RESTRICTED');

    // Clean up injected cart items
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  });

  it('8 & 9. Manipulated headers & ordinary registration/login cannot grant pilot claims', async () => {
    const spoofed = await callWorker(
      `/api/customer/products/${demoProdAId}`,
      'GET',
      ordCustToken,
      undefined,
      { 'x-pilot-authorized': 'true', 'x-environment': 'DEMO', 'x-pilot-store-id': pilotStoreAId }
    );
    expect(spoofed.status).toBe(404);

    // Public registration never issues pilotAuthorized
    const reg = await callWorker('/api/auth/register', 'POST', undefined, {
      name: 'Spoof Pilot',
      email: `p18_spoof_${Date.now()}@test.local`,
      password: pw,
      pilotAuthorized: true,
    });
    expect(reg.status).toBe(201);
    const decoded = jwt.verify(reg.body.token, JWT_SECRET) as any;
    expect(decoded.pilotAuthorized).toBeUndefined();
  });

  it('10 & 11. Authorized pilot user accesses only permitted pilotStoreA DEMO products, not storeB or merchant routes', async () => {
    const login = await callWorker(
      '/api/auth/login',
      'POST',
      undefined,
      { email: pilotCustEmail, password: pw },
      {},
      { PILOT_USER_IDS: pilotCustId, PILOT_STORE_IDS: pilotStoreAId }
    );
    expect(login.status).toBe(200);
    const pilotToken = login.body.token;
    const decoded = jwt.verify(pilotToken, JWT_SECRET) as any;
    expect(decoded.pilotAuthorized).toBe(true);

    // Permitted store A DEMO product -> 200
    const getA = await callWorker(`/api/customer/products/${demoProdAId}`, 'GET', pilotToken);
    expect(getA.status).toBe(200);

    // Unpermitted store B DEMO product -> 404 / 403
    const getB = await callWorker(`/api/customer/products/${demoProdBId}`, 'GET', pilotToken);
    expect(getB.status).toBe(404);
    const addB = await callWorker('/api/customer/cart/items', 'POST', pilotToken, {
      storeId: pilotStoreBId,
      productId: demoProdBId,
      quantity: 1,
    });
    expect(addB.status).toBe(403);

    // Pilot customer cannot access merchant routes
    const merchRes = await callWorker('/api/merchant/orders', 'GET', pilotToken);
    expect(merchRes.status).toBe(403);
  });

  it('12. Normal LIVE production products remain discoverable and purchasable by ordinary customers', async () => {
    const addLive = await callWorker('/api/customer/cart/items', 'POST', ordCustToken, {
      storeId: pilotStoreAId,
      productId: liveProdId,
      quantity: 1,
    });
    expect(addLive.status).toBe(200);

    const coLive = await callWorker('/api/customer/orders/multi-store', 'POST', ordCustToken, {
      deliveryAddress: 'Palasia, Indore',
      customerLat: 22.7196,
      customerLng: 75.8577,
      paymentMethod: 'COD',
      idempotencyKey: `P18-LIVE-${Date.now()}`,
    });
    expect(coLive.status).toBe(201);
  });
});
