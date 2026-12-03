import { describe, it, expect, beforeAll, vi } from 'vitest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import workerApp from '../server/src/worker';
import { prisma } from '../server/src/db';

const JWT_SECRET = process.env.JWT_SECRET || 'everybazar-local-dev-secret-change-in-production';
const workerEnv = { JWT_SECRET, __PRISMA_OVERRIDE__: prisma } as any;

async function callDeliver(taskId: string, token: string, otp: string) {
  const res = await workerApp.request(
    `http://localhost/api/delivery-partner/tasks/${taskId}/deliver`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ otp }),
    },
    workerEnv
  );
  return { status: res.status, body: (await res.json()) as any };
}

describe('Phase 13 — Delivery OTP Security & Concurrent Delivery Hardening', () => {
  let custId = '';
  let storeId = '';
  let riderAToken = '';
  let riderBToken = '';
  let riderAProfId = '';

  beforeAll(async () => {
    const ts = Date.now();
    const pwHash = await bcrypt.hash('TestPass@123', 10);

    const cust = await prisma.user.create({
      data: { email: `p13_c_${ts}@test.local`, name: 'P13 Cust', passwordHash: pwHash, role: 'CUSTOMER' },
    });
    const merch = await prisma.user.create({
      data: { email: `p13_m_${ts}@test.local`, name: 'P13 Merch', passwordHash: pwHash, role: 'MERCHANT' },
    });
    const rA = await prisma.user.create({
      data: { email: `p13_ra_${ts}@test.local`, name: 'P13 Rider A', passwordHash: pwHash, role: 'RIDER' },
    });
    const rB = await prisma.user.create({
      data: { email: `p13_rb_${ts}@test.local`, name: 'P13 Rider B', passwordHash: pwHash, role: 'RIDER' },
    });

    custId = cust.id;
    riderAToken = jwt.sign({ userId: rA.id, id: rA.id, email: rA.email, role: 'RIDER' }, JWT_SECRET);
    riderBToken = jwt.sign({ userId: rB.id, id: rB.id, email: rB.email, role: 'RIDER' }, JWT_SECRET);

    const store = await prisma.store.create({
      data: {
        name: `P13 Store ${ts}`,
        slug: `p13-store-${ts}`,
        ownerId: merch.id,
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
    storeId = store.id;

    const rpA = await prisma.riderProfile.create({
      data: {
        userId: rA.id,
        riderCode: `P13-RA-${ts}`,
        vehicleType: 'BIKE',
        vehicleNumber: 'MP09P13A',
        drivingLicenceNumber: `DL-P13A-${ts}`,
        isVerified: true,
        isActive: true,
        isOnline: true,
        approvalStatus: 'APPROVED',
      },
    });
    riderAProfId = rpA.id;

    await prisma.riderProfile.create({
      data: {
        userId: rB.id,
        riderCode: `P13-RB-${ts}`,
        vehicleType: 'BIKE',
        vehicleNumber: 'MP09P13B',
        drivingLicenceNumber: `DL-P13B-${ts}`,
        isVerified: true,
        isActive: true,
        isOnline: true,
        approvalStatus: 'APPROVED',
      },
    });
  });

  async function createPickedUpTask(opts: { expiresAt?: Date; maxAttempts?: number; childCount?: number } = {}) {
    const uniq = `${Date.now()}-${Math.floor(Math.random() * 100000)}`;
    const po = await prisma.parentOrder.create({
      data: {
        orderNumber: `P13-PO-${uniq}`,
        customerId: custId,
        status: 'CONFIRMED',
        paymentStatus: 'PENDING',
        paymentMethod: 'COD',
        deliveryAddress: 'Palasia, Indore',
        totalItemSubtotalPaise: 25000,
        totalPaidPaise: 27500,
      },
    });

    const childCount = opts.childCount || 1;
    const children: any[] = [];
    for (let i = 0; i < childCount; i++) {
      const ch = await prisma.merchantChildOrder.create({
        data: {
          parentOrderId: po.id,
          storeId,
          childOrderNumber: `${po.orderNumber}-M${i + 1}`,
          status: 'READY_FOR_PICKUP',
          subtotalPaise: 25000,
        },
      });
      children.push(ch);
    }

    const task = await prisma.deliveryTask.create({
      data: {
        taskNumber: `P13-TSK-${uniq}`,
        parentOrderId: po.id,
        merchantOrderId: children[0].id,
        riderId: riderAProfId,
        status: 'PICKED_UP',
        pickupLocationName: 'P13 Store',
        pickupAddress: 'Palasia, Indore',
        pickupLatitude: 22.7196,
        pickupLongitude: 75.8577,
        deliveryAddress: 'Palasia, Indore',
        deliveryLatitude: 22.7196,
        deliveryLongitude: 75.8577,
        riderBasePayoutPaise: 2500,
        totalPayoutPaise: 2500,
        pickupOtp: '1234',
        deliveryOtp: '5678',
        deliveryOtpExpiresAt: opts.expiresAt ?? new Date(Date.now() + 60 * 60 * 1000),
        deliveryOtpAttempts: 0,
        deliveryOtpMaxAttempts: opts.maxAttempts ?? 5,
      },
    });

    return { po, children, task };
  }

  it('1 & 6. Valid delivery OTP completes task (200); reused OTP returns 409 DELIVERY_ALREADY_COMPLETED', async () => {
    const { po, task } = await createPickedUpTask();
    const ok = await callDeliver(task.id, riderAToken, '5678');
    expect(ok.status).toBe(200);
    expect(ok.body.success).toBe(true);

    const poAfter = await prisma.parentOrder.findUnique({ where: { id: po.id } });
    expect(poAfter?.status).toBe('DELIVERED');

    const reuse = await callDeliver(task.id, riderAToken, '5678');
    expect(reuse.status).toBe(409);
    expect(reuse.body.code).toBe('DELIVERY_ALREADY_COMPLETED');
  });

  it('2 & 4. Invalid OTP increments attempts atomically and locks at maxAttempts (423 DELIVERY_OTP_LOCKED)', async () => {
    const { task } = await createPickedUpTask({ maxAttempts: 3 });

    const a1 = await callDeliver(task.id, riderAToken, '0001');
    expect(a1.status).toBe(400);
    expect(a1.body.code).toBe('INVALID_DELIVERY_OTP');
    expect(a1.body.attemptsRemaining).toBe(2);

    const a2 = await callDeliver(task.id, riderAToken, '0002');
    expect(a2.status).toBe(400);
    expect(a2.body.attemptsRemaining).toBe(1);

    const a3 = await callDeliver(task.id, riderAToken, '0003');
    expect(a3.status).toBe(423);
    expect(a3.body.code).toBe('DELIVERY_OTP_LOCKED');

    // Even valid OTP is rejected once locked
    const validAfterLock = await callDeliver(task.id, riderAToken, '5678');
    expect(validAfterLock.status).toBe(423);
    expect(validAfterLock.body.code).toBe('DELIVERY_OTP_LOCKED');
  });

  it('3. Expired OTP is rejected with 400 DELIVERY_OTP_EXPIRED', async () => {
    const { task } = await createPickedUpTask({ expiresAt: new Date(Date.now() - 60 * 1000) });
    const res = await callDeliver(task.id, riderAToken, '5678');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('DELIVERY_OTP_EXPIRED');
  });

  it('5. Concurrent invalid OTP attempts cannot bypass maxAttempts limit', async () => {
    const { task } = await createPickedUpTask({ maxAttempts: 3 });
    const attempts = await Promise.all(
      Array.from({ length: 6 }, (_, i) => callDeliver(task.id, riderAToken, `900${i}`))
    );
    expect(attempts.some((r) => r.status === 423 && r.body.code === 'DELIVERY_OTP_LOCKED')).toBe(true);

    const dbTask = await prisma.deliveryTask.findUnique({ where: { id: task.id } });
    expect(dbTask?.deliveryOtpAttempts).toBeLessThanOrEqual(3);
  });

  it('7 & 8. Concurrent delivery requests yield 1x 200, 1x 409, and exactly 1 RiderEarningLedger row', async () => {
    const { task } = await createPickedUpTask();
    const [d1, d2] = await Promise.all([
      callDeliver(task.id, riderAToken, '5678'),
      callDeliver(task.id, riderAToken, '5678'),
    ]);
    const statuses = [d1.status, d2.status].sort();
    expect(statuses).toEqual([200, 409]);

    const ledgerRows = await prisma.riderEarningLedger.findMany({
      where: { deliveryTaskId: task.id, type: 'BASE_PAYOUT' },
    });
    expect(ledgerRows.length).toBe(1);
  });

  it('9. Multi-store parent synchronization sets PARTIALLY_FULFILLED after 1st child, DELIVERED after final child', async () => {
    const { po, children, task: task1 } = await createPickedUpTask({ childCount: 2 });
    const d1 = await callDeliver(task1.id, riderAToken, '5678');
    expect(d1.status).toBe(200);

    const mid = await prisma.parentOrder.findUnique({ where: { id: po.id } });
    expect(mid?.status).toBe('PARTIALLY_FULFILLED');

    const task2 = await prisma.deliveryTask.create({
      data: {
        taskNumber: `P13-TSK2-${Date.now()}`,
        parentOrderId: po.id,
        merchantOrderId: children[1].id,
        riderId: riderAProfId,
        status: 'PICKED_UP',
        pickupLocationName: 'P13 Store',
        pickupAddress: 'Palasia, Indore',
        pickupLatitude: 22.7196,
        pickupLongitude: 75.8577,
        deliveryAddress: 'Palasia, Indore',
        deliveryLatitude: 22.7196,
        deliveryLongitude: 75.8577,
        pickupOtp: '1234',
        deliveryOtp: '4321',
        deliveryOtpExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
    const d2 = await callDeliver(task2.id, riderAToken, '4321');
    expect(d2.status).toBe(200);

    const end = await prisma.parentOrder.findUnique({ where: { id: po.id } });
    expect(end?.status).toBe('DELIVERED');
  });

  it('10. Unauthorized rider delivery attempt is rejected with 403', async () => {
    const { task } = await createPickedUpTask();
    const res = await callDeliver(task.id, riderBToken, '5678');
    expect(res.status).toBe(403);
  });

  it('11. [Mocked $transaction failure] Transaction failure rolls back task status to PICKED_UP and allows recovery', async () => {
    const { task } = await createPickedUpTask();
    const origTx = prisma.$transaction.bind(prisma);
    const spy = vi.spyOn(prisma, '$transaction')
      .mockRejectedValueOnce(new Error('D1_TRANSIENT_FAILURE'))
      .mockImplementation(origTx as any);

    const failRes = await callDeliver(task.id, riderAToken, '5678');
    expect(failRes.status).toBe(500);
    expect(JSON.stringify(failRes.body)).not.toMatch(/D1_TRANSIENT_FAILURE|prisma/i);

    const afterFail = await prisma.deliveryTask.findUnique({ where: { id: task.id } });
    expect(afterFail?.status).toBe('PICKED_UP');

    // Recovery succeeds cleanly
    const recoverRes = await callDeliver(task.id, riderAToken, '5678');
    expect(recoverRes.status).toBe(200);
    spy.mockRestore();
    delete (prisma as any).$transaction;
  });
});
