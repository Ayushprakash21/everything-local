import { describe, it, expect, beforeAll } from 'vitest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import workerApp from '../server/src/worker';
import { prisma } from '../server/src/db';

const JWT_SECRET = process.env.JWT_SECRET || 'everybazar-local-dev-secret-change-in-production';
const workerEnv = { JWT_SECRET, __PRISMA_OVERRIDE__: prisma } as any;

async function callWorker(path: string, method = 'GET', token?: string, body?: any) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await workerApp.request(
    `http://localhost${path}`,
    {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    },
    workerEnv
  );
  const text = await res.text();
  let data: any = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = { _raw: text };
  }
  return { status: res.status, body: data };
}

describe('Phase 27 — MOV ₹199 Consistency & Order Lifecycle Reconciliation', () => {
  const tag = `p27_${Date.now()}`;
  let custAToken = '';
  let custBToken = '';
  let merch1Token = '';
  let merch2Token = '';
  let riderToken = '';
  let store1Id = '';
  let store2Id = '';
  let prod1RsId = '';
  let prod198Id = '';
  let prod2Id = '';

  beforeAll(async () => {
    const pwHash = await bcrypt.hash('Phase27Pass!', 8);

    const custA = await prisma.user.create({
      data: { email: `${tag}_custa@test.local`, name: 'P27 Cust A', passwordHash: pwHash, role: 'CUSTOMER' },
    });
    const custB = await prisma.user.create({
      data: { email: `${tag}_custb@test.local`, name: 'P27 Cust B', passwordHash: pwHash, role: 'CUSTOMER' },
    });
    const merch1 = await prisma.user.create({
      data: { email: `${tag}_m1@test.local`, name: 'P27 Merch 1', passwordHash: pwHash, role: 'MERCHANT' },
    });
    const merch2 = await prisma.user.create({
      data: { email: `${tag}_m2@test.local`, name: 'P27 Merch 2', passwordHash: pwHash, role: 'MERCHANT' },
    });
    const riderUser = await prisma.user.create({
      data: { email: `${tag}_rider@test.local`, name: 'P27 Rider', passwordHash: pwHash, role: 'RIDER' },
    });

    await prisma.riderProfile.create({
      data: {
        userId: riderUser.id,
        riderCode: `P27-${tag}`,
        vehicleType: 'BIKE',
        vehicleNumber: 'MP09-TEST-01',
        drivingLicenceNumber: 'MP09-DL-TEST-01',
        isOnline: true,
        isVerified: true,
        approvalStatus: 'APPROVED',
        currentLatitude: 22.7533,
        currentLongitude: 75.8937,
      },
    });

    const s1 = await prisma.store.create({
      data: {
        ownerId: merch1.id,
        name: `P27 Store 1 ${tag}`,
        slug: `p27-s1-${tag}`,
        category: 'Groceries',
        addressLine: 'Vijay Nagar, Indore',
        pincode: '452010',
        latitude: 22.7533,
        longitude: 75.8937,
        isOpen: true,
        isVerified: true,
      },
    });
    const s2 = await prisma.store.create({
      data: {
        ownerId: merch2.id,
        name: `P27 Store 2 ${tag}`,
        slug: `p27-s2-${tag}`,
        category: 'Groceries',
        addressLine: 'Palasia, Indore',
        pincode: '452001',
        latitude: 22.7244,
        longitude: 75.8839,
        isOpen: true,
        isVerified: true,
      },
    });
    store1Id = s1.id;
    store2Id = s2.id;

    // 1 rupee (100 paise) product to hit exact ₹198, ₹199, ₹200, ₹298, ₹299 boundaries
    const p1Rs = await prisma.product.create({
      data: {
        storeId: store1Id,
        name: 'P27 1-Rupee Token',
        category: 'Groceries',
        pricePaise: 100,
        mrpPaise: 100,
        stock: 5000,
        isAvailable: true,
        environment: 'LIVE',
      },
    });
    const p198 = await prisma.product.create({
      data: {
        storeId: store1Id,
        name: 'P27 198-Rupee Pack',
        category: 'Groceries',
        pricePaise: 19800,
        mrpPaise: 19800,
        stock: 100,
        isAvailable: true,
        environment: 'LIVE',
      },
    });
    const p2 = await prisma.product.create({
      data: {
        storeId: store2Id,
        name: 'P27 Store 2 Pack',
        category: 'Groceries',
        pricePaise: 10000,
        mrpPaise: 10000,
        stock: 100,
        isAvailable: true,
        environment: 'LIVE',
      },
    });
    prod1RsId = p1Rs.id;
    prod198Id = p198.id;
    prod2Id = p2.id;

    custAToken = jwt.sign({ id: custA.id, role: 'CUSTOMER' }, JWT_SECRET, { expiresIn: '1h' });
    custBToken = jwt.sign({ id: custB.id, role: 'CUSTOMER' }, JWT_SECRET, { expiresIn: '1h' });
    merch1Token = jwt.sign({ id: merch1.id, role: 'MERCHANT' }, JWT_SECRET, { expiresIn: '1h' });
    merch2Token = jwt.sign({ id: merch2.id, role: 'MERCHANT' }, JWT_SECRET, { expiresIn: '1h' });
    riderToken = jwt.sign({ id: riderUser.id, role: 'RIDER' }, JWT_SECRET, { expiresIn: '1h' });
  });

  const checkoutPayload = {
    deliveryAddress: 'Flat 101, Demo Residency, Vijay Nagar, Indore',
    deliveryLatitude: 22.7533,
    deliveryLongitude: 75.8937,
    paymentMethod: 'COD',
    deliveryPriorityTier: 'STANDARD',
  };

  it('Workstream A: rejects empty cart and ₹198 subtotal (even with client price spoofing)', async () => {
    await callWorker('/api/customer/cart', 'DELETE', custAToken);
    const emptyRes = await callWorker('/api/customer/orders/multi-store', 'POST', custAToken, checkoutPayload);
    expect(emptyRes.status).toBe(400);

    await callWorker('/api/customer/cart/items', 'POST', custAToken, {
      storeId: store1Id,
      productId: prod198Id,
      quantity: 1,
      unitPricePaise: 50000, // client attempt to spoof price above MOV
    });
    const underMovRes = await callWorker('/api/customer/orders/multi-store', 'POST', custAToken, checkoutPayload);
    expect(underMovRes.status).toBe(400);
    expect(String(underMovRes.body.error || '')).toContain('199');
  });

  it('Workstream A: accepts ₹199, ₹200, ₹298 (proving ₹299 is no longer required), and ₹299', async () => {
    for (const qty of [199, 200, 298, 299]) {
      await callWorker('/api/customer/cart', 'DELETE', custAToken);
      const addRes = await callWorker('/api/customer/cart/items', 'POST', custAToken, {
        storeId: store1Id,
        productId: prod1RsId,
        quantity: qty,
      });
      expect(addRes.status).toBe(200);
      const coRes = await callWorker('/api/customer/orders/multi-store', 'POST', custAToken, checkoutPayload);
      expect(coRes.status).toBe(201);
    }
  });

  it('Workstream A: quantity update & item removal enforce MOV dynamically', async () => {
    await callWorker('/api/customer/cart', 'DELETE', custAToken);
    await callWorker('/api/customer/cart/items', 'POST', custAToken, { storeId: store1Id, productId: prod198Id, quantity: 1 });
    await callWorker('/api/customer/cart/items', 'POST', custAToken, { storeId: store2Id, productId: prod2Id, quantity: 1 });
    // Remove Store 2 item -> subtotal drops to ₹198 -> checkout rejected
    await callWorker('/api/customer/cart/items', 'POST', custAToken, { storeId: store2Id, productId: prod2Id, quantity: 0 });
    const rejected = await callWorker('/api/customer/orders/multi-store', 'POST', custAToken, checkoutPayload);
    expect(rejected.status).toBe(400);

    // Update Store 1 item via 1-rupee token to reach ₹200 -> checkout succeeds
    await callWorker('/api/customer/cart/items', 'POST', custAToken, { storeId: store1Id, productId: prod1RsId, quantity: 2 });
    const ok = await callWorker('/api/customer/orders/multi-store', 'POST', custAToken, checkoutPayload);
    expect(ok.status).toBe(201);
  });

  it('Workstream C: multi-store reconciliation stays PARTIALLY_FULFILLED until all children delivered, rejects duplicate OTP, and supports pagination & ownership isolation', async () => {
    await callWorker('/api/customer/cart', 'DELETE', custAToken);
    await callWorker('/api/customer/cart/items', 'POST', custAToken, { storeId: store1Id, productId: prod1RsId, quantity: 100 });
    await callWorker('/api/customer/cart/items', 'POST', custAToken, { storeId: store2Id, productId: prod2Id, quantity: 1 });

    const co = await callWorker('/api/customer/orders/multi-store', 'POST', custAToken, checkoutPayload);
    expect(co.status).toBe(201);
    const parentId = co.body.order.id;

    const children = await prisma.merchantChildOrder.findMany({ where: { parentOrderId: parentId } });
    expect(children.length).toBe(2);
    const child1 = children.find((c) => c.storeId === store1Id)!;
    const child2 = children.find((c) => c.storeId === store2Id)!;

    // Deliver child 1 via merchant -> rider flow
    await callWorker(`/api/merchant/orders/${child1.id}/status`, 'POST', merch1Token, { status: 'ACCEPTED' });
    await callWorker(`/api/merchant/orders/${child1.id}/status`, 'POST', merch1Token, { status: 'PREPARING' });
    const rdy1 = await callWorker(`/api/merchant/orders/${child1.id}/status`, 'POST', merch1Token, { status: 'READY_FOR_PICKUP' });
    const task1Id = rdy1.body.dispatch.task.id;
    const dbTask1 = await prisma.deliveryTask.findUnique({ where: { id: task1Id } });

    await callWorker(`/api/delivery-partner/tasks/${task1Id}/accept`, 'POST', riderToken, {});
    await callWorker(`/api/delivery-partner/tasks/${task1Id}/arrive`, 'POST', riderToken, {});
    await callWorker(`/api/delivery-partner/tasks/${task1Id}/pickup`, 'POST', riderToken, { otp: dbTask1!.pickupOtp });
    const del1 = await callWorker(`/api/delivery-partner/tasks/${task1Id}/deliver`, 'POST', riderToken, { otp: dbTask1!.deliveryOtp });
    expect(del1.status).toBe(200);

    // Parent must be PARTIALLY_FULFILLED (NOT DELIVERED) while child 2 is still pending
    const midHistory = await callWorker('/api/customer/orders', 'GET', custAToken);
    const midParent = midHistory.body.orders.find((o: any) => o.id === parentId);
    expect(midParent.status).toBe('PARTIALLY_FULFILLED');

    // Duplicate delivery OTP submission must be rejected
    const dupOtp = await callWorker(`/api/delivery-partner/tasks/${task1Id}/deliver`, 'POST', riderToken, { otp: dbTask1!.deliveryOtp });
    expect(dupOtp.status).toBeGreaterThanOrEqual(400);

    // Deliver child 2 -> Parent transitions to DELIVERED
    await callWorker(`/api/merchant/orders/${child2.id}/status`, 'POST', merch2Token, { status: 'ACCEPTED' });
    await callWorker(`/api/merchant/orders/${child2.id}/status`, 'POST', merch2Token, { status: 'PREPARING' });
    const rdy2 = await callWorker(`/api/merchant/orders/${child2.id}/status`, 'POST', merch2Token, { status: 'READY_FOR_PICKUP' });
    const task2Id = rdy2.body.dispatch.task.id;
    const dbTask2 = await prisma.deliveryTask.findUnique({ where: { id: task2Id } });

    await callWorker(`/api/delivery-partner/tasks/${task2Id}/accept`, 'POST', riderToken, {});
    await callWorker(`/api/delivery-partner/tasks/${task2Id}/arrive`, 'POST', riderToken, {});
    await callWorker(`/api/delivery-partner/tasks/${task2Id}/pickup`, 'POST', riderToken, { otp: dbTask2!.pickupOtp });
    const del2 = await callWorker(`/api/delivery-partner/tasks/${task2Id}/deliver`, 'POST', riderToken, { otp: dbTask2!.deliveryOtp });
    expect(del2.status).toBe(200);

    // Repeated order-history refresh & pagination check
    const page1 = await callWorker('/api/customer/orders?limit=2&offset=0', 'GET', custAToken);
    const page2 = await callWorker('/api/customer/orders?limit=2&offset=2', 'GET', custAToken);
    expect(page1.status).toBe(200);
    expect(page1.body.orders.length).toBe(2);
    expect(page1.body.total).toBeGreaterThanOrEqual(6);
    expect(page1.body.hasMore).toBe(true);
    expect(page2.body.orders.length).toBe(2);
    expect(page1.body.orders[0].id).not.toBe(page2.body.orders[0].id);

    const deliveredOrder = page1.body.orders.find((o: any) => o.id === parentId)
      || (await callWorker('/api/customer/orders', 'GET', custAToken)).body.orders.find((o: any) => o.id === parentId);
    expect(deliveredOrder.status).toBe('DELIVERED');
    expect(deliveredOrder.childOrders.every((c: any) => c.status === 'DELIVERED')).toBe(true);

    // Customer B ownership isolation
    const custBOrders = await callWorker('/api/customer/orders', 'GET', custBToken);
    expect(custBOrders.status).toBe(200);
    expect(custBOrders.body.orders.some((o: any) => o.id === parentId)).toBe(false);
  });
});
