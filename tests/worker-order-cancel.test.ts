import { describe, it, expect, beforeAll, vi } from 'vitest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import workerApp from '../server/src/worker';
import { prisma } from '../server/src/db';

const JWT_SECRET = process.env.JWT_SECRET || 'everybazar-local-dev-secret-change-in-production';
const workerEnv = { JWT_SECRET, __PRISMA_OVERRIDE__: prisma } as any;

async function callWorker(path: string, method: string, token?: string, body?: any) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return workerApp.request(
    `http://localhost${path}`,
    {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    },
    workerEnv
  );
}

describe('Phase 9 — Worker Customer Order Cancellation & Atomic Stock Restoration', () => {
  let custAToken = '';
  let custBToken = '';
  let custAId = '';
  let storeId = '';
  let prodId = '';

  beforeAll(async () => {
    const ts = Date.now();
    const pwHash = await bcrypt.hash('TestPass@123', 10);

    const custA = await prisma.user.create({
      data: { email: `wcancel_a_${ts}@test.local`, name: 'Cancel A', passwordHash: pwHash, role: 'CUSTOMER' },
    });
    const custB = await prisma.user.create({
      data: { email: `wcancel_b_${ts}@test.local`, name: 'Cancel B', passwordHash: pwHash, role: 'CUSTOMER' },
    });
    const merch = await prisma.user.create({
      data: { email: `wcancel_m_${ts}@test.local`, name: 'Cancel Merch', passwordHash: pwHash, role: 'MERCHANT' },
    });

    custAId = custA.id;
    custAToken = jwt.sign({ userId: custA.id, id: custA.id, email: custA.email, role: 'CUSTOMER' }, JWT_SECRET);
    custBToken = jwt.sign({ userId: custB.id, id: custB.id, email: custB.email, role: 'CUSTOMER' }, JWT_SECRET);

    const store = await prisma.store.create({
      data: {
        name: `Worker Cancel Store ${ts}`,
        slug: `w-cancel-store-${ts}`,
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

    const prod = await prisma.product.create({
      data: {
        storeId,
        name: `Worker Cancel Item ${ts}`,
        category: 'Grocery',
        pricePaise: 25000,
        mrpPaise: 28000,
        stock: 50,
        isAvailable: true,
      },
    });
    prodId = prod.id;
  });

  async function createConfirmedParentOrder(qty = 2, paymentMethod: 'COD' | 'ONLINE' = 'COD') {
    const po = await prisma.parentOrder.create({
      data: {
        orderNumber: `PO-CAN-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        customerId: custAId,
        status: 'CONFIRMED',
        paymentStatus: paymentMethod === 'ONLINE' ? 'PAID' : 'PENDING',
        paymentMethod,
        deliveryTier: 'STANDARD_60',
        deliveryAddress: 'Palasia, Indore',
        deliveryLatitude: 22.7196,
        deliveryLongitude: 75.8577,
        deliveryEtaMinutes: 45,
        totalItemSubtotalPaise: 25000 * qty,
        totalDeliveryFeePaise: 2500,
        totalDiscountPaise: 0,
        totalTaxPaise: 0,
        totalPaidPaise: 25000 * qty + 2500,
        refundedAmountPaise: 0,
      },
    });

    await prisma.merchantChildOrder.create({
      data: {
        parentOrderId: po.id,
        storeId,
        childOrderNumber: `${po.orderNumber}-M1`,
        status: 'ACCEPTED',
        subtotalPaise: 25000 * qty,
        commissionRatePct: 5.0,
        commissionPaise: Math.round(25000 * qty * 0.05),
        merchantPayablePaise: Math.round(25000 * qty * 0.95),
        items: {
          create: {
            productId: prodId,
            productName: 'Worker Cancel Item',
            quantity: qty,
            unitPricePaise: 25000,
            totalPricePaise: 25000 * qty,
          },
        },
      },
    });

    await prisma.product.update({
      where: { id: prodId },
      data: { stock: { decrement: qty } },
    });

    return po;
  }

  it('1. Rejects unauthorized cancellation (401)', async () => {
    const res = await callWorker('/api/customer/orders/some-id/cancel', 'POST');
    expect(res.status).toBe(401);
  });

  it('2. Rejects another customer cancelling Customer A order (403)', async () => {
    const po = await createConfirmedParentOrder(1);
    const stockBefore = (await prisma.product.findUnique({ where: { id: prodId } }))!.stock;

    const res = await callWorker(`/api/customer/orders/${po.id}/cancel`, 'POST', custBToken, { reason: 'Hijack' });
    expect(res.status).toBe(403);

    const poAfter = await prisma.parentOrder.findUnique({ where: { id: po.id } });
    expect(poAfter?.status).toBe('CONFIRMED');
    const stockAfter = (await prisma.product.findUnique({ where: { id: prodId } }))!.stock;
    expect(stockAfter).toBe(stockBefore);
  });

  it('3-4. Valid cancellation restores stock exactly once & sets REFUNDED for PAID orders', async () => {
    const stockInitial = (await prisma.product.findUnique({ where: { id: prodId } }))!.stock;
    const po = await createConfirmedParentOrder(3, 'ONLINE');
    const stockAfterPay = (await prisma.product.findUnique({ where: { id: prodId } }))!.stock;
    expect(stockAfterPay).toBe(stockInitial - 3);

    const res = await callWorker(`/api/customer/orders/${po.id}/cancel`, 'POST', custAToken, { reason: 'Changed mind' });
    expect(res.status).toBe(200);
    const data: any = await res.json();
    expect(data.status).toBe('CANCELLED');
    expect(data.stockRestored).toBe(true);

    const stockRestored = (await prisma.product.findUnique({ where: { id: prodId } }))!.stock;
    expect(stockRestored).toBe(stockInitial);

    const poAfter = await prisma.parentOrder.findUnique({ where: { id: po.id } });
    expect(poAfter?.status).toBe('CANCELLED');
    expect(poAfter?.paymentStatus).toBe('REFUNDED');
    expect(poAfter?.refundedAmountPaise).toBe(po.totalPaidPaise);
  });

  it('5. Repeated cancellation returns 409 without duplicate stock restoration', async () => {
    const stockInitial = (await prisma.product.findUnique({ where: { id: prodId } }))!.stock;
    const po = await createConfirmedParentOrder(2, 'COD');

    const r1 = await callWorker(`/api/customer/orders/${po.id}/cancel`, 'POST', custAToken);
    expect(r1.status).toBe(200);

    const r2 = await callWorker(`/api/customer/orders/${po.id}/cancel`, 'POST', custAToken);
    expect(r2.status).toBe(409);

    const stockFinal = (await prisma.product.findUnique({ where: { id: prodId } }))!.stock;
    expect(stockFinal).toBe(stockInitial);
  });

  it('6. Concurrent cancellation requests allow exactly 1 winner and restore stock once', async () => {
    const stockInitial = (await prisma.product.findUnique({ where: { id: prodId } }))!.stock;
    const po = await createConfirmedParentOrder(4, 'COD');

    const [c1, c2] = await Promise.all([
      callWorker(`/api/customer/orders/${po.id}/cancel`, 'POST', custAToken),
      callWorker(`/api/customer/orders/${po.id}/cancel`, 'POST', custAToken),
    ]);

    const statuses = [c1.status, c2.status];
    expect(statuses.filter((s) => s === 200).length).toBe(1);
    expect(statuses.filter((s) => s === 409).length).toBe(1);

    const stockFinal = (await prisma.product.findUnique({ where: { id: prodId } }))!.stock;
    expect(stockFinal).toBe(stockInitial);
  });

  it('7. Rejects cancellation after unsupported order-state transition (DELIVERED)', async () => {
    const po = await createConfirmedParentOrder(1, 'COD');
    await prisma.parentOrder.update({ where: { id: po.id }, data: { status: 'DELIVERED' } });

    const res = await callWorker(`/api/customer/orders/${po.id}/cancel`, 'POST', custAToken);
    expect(res.status).toBe(400);
  });

  it('8. Transaction failure triggers compensating rollback and leaks no DB internals', async () => {
    const po = await createConfirmedParentOrder(2, 'COD');
    const stockBeforeFail = (await prisma.product.findUnique({ where: { id: prodId } }))!.stock;

    const txSpy = vi.spyOn(prisma, '$transaction').mockRejectedValueOnce(new Error('SQLITE_BUSY: internal lock'));

    const res = await callWorker(`/api/customer/orders/${po.id}/cancel`, 'POST', custAToken);
    expect(res.status).toBe(500);
    const body: any = await res.json();
    expect(String(body.error)).toBe('Failed to cancel order');
    expect(JSON.stringify(body)).not.toMatch(/SQLITE_BUSY|prisma/i);

    txSpy.mockRestore();

    const poAfter = await prisma.parentOrder.findUnique({ where: { id: po.id } });
    expect(poAfter?.status).toBe('CONFIRMED');
    const stockAfterFail = (await prisma.product.findUnique({ where: { id: prodId } }))!.stock;
    expect(stockAfterFail).toBe(stockBeforeFail);
  });
});
