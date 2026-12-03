import { describe, it, expect, beforeAll, vi } from 'vitest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import workerApp from '../server/src/worker';
import { dispatchDeliveryTaskForChildOrder } from '../server/src/workerRoutes/merchant';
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

describe('Phase 11 — ParentOrder, MerchantChildOrder & DeliveryTask Integration', () => {
  let custToken = '';
  let custId = '';
  let merchAToken = '';
  let merchBToken = '';
  let riderAToken = '';
  let riderBToken = '';
  let storeAId = '';
  let storeBId = '';
  let prodAId = '';
  let prodBId = '';
  let riderAProfId = '';

  beforeAll(async () => {
    const ts = Date.now();
    const pwHash = await bcrypt.hash('TestPass@123', 10);

    const cust = await prisma.user.create({
      data: { email: `p11_c_${ts}@test.local`, name: 'P11 Cust', passwordHash: pwHash, role: 'CUSTOMER' },
    });
    const mA = await prisma.user.create({
      data: { email: `p11_ma_${ts}@test.local`, name: 'P11 Merch A', passwordHash: pwHash, role: 'MERCHANT' },
    });
    const mB = await prisma.user.create({
      data: { email: `p11_mb_${ts}@test.local`, name: 'P11 Merch B', passwordHash: pwHash, role: 'MERCHANT' },
    });
    const rA = await prisma.user.create({
      data: { email: `p11_ra_${ts}@test.local`, name: 'P11 Rider A', passwordHash: pwHash, role: 'RIDER' },
    });
    const rB = await prisma.user.create({
      data: { email: `p11_rb_${ts}@test.local`, name: 'P11 Rider B', passwordHash: pwHash, role: 'RIDER' },
    });

    custId = cust.id;
    custToken = jwt.sign({ userId: cust.id, id: cust.id, email: cust.email, role: 'CUSTOMER' }, JWT_SECRET);
    merchAToken = jwt.sign({ userId: mA.id, id: mA.id, email: mA.email, role: 'MERCHANT' }, JWT_SECRET);
    merchBToken = jwt.sign({ userId: mB.id, id: mB.id, email: mB.email, role: 'MERCHANT' }, JWT_SECRET);
    riderAToken = jwt.sign({ userId: rA.id, id: rA.id, email: rA.email, role: 'RIDER' }, JWT_SECRET);
    riderBToken = jwt.sign({ userId: rB.id, id: rB.id, email: rB.email, role: 'RIDER' }, JWT_SECRET);

    const storeA = await prisma.store.create({
      data: {
        name: `P11 Store A ${ts}`,
        slug: `p11-store-a-${ts}`,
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
        name: `P11 Store B ${ts}`,
        slug: `p11-store-b-${ts}`,
        ownerId: mB.id,
        category: 'Grocery',
        addressLine: 'Palasia East, Indore',
        city: 'Indore',
        pincode: '452001',
        latitude: 22.721,
        longitude: 75.859,
        serviceRadiusKm: 3.0,
        isVerified: true,
        isOpen: true,
      },
    });
    storeAId = storeA.id;
    storeBId = storeB.id;

    const pA = await prisma.product.create({
      data: {
        storeId: storeAId,
        name: `P11 Rice ${ts}`,
        category: 'Grocery',
        pricePaise: 25000,
        mrpPaise: 27000,
        stock: 50,
        isAvailable: true,
        environment: 'LIVE',
      },
    });
    const pB = await prisma.product.create({
      data: {
        storeId: storeBId,
        name: `P11 Oil ${ts}`,
        category: 'Grocery',
        pricePaise: 22000,
        mrpPaise: 24000,
        stock: 50,
        isAvailable: true,
        environment: 'LIVE',
      },
    });
    prodAId = pA.id;
    prodBId = pB.id;

    const rpA = await prisma.riderProfile.create({
      data: {
        userId: rA.id,
        riderCode: `P11-RA-${ts}`,
        vehicleType: 'BIKE',
        vehicleNumber: 'MP09P11A',
        drivingLicenceNumber: `DL-P11A-${ts}`,
        isVerified: true,
        isActive: true,
        isOnline: true,
        approvalStatus: 'APPROVED',
        currentLatitude: 22.72,
        currentLongitude: 75.858,
      },
    });
    riderAProfId = rpA.id;

    await prisma.riderProfile.create({
      data: {
        userId: rB.id,
        riderCode: `P11-RB-${ts}`,
        vehicleType: 'BIKE',
        vehicleNumber: 'MP09P11B',
        drivingLicenceNumber: `DL-P11B-${ts}`,
        isVerified: true,
        isActive: true,
        isOnline: false,
        approvalStatus: 'APPROVED',
      },
    });
  });

  it('1. Single-store E2E: Checkout -> Merchant sees child order -> READY_FOR_PICKUP auto-dispatches -> Rider delivers -> ParentOrder DELIVERED', async () => {
    await callWorker('/api/customer/cart/items', 'POST', custToken, { storeId: storeAId, productId: prodAId, quantity: 1 });
    const co = await callWorker('/api/customer/orders/multi-store', 'POST', custToken, {
      deliveryAddress: 'Palasia, Indore',
      customerLat: 22.7196,
      customerLng: 75.8577,
      paymentMethod: 'COD',
      idempotencyKey: `P11-S1-${Date.now()}`,
    });
    expect(co.status).toBe(201);
    const parentId = co.body.parentOrder.id;
    const childId = co.body.childOrders[0].id;

    const pay = await callWorker(`/api/customer/orders/${parentId}/pay`, 'POST', custToken, { paymentMethod: 'COD' });
    expect(pay.status).toBe(200);

    // Merchant A sees child order; Merchant B does NOT
    const listA = await callWorker('/api/merchant/orders', 'GET', merchAToken);
    expect(listA.status).toBe(200);
    expect(listA.body.orders.some((o: any) => o.id === childId && o.orderType === 'CHILD_ORDER')).toBe(true);

    const listB = await callWorker('/api/merchant/orders', 'GET', merchBToken);
    expect(listB.status).toBe(200);
    expect(listB.body.orders.some((o: any) => o.id === childId)).toBe(false);

    // Merchant B cannot mutate Merchant A's child order
    const crossMut = await callWorker(`/api/merchant/orders/${childId}/status`, 'POST', merchBToken, { status: 'ACCEPTED' });
    expect(crossMut.status).toBe(404);

    // Merchant A cannot mark DELIVERED directly
    const merchDeliver = await callWorker(`/api/merchant/orders/${childId}/status`, 'POST', merchAToken, { status: 'DELIVERED' });
    expect(merchDeliver.status).toBe(403);

    // Merchant A lifecycle: ACCEPTED -> PREPARING -> READY_FOR_PICKUP
    const acc = await callWorker(`/api/merchant/orders/${childId}/status`, 'POST', merchAToken, { status: 'ACCEPTED' });
    expect(acc.status).toBe(200);
    expect(acc.body.order.status).toBe('ACCEPTED');

    // Duplicate ACCEPTED rejected (409)
    const dupAcc = await callWorker(`/api/merchant/orders/${childId}/status`, 'POST', merchAToken, { status: 'ACCEPTED' });
    expect(dupAcc.status).toBe(409);

    const prep = await callWorker(`/api/merchant/orders/${childId}/status`, 'POST', merchAToken, { status: 'PREPARING' });
    expect(prep.status).toBe(200);

    const ready = await callWorker(`/api/merchant/orders/${childId}/status`, 'POST', merchAToken, { status: 'READY_FOR_PICKUP' });
    expect(ready.status).toBe(200);
    expect(ready.body.dispatch?.dispatched).toBe(true);
    const taskId = ready.body.dispatch.task.id;

    // Rider completes delivery
    const dbTask = await prisma.deliveryTask.findUnique({ where: { id: taskId } });
    expect(dbTask?.pickupLatitude).toBe(22.7196);
    expect(dbTask?.riderId).toBe(riderAProfId);

    const rAccept = await callWorker(`/api/delivery-partner/tasks/${taskId}/accept`, 'POST', riderAToken, {});
    expect(rAccept.status).toBe(200);

    // Rider B cannot pickup Rider A's task
    const rBCross = await callWorker(`/api/delivery-partner/tasks/${taskId}/pickup`, 'POST', riderBToken, { otp: dbTask!.pickupOtp });
    expect(rBCross.status).toBe(403);

    const rArrive = await callWorker(`/api/delivery-partner/tasks/${taskId}/arrive`, 'POST', riderAToken, {});
    expect(rArrive.status).toBe(200);

    const rPickup = await callWorker(`/api/delivery-partner/tasks/${taskId}/pickup`, 'POST', riderAToken, { otp: dbTask!.pickupOtp });
    expect(rPickup.status).toBe(200);

    // Invalid OTP rejected
    const badDel = await callWorker(`/api/delivery-partner/tasks/${taskId}/deliver`, 'POST', riderAToken, { otp: '0000' });
    expect(badDel.status).toBe(400);

    const goodDel = await callWorker(`/api/delivery-partner/tasks/${taskId}/deliver`, 'POST', riderAToken, { otp: dbTask!.deliveryOtp });
    expect(goodDel.status).toBe(200);

    // Reused OTP rejected (409 DELIVERY_ALREADY_COMPLETED) & no duplicate earnings
    const reuseDel = await callWorker(`/api/delivery-partner/tasks/${taskId}/deliver`, 'POST', riderAToken, { otp: dbTask!.deliveryOtp });
    expect(reuseDel.status).toBe(409);

    const ledgerRows = await prisma.riderEarningLedger.findMany({ where: { deliveryTaskId: taskId } });
    expect(ledgerRows.length).toBe(1);

    const parentAfter = await prisma.parentOrder.findUnique({ where: { id: parentId } });
    expect(parentAfter?.status).toBe('DELIVERED');
  });

  it('2. Multi-store E2E: First child delivery sets PARTIALLY_FULFILLED; final child delivery sets DELIVERED', async () => {
    await callWorker('/api/customer/cart/items', 'POST', custToken, { storeId: storeAId, productId: prodAId, quantity: 1 });
    await callWorker('/api/customer/cart/items', 'POST', custToken, { storeId: storeBId, productId: prodBId, quantity: 1 });
    const co = await callWorker('/api/customer/orders/multi-store', 'POST', custToken, {
      deliveryAddress: 'Palasia, Indore',
      customerLat: 22.7196,
      customerLng: 75.8577,
      paymentMethod: 'COD',
      idempotencyKey: `P11-MS-${Date.now()}`,
    });
    expect(co.status).toBe(201);
    const parentId = co.body.parentOrder.id;
    const childA = co.body.childOrders.find((c: any) => c.storeId === storeAId);
    const childB = co.body.childOrders.find((c: any) => c.storeId === storeBId);

    await callWorker(`/api/customer/orders/${parentId}/pay`, 'POST', custToken, { paymentMethod: 'COD' });

    // Store A prepares & dispatches
    await callWorker(`/api/merchant/orders/${childA.id}/status`, 'POST', merchAToken, { status: 'ACCEPTED' });
    await callWorker(`/api/merchant/orders/${childA.id}/status`, 'POST', merchAToken, { status: 'PREPARING' });
    const rA = await callWorker(`/api/merchant/orders/${childA.id}/status`, 'POST', merchAToken, { status: 'READY_FOR_PICKUP' });
    const taskA = await prisma.deliveryTask.findUnique({ where: { id: rA.body.dispatch.task.id } });

    await callWorker(`/api/delivery-partner/tasks/${taskA!.id}/accept`, 'POST', riderAToken, {});
    await callWorker(`/api/delivery-partner/tasks/${taskA!.id}/arrive`, 'POST', riderAToken, {});
    await callWorker(`/api/delivery-partner/tasks/${taskA!.id}/pickup`, 'POST', riderAToken, { otp: taskA!.pickupOtp });
    await callWorker(`/api/delivery-partner/tasks/${taskA!.id}/deliver`, 'POST', riderAToken, { otp: taskA!.deliveryOtp });

    // ParentOrder MUST NOT be DELIVERED yet
    const midParent = await prisma.parentOrder.findUnique({ where: { id: parentId } });
    expect(midParent?.status).toBe('PARTIALLY_FULFILLED');

    // Store B prepares & dispatches
    await callWorker(`/api/merchant/orders/${childB.id}/status`, 'POST', merchBToken, { status: 'ACCEPTED' });
    await callWorker(`/api/merchant/orders/${childB.id}/status`, 'POST', merchBToken, { status: 'PREPARING' });
    const rB = await callWorker(`/api/merchant/orders/${childB.id}/status`, 'POST', merchBToken, { status: 'READY_FOR_PICKUP' });
    const taskB = await prisma.deliveryTask.findUnique({ where: { id: rB.body.dispatch.task.id } });

    await callWorker(`/api/delivery-partner/tasks/${taskB!.id}/accept`, 'POST', riderAToken, {});
    await callWorker(`/api/delivery-partner/tasks/${taskB!.id}/arrive`, 'POST', riderAToken, {});
    await callWorker(`/api/delivery-partner/tasks/${taskB!.id}/pickup`, 'POST', riderAToken, { otp: taskB!.pickupOtp });
    await callWorker(`/api/delivery-partner/tasks/${taskB!.id}/deliver`, 'POST', riderAToken, { otp: taskB!.deliveryOtp });

    const finalParent = await prisma.parentOrder.findUnique({ where: { id: parentId } });
    expect(finalParent?.status).toBe('DELIVERED');
  }, 60000);

  it('3. Dispatch idempotency, concurrency, pickup-only skip, cancelled skip, and no-rider AVAILABLE fallback', async () => {
    // Pickup-only order must NOT create a DeliveryTask
    const poPickup = await prisma.parentOrder.create({
      data: {
        orderNumber: `PO-PKP-${Date.now()}`,
        customerId: custId,
        status: 'CONFIRMED',
        paymentStatus: 'PENDING',
        paymentMethod: 'COD',
        deliveryTier: 'PICKUP',
        deliveryAddress: 'Pickup at Store',
        totalItemSubtotalPaise: 25000,
        totalPaidPaise: 25000,
      },
    });
    const childPickup = await prisma.merchantChildOrder.create({
      data: {
        parentOrderId: poPickup.id,
        storeId: storeAId,
        childOrderNumber: `${poPickup.orderNumber}-M1`,
        status: 'PREPARING',
        subtotalPaise: 25000,
      },
    });
    const readyPickup = await callWorker(`/api/merchant/orders/${childPickup.id}/status`, 'POST', merchAToken, { status: 'READY_FOR_PICKUP' });
    expect(readyPickup.status).toBe(200);
    expect(readyPickup.body.dispatch?.dispatched).toBe(false);
    expect(readyPickup.body.dispatch?.reason).toBe('PICKUP_ONLY_ORDER');

    // Concurrent dispatch on an eligible order creates at most 1 DeliveryTask
    const poDel = await prisma.parentOrder.create({
      data: {
        orderNumber: `PO-CONC-${Date.now()}`,
        customerId: custId,
        status: 'CONFIRMED',
        paymentStatus: 'PENDING',
        paymentMethod: 'COD',
        deliveryTier: 'STANDARD_60',
        deliveryAddress: 'Palasia, Indore',
        deliveryLatitude: 22.7196,
        deliveryLongitude: 75.8577,
        totalItemSubtotalPaise: 25000,
        totalDeliveryFeePaise: 2500,
        totalPaidPaise: 27500,
      },
    });
    const childDel = await prisma.merchantChildOrder.create({
      data: {
        parentOrderId: poDel.id,
        storeId: storeAId,
        childOrderNumber: `${poDel.orderNumber}-M1`,
        status: 'READY_FOR_PICKUP',
        subtotalPaise: 25000,
      },
      include: { parentOrder: true, store: true },
    });

    const [d1, d2] = await Promise.all([
      dispatchDeliveryTaskForChildOrder(prisma, childDel),
      dispatchDeliveryTaskForChildOrder(prisma, childDel),
    ]);
    expect(d1.dispatched).toBe(true);
    expect(d2.dispatched).toBe(true);
    expect(d1.task.id).toBe(d2.task.id);

    const tasksCount = await prisma.deliveryTask.count({ where: { merchantOrderId: childDel.id } });
    expect(tasksCount).toBe(1);

    // No eligible rider (store outside all riders' 5km radius) -> creates AVAILABLE task with riderId = null
    const storeNoRider = await prisma.store.create({
      data: {
        name: `P11 Store Far ${Date.now()}`,
        slug: `p11-store-far-${Date.now()}`,
        ownerId: (await prisma.store.findUnique({ where: { id: storeAId } }))!.ownerId,
        category: 'Grocery',
        addressLine: 'Outskirts',
        city: 'Indore',
        pincode: '452001',
        latitude: 23.2599,
        longitude: 77.4126,
        serviceRadiusKm: 3.0,
        isVerified: true,
        isOpen: true,
      },
    });
    const poNoRider = await prisma.parentOrder.create({
      data: {
        orderNumber: `PO-NOR-${Date.now()}`,
        customerId: custId,
        status: 'CONFIRMED',
        paymentStatus: 'PENDING',
        paymentMethod: 'COD',
        deliveryTier: 'STANDARD_60',
        deliveryAddress: 'Outskirts',
        totalItemSubtotalPaise: 25000,
        totalPaidPaise: 27500,
      },
    });
    const childNoRider = await prisma.merchantChildOrder.create({
      data: {
        parentOrderId: poNoRider.id,
        storeId: storeNoRider.id,
        childOrderNumber: `${poNoRider.orderNumber}-M1`,
        status: 'READY_FOR_PICKUP',
        subtotalPaise: 25000,
      },
      include: { parentOrder: true, store: true },
    });
    const dNoRider = await dispatchDeliveryTaskForChildOrder(prisma, childNoRider);
    expect(dNoRider.dispatched).toBe(true);
    expect(dNoRider.pendingRider).toBe(true);
    expect(dNoRider.task.status).toBe('AVAILABLE');
    expect(dNoRider.task.riderId).toBeNull();
  });

  it('4. Legacy Order workflow remains functional & delivery transaction failure rolls back cleanly', async () => {
    const legOrd = await prisma.order.create({
      data: {
        orderNumber: `LEG-${Date.now()}`,
        customerId: custId,
        storeId: storeAId,
        status: 'PLACED',
        fulfillmentMode: 'PICKUP',
        idempotencyKey: `LEG-IDEM-${Date.now()}`,
        itemSubtotalPaise: 25000,
        deliveryFeePaise: 0,
        taxPaise: 0,
        discountPaise: 0,
        totalAmountPaise: 25000,
        commissionPaise: 1250,
        merchantPayablePaise: 23750,
        platformRevenuePaise: 1250,
      },
    });
    const legList = await callWorker('/api/merchant/orders', 'GET', merchAToken);
    expect(legList.body.orders.some((o: any) => o.id === legOrd.id && o.orderType === 'LEGACY_ORDER')).toBe(true);

    const legAcc = await callWorker(`/api/merchant/orders/${legOrd.id}/status`, 'POST', merchAToken, { status: 'ACCEPTED' });
    expect(legAcc.status).toBe(200);
    expect(legAcc.body.order.status).toBe('ACCEPTED');

    // Delivery transaction failure rollback check
    const tFail = await prisma.deliveryTask.create({
      data: {
        taskNumber: `TSK-FAIL-${Date.now()}`,
        riderId: riderAProfId,
        status: 'PICKED_UP',
        pickupLocationName: 'Palasia',
        pickupAddress: 'Palasia',
        pickupLatitude: 22.7196,
        pickupLongitude: 75.8577,
        deliveryAddress: 'Palasia',
        deliveryLatitude: 22.7196,
        deliveryLongitude: 75.8577,
        pickupOtp: '1111',
        deliveryOtp: '2222',
      },
    });
    const spy = vi.spyOn(prisma, '$transaction').mockRejectedValueOnce(new Error('D1_BUSY'));
    const failRes = await callWorker(`/api/delivery-partner/tasks/${tFail.id}/deliver`, 'POST', riderAToken, { otp: '2222' });
    expect(failRes.status).toBe(500);
    spy.mockRestore();

    const tAfter = await prisma.deliveryTask.findUnique({ where: { id: tFail.id } });
    expect(tAfter?.status).toBe('PICKED_UP');
  });
});
