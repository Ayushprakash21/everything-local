import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import app from '../server/src/index';
import workerApp from '../server/src/worker';
import { prisma } from '../server/src/db';

const JWT_SECRET = process.env.JWT_SECRET || 'everything_local_super_secret_key_2026_indore';

describe('Phase 5 — Complete 6-Role Multi-Tenant Authorization & Data Isolation (Local Isolated)', () => {
  let tokenA = '';
  let userIdA = '';
  let tokenB = '';
  let userIdB = '';
  let orderIdA = '';

  let merchTokenA = '';
  let merchTokenB = '';
  let merchOrderBId = '';
  let riderTokenA = '';
  let riderTaskBId = '';
  let pharmTokenA = '';
  let rxBId = '';
  let wholesalerTokenA = '';
  let wholesaleProdBId = '';

  beforeAll(async () => {
    const ts = Date.now();
    const pwHash = await bcrypt.hash('TestPass@2026', 6);

    // 1. Customer A & Customer B
    const cA = await prisma.user.create({
      data: { email: `ca_${ts}@test.local`, name: 'Customer A', passwordHash: pwHash, role: 'CUSTOMER' },
    });
    const cB = await prisma.user.create({
      data: { email: `cb_${ts}@test.local`, name: 'Customer B', passwordHash: pwHash, role: 'CUSTOMER' },
    });
    userIdA = cA.id;
    userIdB = cB.id;
    tokenA = jwt.sign({ userId: cA.id, id: cA.id, email: cA.email, role: 'CUSTOMER' }, JWT_SECRET);
    tokenB = jwt.sign({ userId: cB.id, id: cB.id, email: cB.email, role: 'CUSTOMER' }, JWT_SECRET);

    // 2. Merchant A & Merchant B + Store A & Store B
    const mA = await prisma.user.create({
      data: { email: `ma_${ts}@test.local`, name: 'Merchant A', passwordHash: pwHash, role: 'MERCHANT' },
    });
    const mB = await prisma.user.create({
      data: { email: `mb_${ts}@test.local`, name: 'Merchant B', passwordHash: pwHash, role: 'MERCHANT' },
    });
    const stA = await prisma.store.create({
      data: { ownerId: mA.id, name: 'Store A', slug: `store-a-${ts}`, category: 'Grocery', addressLine: 'Palasia', city: 'Indore', pincode: '452001', latitude: 22.724, longitude: 75.883, isOpen: true, isVerified: true },
    });
    const stB = await prisma.store.create({
      data: { ownerId: mB.id, name: 'Store B', slug: `store-b-${ts}`, category: 'Grocery', addressLine: 'Vijay Nagar', city: 'Indore', pincode: '452010', latitude: 22.753, longitude: 75.893, isOpen: true, isVerified: true },
    });
    const ordA = await prisma.order.create({
      data: {
        orderNumber: `ORD-A-${ts}`,
        customerId: cA.id,
        storeId: stA.id,
        itemSubtotalPaise: 25000,
        deliveryFeePaise: 2500,
        totalAmountPaise: 27500,
        commissionPaise: 1250,
        platformRevenuePaise: 1250,
        merchantPayablePaise: 23750,
        status: 'PLACED',
      },
    });
    orderIdA = ordA.id;

    const ordB = await prisma.order.create({
      data: {
        orderNumber: `ORD-B-${ts}`,
        customerId: cB.id,
        storeId: stB.id,
        itemSubtotalPaise: 25000,
        deliveryFeePaise: 2500,
        totalAmountPaise: 27500,
        commissionPaise: 1250,
        platformRevenuePaise: 1250,
        merchantPayablePaise: 23750,
        status: 'PLACED',
      },
    });
    merchOrderBId = ordB.id;
    merchTokenA = jwt.sign({ userId: mA.id, id: mA.id, email: mA.email, role: 'MERCHANT', storeId: stA.id }, JWT_SECRET);
    merchTokenB = jwt.sign({ userId: mB.id, id: mB.id, email: mB.email, role: 'MERCHANT', storeId: stB.id }, JWT_SECRET);

    // 3. Rider A & Rider B
    const rA = await prisma.user.create({
      data: { email: `ra_${ts}@test.local`, phone: `9711${String(ts).slice(-6)}`, name: 'Rider A', passwordHash: pwHash, role: 'RIDER' },
    });
    const rB = await prisma.user.create({
      data: { email: `rb_${ts}@test.local`, phone: `9722${String(ts).slice(-6)}`, name: 'Rider B', passwordHash: pwHash, role: 'RIDER' },
    });
    await prisma.riderProfile.create({
      data: { userId: rA.id, riderCode: `RA-${ts}`, vehicleType: 'BIKE', vehicleNumber: 'MP09AA1111', drivingLicenceNumber: `DL-A-${ts}`, approvalStatus: 'APPROVED', isVerified: true, isOnline: true, currentLatitude: 22.72, currentLongitude: 75.88 },
    });
    const rpB = await prisma.riderProfile.create({
      data: { userId: rB.id, riderCode: `RB-${ts}`, vehicleType: 'BIKE', vehicleNumber: 'MP09BB2222', drivingLicenceNumber: `DL-B-${ts}`, approvalStatus: 'APPROVED', isVerified: true, isOnline: true, currentLatitude: 22.75, currentLongitude: 75.89 },
    });
    const pOrd = await prisma.parentOrder.create({
      data: {
        orderNumber: `PORD-${ts}`,
        customerId: cB.id,
        status: 'CONFIRMED',
        paymentStatus: 'PENDING',
        paymentMethod: 'COD',
        deliveryTier: 'STANDARD_60',
        deliveryAddress: 'Indore',
        deliveryLatitude: 22.75,
        deliveryLongitude: 75.89,
        deliveryEtaMinutes: 60,
        totalItemSubtotalPaise: 25000,
        totalDeliveryFeePaise: 2500,
        totalDiscountPaise: 0,
        totalTaxPaise: 0,
        totalPaidPaise: 27500,
        refundedAmountPaise: 0,
      },
    });
    const mChild = await prisma.merchantChildOrder.create({
      data: {
        parentOrderId: pOrd.id,
        storeId: stB.id,
        childOrderNumber: `PORD-${ts}-M1`,
        status: 'READY_FOR_PICKUP',
        subtotalPaise: 25000,
        commissionRatePct: 5.0,
        commissionPaise: 1250,
        merchantPayablePaise: 23750,
      },
    });
    const taskB = await prisma.deliveryTask.create({
      data: {
        taskNumber: `TASK-B-${ts}`,
        parentOrderId: pOrd.id,
        merchantOrderId: mChild.id,
        riderId: rpB.id,
        status: 'ASSIGNED',
        priorityTier: 'STANDARD_60',
        pickupLocationName: 'Store B',
        pickupAddress: 'Vijay Nagar',
        pickupLatitude: 22.75,
        pickupLongitude: 75.89,
        deliveryAddress: 'Indore',
        deliveryLatitude: 22.75,
        deliveryLongitude: 75.89,
        estimatedDistanceKm: 1.5,
        estimatedMinutes: 20,
        riderBasePayoutPaise: 2500,
        totalPayoutPaise: 2500,
        pickupOtp: '4321',
        deliveryOtp: '8765',
      },
    });
    riderTaskBId = taskB.id;
    riderTokenA = jwt.sign({ userId: rA.id, id: rA.id, email: rA.email, role: 'RIDER' }, JWT_SECRET);

    // 4. Pharmacist A & Pharmacist B (from seeded pharmacies)
    const seededPharms = await prisma.registeredPharmacist.findMany({ take: 2 });
    const rpPhA = seededPharms[0];
    const rpPhB = seededPharms[1] || seededPharms[0];
    const rxB = await prisma.prescription.create({
      data: {
        prescriptionNumber: `RX-B-${ts}`,
        customerId: cB.id,
        pharmacyId: rpPhB.pharmacyId,
        status: 'UPLOADED',
        patientName: 'Patient B',
        patientAge: 34,
        patientGender: 'Female',
      },
    });
    rxBId = rxB.id;
    pharmTokenA = jwt.sign({ userId: rpPhA.userId, id: rpPhA.userId, email: 'pooja.pharmacist@everythinglocal.in', role: 'PHARMACIST' }, JWT_SECRET);

    // 5. Wholesaler A & Wholesaler B
    const wA = await prisma.user.create({
      data: { email: `wa_${ts}@test.local`, name: 'Wholesaler A', passwordHash: pwHash, role: 'WHOLESALER' },
    });
    const wB = await prisma.user.create({
      data: { email: `wb_${ts}@test.local`, name: 'Wholesaler B', passwordHash: pwHash, role: 'WHOLESALER' },
    });
    await prisma.wholesalerProfile.create({
      data: { userId: wA.id, businessName: 'Wholesaler A Corp', legalBusinessName: 'Wholesaler A Corp Pvt Ltd', businessAddress: 'Indore, MP', slug: `wh-a-${ts}`, contactName: 'A', contactPhone: '9800000001', contactEmail: wA.email, city: 'Indore', state: 'MP', pincode: '452001', verificationStatus: 'APPROVED', isVerified: true },
    });
    const wpB = await prisma.wholesalerProfile.create({
      data: { userId: wB.id, businessName: 'Wholesaler B Corp', legalBusinessName: 'Wholesaler B Corp Pvt Ltd', businessAddress: 'Indore, MP', slug: `wh-b-${ts}`, contactName: 'B', contactPhone: '9800000002', contactEmail: wB.email, city: 'Indore', state: 'MP', pincode: '452001', verificationStatus: 'APPROVED', isVerified: true },
    });
    const wCat = await prisma.wholesaleCategory.upsert({
      where: { slug: 'bulk-grocery-test' },
      update: {},
      create: { name: 'Bulk Grocery Test', slug: 'bulk-grocery-test' },
    });
    const wProdB = await prisma.wholesaleProduct.create({
      data: { wholesalerId: wpB.id, categoryId: wCat.id, title: 'Bulk Rice B', description: 'Bulk rice bag 25kg', mainImageUrl: '/placeholder.png', slug: `bulk-rice-b-${ts}`, sku: `WRB-${ts}`, unitOfMeasurement: 'bag', packageSize: '25kg', moq: 5, basePricePaise: 120000, status: 'ACTIVE', approvalStatus: 'APPROVED' },
    });
    wholesaleProdBId = wProdB.id;
    wholesalerTokenA = jwt.sign({ userId: wA.id, id: wA.id, email: wA.email, role: 'WHOLESALER' }, JWT_SECRET);
  });

  it('CUSTOMER A vs CUSTOMER B: Customer B cannot read Customer A order (while Customer A can)', async () => {
    const ownRes = await request(app)
      .get(`/api/customer/orders/${orderIdA}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(ownRes.status).toBe(200);

    const crossRes = await request(app)
      .get(`/api/customer/orders/${orderIdA}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect([403, 404]).toContain(crossRes.status);
  });

  it('MERCHANT A vs MERCHANT B: Merchant A cannot update Merchant B order (while Merchant B can)', async () => {
    const crossRes = await request(app)
      .post(`/api/merchant/orders/${merchOrderBId}/status`)
      .set('Authorization', `Bearer ${merchTokenA}`)
      .send({ status: 'ACCEPTED' });
    expect([403, 404]).toContain(crossRes.status);

    const ownRes = await request(app)
      .post(`/api/merchant/orders/${merchOrderBId}/status`)
      .set('Authorization', `Bearer ${merchTokenB}`)
      .send({ status: 'ACCEPTED' });
    expect(ownRes.status).toBe(200);
  });

  it('RIDER A vs RIDER B: Rider A cannot update Rider B assigned delivery task', async () => {
    const crossRes = await request(app)
      .patch(`/api/delivery-partner/tasks/${riderTaskBId}/status`)
      .set('Authorization', `Bearer ${riderTokenA}`)
      .send({ status: 'PICKED_UP' });
    expect([403, 404]).toContain(crossRes.status);
  });

  it('PHARMACIST A vs PHARMACIST B: Pharmacist A cannot review Pharmacist B pharmacy prescription', async () => {
    const crossRes = await request(app)
      .post(`/api/pharmacy/pharmacist/prescriptions/${rxBId}/review`)
      .set('Authorization', `Bearer ${pharmTokenA}`)
      .send({ decision: 'APPROVED', notes: 'Cross-pharmacy attempt' });
    expect([403, 404]).toContain(crossRes.status);
  });

  it('WHOLESALER A vs WHOLESALER B: Wholesaler A cannot mutate Wholesaler B product', async () => {
    const crossRes = await request(app)
      .patch(`/api/wholesale/console/products/${wholesaleProdBId}`)
      .set('Authorization', `Bearer ${wholesalerTokenA}`)
      .send({ basePricePaise: 100 });
    expect([403, 404]).toContain(crossRes.status);
  });

  it('DOCTOR A vs DOCTOR B & Admin Role Gating: Private credential docs & admin endpoints reject unauthorized users in-process', async () => {
    const mockEnv = {
      DB: {
        prepare: () => ({
          bind: () => ({ first: async () => ({ id: userIdB, email: 'b@test.local', name: 'B', phone: '', role: 'CUSTOMER' }) }),
        }),
      },
      JWT_SECRET,
    };

    const docRes = await workerApp.request(
      `http://localhost/api/v1/healthcare/documents/${userIdA}/registrationCert-test.pdf`,
      { headers: { Authorization: `Bearer ${tokenB}` } },
      mockEnv
    );
    expect(docRes.status).toBe(403);

    const adminNoAuth = await request(app).get('/api/admin/overview');
    expect([401, 403]).toContain(adminNoAuth.status);

    const adminAsCust = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${tokenB}`);
    expect([401, 403]).toContain(adminAsCust.status);
    expect(userIdA).not.toBe(userIdB);
  });
});
