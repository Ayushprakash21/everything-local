import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import app from '../server/src/index';
import { prisma } from '../server/src/db';
import { PaymentLifecycleEngine, WebhookPayload } from '../server/src/core/paymentLifecycleEngine';

const JWT_SECRET = process.env.JWT_SECRET || 'everybazar-local-dev-secret-change-in-production';
const WEBHOOK_SECRET = 'phase6_payment_webhook_secret_2026_test';

function signWebhook(rawPayload: string, secret = WEBHOOK_SECRET): string {
  return crypto.createHmac('sha256', secret).update(rawPayload).digest('hex');
}

describe('Phase 6 — Complete Payment Lifecycle & Webhook Verification', () => {
  let custToken = '';
  let adminToken = '';
  let storeId = '';
  let prodId = '';

  beforeAll(async () => {
    const ts = Date.now();
    const pwHash = await bcrypt.hash('TestPass@123', 10);

    const cust = await prisma.user.create({
      data: { email: `pay_cust_${ts}@test.local`, name: 'Pay Cust', passwordHash: pwHash, role: 'CUSTOMER' },
    });
    const admin = await prisma.user.create({
      data: { email: `pay_admin_${ts}@test.local`, name: 'Pay Admin', passwordHash: pwHash, role: 'ADMIN' },
    });
    const merch = await prisma.user.create({
      data: { email: `pay_merch_${ts}@test.local`, name: 'Pay Merch', passwordHash: pwHash, role: 'MERCHANT' },
    });

    const store = await prisma.store.create({
      data: {
        name: `Pay Store ${ts}`,
        slug: `pay-store-${ts}`,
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
        name: `Pay Item ${ts}`,
        category: 'Grocery',
        pricePaise: 35000,
        mrpPaise: 38000,
        stock: 20,
        isAvailable: true,
      },
    });
    prodId = prod.id;

    custToken = jwt.sign({ userId: cust.id, id: cust.id, email: cust.email, role: 'CUSTOMER' }, JWT_SECRET);
    adminToken = jwt.sign({ userId: admin.id, id: admin.id, email: admin.email, role: 'ADMIN' }, JWT_SECRET);
  });

  async function placeOrder(tag: string) {
    await request(app)
      .post('/api/customer/cart/items')
      .set('Authorization', `Bearer ${custToken}`)
      .send({ storeId, productId: prodId, quantity: 1 });

    const res = await request(app)
      .post('/api/customer/orders/checkout')
      .set('Authorization', `Bearer ${custToken}`)
      .send({ fulfillmentMode: 'PICKUP', idempotencyKey: `PAY-${tag}-${Date.now()}` });

    expect(res.status).toBe(201);
    return res.body.order;
  }

  it('1-2. Payment initiation and successful payment confirmation via signed webhook', () => {
    const raw = JSON.stringify({ eventId: `evt_cap_${Date.now()}`, orderNumber: 'ORD-PAY-1', amountPaise: 35000 });
    const sig = signWebhook(raw);

    const authPayload: WebhookPayload = {
      eventId: `evt_auth_${Date.now()}`,
      eventType: 'payment.authorized',
      paymentId: 'pay_auth_1',
      orderNumber: 'ORD-PAY-1',
      amountPaise: 35000,
      status: 'AUTHORIZED',
      signature: signWebhook(JSON.stringify({ step: 'init' })),
      rawPayload: JSON.stringify({ step: 'init' }),
    };
    const initRes = PaymentLifecycleEngine.processWebhookEvent(authPayload, WEBHOOK_SECRET, 35000);
    expect(initRes.success).toBe(true);
    expect(initRes.status).toBe('AUTHORIZED');

    const capPayload: WebhookPayload = {
      eventId: `evt_cap_${Date.now()}`,
      eventType: 'payment.captured',
      paymentId: 'pay_cap_1',
      orderNumber: 'ORD-PAY-1',
      amountPaise: 35000,
      status: 'CAPTURED',
      signature: sig,
      rawPayload: raw,
    };
    const capRes = PaymentLifecycleEngine.processWebhookEvent(capPayload, WEBHOOK_SECRET, 35000);
    expect(capRes.success).toBe(true);
    expect(capRes.isDuplicate).toBe(false);
    expect(capRes.status).toBe('CAPTURED');
  });

  it('3. Failed payment transitions cleanly to FAILED', () => {
    const raw = JSON.stringify({ eventId: `evt_fail_${Date.now()}`, orderNumber: 'ORD-PAY-2' });
    const payload: WebhookPayload = {
      eventId: `evt_fail_${Date.now()}`,
      eventType: 'payment.failed',
      paymentId: 'pay_fail_1',
      orderNumber: 'ORD-PAY-2',
      amountPaise: 35000,
      status: 'FAILED',
      signature: signWebhook(raw),
      rawPayload: raw,
    };
    const res = PaymentLifecycleEngine.processWebhookEvent(payload, WEBHOOK_SECRET, 35000);
    expect(res.success).toBe(true);
    expect(res.status).toBe('FAILED');
  });

  it('4-5. Duplicate and delayed webhooks are processed idempotently', () => {
    const eventId = `evt_dup_${Date.now()}`;
    const raw = JSON.stringify({ eventId, orderNumber: 'ORD-PAY-3' });
    const payload: WebhookPayload = {
      eventId,
      eventType: 'payment.captured',
      paymentId: 'pay_dup_1',
      orderNumber: 'ORD-PAY-3',
      amountPaise: 35000,
      status: 'CAPTURED',
      signature: signWebhook(raw),
      rawPayload: raw,
    };

    const first = PaymentLifecycleEngine.processWebhookEvent(payload, WEBHOOK_SECRET, 35000);
    expect(first.isDuplicate).toBe(false);

    // Delayed / duplicate re-delivery of the same eventId
    const delayed = PaymentLifecycleEngine.processWebhookEvent(payload, WEBHOOK_SECRET, 35000);
    expect(delayed.success).toBe(true);
    expect(delayed.isDuplicate).toBe(true);
  });

  it('6. Invalid webhook signature is rejected', () => {
    const raw = JSON.stringify({ eventId: `evt_bad_${Date.now()}`, orderNumber: 'ORD-PAY-4' });
    const payload: WebhookPayload = {
      eventId: `evt_bad_${Date.now()}`,
      eventType: 'payment.captured',
      paymentId: 'pay_bad_1',
      orderNumber: 'ORD-PAY-4',
      amountPaise: 35000,
      status: 'CAPTURED',
      signature: 'deadbeef'.repeat(8),
      rawPayload: raw,
    };
    expect(() => PaymentLifecycleEngine.processWebhookEvent(payload, WEBHOOK_SECRET, 35000)).toThrow(
      /Invalid webhook signature/i
    );
  });

  it('7. Payment amount mismatch triggers RECONCILIATION_REQUIRED', () => {
    const raw = JSON.stringify({ eventId: `evt_mis_${Date.now()}`, amountPaise: 100 });
    const payload: WebhookPayload = {
      eventId: `evt_mis_${Date.now()}`,
      eventType: 'payment.captured',
      paymentId: 'pay_mis_1',
      orderNumber: 'ORD-PAY-5',
      amountPaise: 100,
      status: 'CAPTURED',
      signature: signWebhook(raw),
      rawPayload: raw,
    };
    const res = PaymentLifecycleEngine.processWebhookEvent(payload, WEBHOOK_SECRET, 35000);
    expect(res.success).toBe(false);
    expect(res.status).toBe('RECONCILIATION_REQUIRED');
  });

  it('8. Order cancellation restores stock and sets status CANCELLED', async () => {
    const stockBefore = (await prisma.product.findUnique({ where: { id: prodId } }))!.stock;
    const order = await placeOrder('CANCEL');

    const cancelRes = await request(app)
      .post(`/api/customer/orders/${order.id}/cancel`)
      .set('Authorization', `Bearer ${custToken}`)
      .send({ reason: 'Customer cancelled' });
    expect(cancelRes.status).toBe(200);

    const orderAfter = await prisma.order.findUnique({ where: { id: order.id } });
    expect(orderAfter?.status).toBe('CANCELLED');

    const stockAfter = (await prisma.product.findUnique({ where: { id: prodId } }))!.stock;
    expect(stockAfter).toBe(stockBefore);
  });

  it('9-10. Refund initiation and duplicate refund notification handling', async () => {
    const order = await placeOrder('REFUND');

    const refundRes = await request(app)
      .post(`/api/admin/finance/refunds/${order.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Damaged item' });
    expect(refundRes.status).toBe(200);

    const refundedOrder = await prisma.order.findUnique({ where: { id: order.id } });
    expect(refundedOrder?.status).toBe('REFUNDED');

    const ledgerEntries = await prisma.financialLedgerEntry.findMany({
      where: { orderId: order.id, entryType: 'REFUND_DEBIT' },
    });
    expect(ledgerEntries.length).toBe(1);
    expect(ledgerEntries[0].amountPaise).toBe(-order.totalAmountPaise);

    // Duplicate admin refund attempt rejected
    const dupAdminRefund = await request(app)
      .post(`/api/admin/finance/refunds/${order.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Duplicate attempt' });
    expect(dupAdminRefund.status).toBe(400);

    // Webhook refund.processed + duplicate notification
    const eventId = `evt_ref_${Date.now()}`;
    const raw = JSON.stringify({ eventId, orderNumber: order.orderNumber });
    const refundWebhook: WebhookPayload = {
      eventId,
      eventType: 'refund.processed',
      paymentId: 'pay_ref_1',
      orderNumber: order.orderNumber,
      amountPaise: order.totalAmountPaise,
      status: 'REFUNDED',
      signature: signWebhook(raw),
      rawPayload: raw,
    };
    const w1 = PaymentLifecycleEngine.processWebhookEvent(refundWebhook, WEBHOOK_SECRET);
    expect(w1.success).toBe(true);
    expect(w1.isDuplicate).toBe(false);
    expect(w1.status).toBe('REFUNDED');

    const w2 = PaymentLifecycleEngine.processWebhookEvent(refundWebhook, WEBHOOK_SECRET);
    expect(w2.success).toBe(true);
    expect(w2.isDuplicate).toBe(true);
  });
});
