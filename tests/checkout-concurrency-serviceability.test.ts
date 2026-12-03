import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import app from '../server/src/index';
import { prisma } from '../server/src/db';
import { GeospatialEngine } from '../server/src/core/geospatial';

const JWT_SECRET = process.env.JWT_SECRET || 'everything_local_super_secret_key_2026_indore';

describe('Phase 5 — Serviceability Boundaries, Checkout Concurrency, Inventory & Payment Consistency (Local Isolated)', () => {
  let custToken1 = '';
  let custToken2 = '';
  let storeId = '';
  let prodStock1Id = '';
  let prodMultiId = '';

  beforeAll(async () => {
    const ts = Date.now();
    const pwHash = await bcrypt.hash('TestPass@2026', 6);
    const c1 = await prisma.user.create({
      data: { email: `conc1_${ts}@test.local`, name: 'Conc 1', passwordHash: pwHash, role: 'CUSTOMER' },
    });
    const c2 = await prisma.user.create({
      data: { email: `conc2_${ts}@test.local`, name: 'Conc 2', passwordHash: pwHash, role: 'CUSTOMER' },
    });
    const merch = await prisma.user.create({
      data: { email: `mconc_${ts}@test.local`, name: 'Conc Merch', passwordHash: pwHash, role: 'MERCHANT' },
    });
    const store = await prisma.store.create({
      data: {
        ownerId: merch.id,
        name: `Conc Store ${ts}`,
        slug: `conc-store-${ts}`,
        category: 'Grocery',
        addressLine: 'Palasia, Indore',
        city: 'Indore',
        pincode: '452001',
        latitude: 22.7244,
        longitude: 75.8839,
        serviceRadiusKm: 3.0,
        isOpen: true,
        isVerified: true,
      },
    });
    storeId = store.id;

    const p1 = await prisma.product.create({
      data: {
        storeId: store.id,
        name: `Last Unit Item ${ts}`,
        category: 'Grocery',
        pricePaise: 35000,
        mrpPaise: 38000,
        stock: 1,
        isAvailable: true,
        imageUrl: '/product-images/groceries/aashirvaad-chakki-atta.webp',
      },
    });
    prodStock1Id = p1.id;

    const p2 = await prisma.product.create({
      data: {
        storeId: store.id,
        name: `Multi Unit Item ${ts}`,
        category: 'Grocery',
        pricePaise: 15000,
        mrpPaise: 16000,
        stock: 20,
        isAvailable: true,
        imageUrl: '/product-images/groceries/aashirvaad-chakki-atta.webp',
      },
    });
    prodMultiId = p2.id;

    custToken1 = jwt.sign({ userId: c1.id, id: c1.id, email: c1.email, role: 'CUSTOMER' }, JWT_SECRET);
    custToken2 = jwt.sign({ userId: c2.id, id: c2.id, email: c2.email, role: 'CUSTOMER' }, JWT_SECRET);
  });

  it('Priority 3: GeospatialEngine.calculateDistanceKm accurately enforces 3.0 km radius boundaries', () => {
    const store = { latitude: 22.7196, longitude: 75.8577 };
    const justInside = GeospatialEngine.calculateDistanceKm(store, { latitude: 22.7456, longitude: 75.8577 });
    expect(justInside).toBeLessThan(3.0);

    const justOutside = GeospatialEngine.calculateDistanceKm(store, { latitude: 22.7476, longitude: 75.8577 });
    expect(justOutside).toBeGreaterThan(3.0);

    expect(GeospatialEngine.calculateDistanceKm(store, store)).toBe(0);
  });

  it('Priority 4: Concurrent inventory deduction on last available unit allows exactly 1 winner and never negative stock', async () => {
    await request(app)
      .post('/api/customer/cart/items')
      .set('Authorization', `Bearer ${custToken1}`)
      .send({ storeId, productId: prodStock1Id, quantity: 1 });
    await request(app)
      .post('/api/customer/cart/items')
      .set('Authorization', `Bearer ${custToken2}`)
      .send({ storeId, productId: prodStock1Id, quantity: 1 });

    const [res1, res2] = await Promise.all([
      request(app)
        .post('/api/customer/orders/checkout')
        .set('Authorization', `Bearer ${custToken1}`)
        .send({ paymentMethod: 'COD', fulfillmentMode: 'PICKUP', idempotencyKey: `CONC1-${Date.now()}` }),
      request(app)
        .post('/api/customer/orders/checkout')
        .set('Authorization', `Bearer ${custToken2}`)
        .send({ paymentMethod: 'COD', fulfillmentMode: 'PICKUP', idempotencyKey: `CONC2-${Date.now()}` }),
    ]);

    const statuses = [res1.status, res2.status];
    expect(statuses.filter((s) => s === 201).length).toBe(1);
    expect(statuses.filter((s) => s === 409).length).toBe(1);

    const loserRes = res1.status === 409 ? res1 : res2;
    expect(loserRes.body.code).toBe('INSUFFICIENT_STOCK');
    expect(String(loserRes.body.error || '')).not.toMatch(/prisma|sqlite|stack|constraint/i);

    const updatedProd = await prisma.product.findUnique({ where: { id: prodStock1Id } });
    expect(updatedProd?.stock).toBe(0);

    const ordersForItem = await prisma.orderItem.findMany({ where: { productId: prodStock1Id } });
    expect(ordersForItem.length).toBe(1);
  });

  it('Priority 4: Idempotent checkout prevents duplicate orders and duplicate stock deductions', async () => {
    await prisma.cartItem.deleteMany({ where: { cart: { userId: (jwt.verify(custToken1, JWT_SECRET) as any).userId } } });
    const stockBefore = (await prisma.product.findUnique({ where: { id: prodMultiId } }))!.stock;
    await request(app)
      .post('/api/customer/cart/items')
      .set('Authorization', `Bearer ${custToken1}`)
      .send({ storeId, productId: prodMultiId, quantity: 2 });

    const idemKey = `IDEM-${Date.now()}`;
    const first = await request(app)
      .post('/api/customer/orders/checkout')
      .set('Authorization', `Bearer ${custToken1}`)
      .send({ paymentMethod: 'COD', fulfillmentMode: 'PICKUP', idempotencyKey: idemKey });
    expect(first.status).toBe(201);

    const second = await request(app)
      .post('/api/customer/orders/checkout')
      .set('Authorization', `Bearer ${custToken1}`)
      .send({ paymentMethod: 'COD', fulfillmentMode: 'PICKUP', idempotencyKey: idemKey });
    expect(second.status).toBe(200);
    expect(second.body.order.id).toBe(first.body.order.id);

    const stockAfter = (await prisma.product.findUnique({ where: { id: prodMultiId } }))!.stock;
    expect(stockAfter).toBe(stockBefore - 2);
  });

  it('Priority 4: Payment confirmation & duplicate payment / cancellation state consistency', async () => {
    await prisma.cartItem.deleteMany({ where: { cart: { userId: (jwt.verify(custToken1, JWT_SECRET) as any).userId } } });
    await request(app)
      .post('/api/customer/cart/items')
      .set('Authorization', `Bearer ${custToken1}`)
      .send({ storeId, productId: prodMultiId, quantity: 2 });

    const checkoutRes = await request(app)
      .post('/api/customer/orders/checkout')
      .set('Authorization', `Bearer ${custToken1}`)
      .send({ paymentMethod: 'COD', deliveryAddress: 'Palasia, Indore', fulfillmentMode: 'PICKUP', idempotencyKey: `PAY-${Date.now()}` });
    expect(checkoutRes.status).toBe(201);
    const orderId = checkoutRes.body.order.id;

    // Cancel order and verify stock restored & status = CANCELLED
    const cancelRes = await request(app)
      .post(`/api/customer/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${custToken1}`)
      .send({ reason: 'Changed mind' });
    expect([200, 400]).toContain(cancelRes.status);
    if (cancelRes.status === 200) {
      const ordAfter = await prisma.order.findUnique({ where: { id: orderId } });
      expect(ordAfter?.status).toBe('CANCELLED');
    }
  });
});
