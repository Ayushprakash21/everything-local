import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

export const DEMO_PREFIX = 'demo21-';

function loadDistinctDemoImages(): string[] {
  const publicDir = path.resolve(process.cwd(), 'client/public');
  const results: string[] = [];
  const walk = (dir: string, urlPrefix: string) => {
    if (!fs.existsSync(dir)) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const ent of entries) {
      if (ent.isDirectory()) {
        if (ent.name === 'categories') continue;
        walk(path.join(dir, ent.name), `${urlPrefix}/${ent.name}`);
      } else if (/\.(webp|jpg|jpeg|png)$/i.test(ent.name)) {
        results.push(`${urlPrefix}/${ent.name}`);
      }
    }
  };
  walk(path.join(publicDir, 'products'), '/products');
  walk(path.join(publicDir, 'product-images'), '/product-images');
  return results.length > 0 ? results : ['/brand/product-placeholder.svg'];
}

export const DEMO_CATEGORIES = [
  { id: 'demo21-cat-01', name: 'Groceries & Staples', slug: 'demo-groceries-staples' },
  { id: 'demo21-cat-02', name: 'Dairy & Bakery', slug: 'demo-dairy-bakery' },
  { id: 'demo21-cat-03', name: 'Fresh Produce', slug: 'demo-fresh-produce' },
  { id: 'demo21-cat-04', name: 'Beverages', slug: 'demo-beverages' },
  { id: 'demo21-cat-05', name: 'Snacks & Biscuits', slug: 'demo-snacks-biscuits' },
  { id: 'demo21-cat-06', name: 'Personal Care', slug: 'demo-personal-care' },
  { id: 'demo21-cat-07', name: 'Home Cleaning', slug: 'demo-home-cleaning' },
  { id: 'demo21-cat-08', name: 'Electronics & Accessories', slug: 'demo-electronics-accessories' },
  { id: 'demo21-cat-09', name: 'Pooja & Festive', slug: 'demo-pooja-festive' },
  { id: 'demo21-cat-10', name: 'Sweets & Namkeen', slug: 'demo-sweets-namkeen' },
  { id: 'demo21-cat-11', name: 'Baby & Care', slug: 'demo-baby-care' },
  { id: 'demo21-cat-12', name: 'Stationery & Office', slug: 'demo-stationery-office' },
];

const INDORE_ZONES = [
  { area: 'Palasia, Indore', pincode: '452001', lat: 22.7196, lng: 75.8577 },
  { area: 'Vijay Nagar, Indore', pincode: '452010', lat: 22.7533, lng: 75.8937 },
  { area: 'Saket Nagar, Indore', pincode: '452018', lat: 22.7248, lng: 75.8915 },
  { area: 'Rajwada, Indore', pincode: '452002', lat: 22.7186, lng: 75.8551 },
  { area: 'Bhawarkuan, Indore', pincode: '452001', lat: 22.6924, lng: 75.8676 },
];

const SAMPLE_ITEMS = [
  'Premium Basmati Rice', 'Cold Pressed Mustard Oil', 'Organic Toor Dal', 'Whole Wheat Chakki Atta',
  'Fresh Cow Ghee', 'Masala Chai Blend', 'Roasted Almonds Pack', 'Artisan Multigrain Bread',
  'Creamy Paneer Block', 'Farm Fresh Eggs 6s', 'Filter Coffee Powder', 'Mango Pulp Tin',
  'Bikaneri Bhujia Pack', 'Coconut Water 1L', 'Herbal Neem Facewash', 'Liquid Laundry Detergent',
  'USB-C Fast Cable', 'Brass Diya Set', 'Kaju Katli Box', 'Soft Baby Wipes',
  'Ballpoint Pen Pack', 'Pure Turmeric Powder', 'Rock Salt Jar', 'Honey Glass Bottle', 'Oats Breakfast Pack',
];

function pad(n: number, len = 2): string {
  return String(n).padStart(len, '0');
}

export function buildDemoDataset(passwordHash: string) {
  const merchants = Array.from({ length: 20 }, (_, i) => {
    const idx = pad(i + 1);
    const zone = INDORE_ZONES[i % INDORE_ZONES.length];
    return {
      user: {
        id: `demo21-merch-${idx}`,
        email: `demo-merch-${idx}@demo.everybazaar.local`,
        phone: `99900100${idx}`,
        name: `Demo Merchant ${idx} (Fictional)`,
        passwordHash,
        role: 'MERCHANT',
      },
      store: {
        id: `demo21-store-${idx}`,
        name: `Demo Mart ${idx} - ${zone.area.split(',')[0]} (DEMO)`,
        slug: `demo21-store-${idx}`,
        ownerId: `demo21-merch-${idx}`,
        category: DEMO_CATEGORIES[i % DEMO_CATEGORIES.length].name,
        addressLine: `Plot ${10 + i}, ${zone.area}`,
        city: 'Indore',
        pincode: zone.pincode,
        latitude: zone.lat + (i % 3) * 0.0005,
        longitude: zone.lng + (i % 3) * 0.0005,
        serviceRadiusKm: 3.0,
        isVerified: true,
        isOpen: true,
        commissionRatePct: 5.0,
      },
    };
  });

  const customers = Array.from({ length: 5 }, (_, i) => {
    const idx = pad(i + 1);
    return {
      id: `demo21-cust-${idx}`,
      email: `demo-cust-${idx}@demo.everybazaar.local`,
      phone: `99900200${idx}`,
      name: `Demo Customer ${idx} (Fictional)`,
      passwordHash,
      role: 'CUSTOMER',
    };
  });

  const riders = Array.from({ length: 5 }, (_, i) => {
    const idx = pad(i + 1);
    const zone = INDORE_ZONES[i % INDORE_ZONES.length];
    return {
      user: {
        id: `demo21-rider-${idx}`,
        email: `demo-rider-${idx}@demo.everybazaar.local`,
        phone: `99900300${idx}`,
        name: `Demo Rider ${idx} (Fictional)`,
        passwordHash,
        role: 'RIDER',
      },
      profile: {
        id: `demo21-rp-${idx}`,
        userId: `demo21-rider-${idx}`,
        riderCode: `DEMO21-RID-${idx}`,
        vehicleType: 'BIKE',
        vehicleNumber: `MP09DM${1000 + i}`,
        drivingLicenceNumber: `DL-DEMO21-${idx}`,
        isVerified: true,
        isActive: true,
        isOnline: true,
        approvalStatus: 'APPROVED',
        currentLatitude: zone.lat,
        currentLongitude: zone.lng,
        serviceArea: zone.area,
      },
    };
  });

  const admin = {
    id: 'demo21-admin-01',
    email: 'demo-admin@demo.everybazaar.local',
    phone: '9990040001',
    name: 'Demo Admin (Fictional)',
    passwordHash,
    role: 'ADMIN',
  };

  // 500 products: 25 per store across 20 stores
  const demoImages = loadDistinctDemoImages();
  const products: any[] = [];
  for (let s = 0; s < 20; s++) {
    const storeId = merchants[s].store.id;
    for (let j = 0; j < 25; j++) {
      const globalIdx = s * 25 + j + 1;
      const pid = pad(globalIdx, 3);
      const cat = DEMO_CATEGORIES[(s + j) % DEMO_CATEGORIES.length];
      const basePrice = 4900 + ((globalIdx * 17) % 350) * 100; // ₹49 - ₹399
      const mrp = basePrice + 1500;
      products.push({
        id: `demo21-prod-${pid}`,
        storeId,
        categoryId: cat.id,
        name: `[DEMO] ${SAMPLE_ITEMS[j % SAMPLE_ITEMS.length]} #${pid}`,
        description: `Synthetic demo product #${pid} for ${merchants[s].store.name}. Illustrative INR pricing only.`,
        category: cat.name,
        sku: `DEMO21-SKU-${pid}`,
        barcode: `890999900${pid}`,
        brand: 'EveryBazaar Demo Brand',
        packageSize: j % 2 === 0 ? '500 g' : '1 Unit',
        pricePaise: basePrice,
        mrpPaise: mrp,
        stock: 20 + (globalIdx % 60),
        isAvailable: true,
        imageUrl: demoImages[(globalIdx - 1) % demoImages.length],
        environment: 'DEMO',
      });
    }
  }

  // 100 simulated orders across varied lifecycle states
  const orders: any[] = [];
  for (let i = 0; i < 100; i++) {
    const idx = pad(i + 1, 3);
    const cust = customers[i % customers.length];
    const merch = merchants[i % merchants.length];
    const prod = products[(i % merchants.length) * 25 + (i % 5)];
    const rider = riders[i % riders.length];
    const qty = 2;
    const subtotal = prod.pricePaise * qty;
    const deliveryFee = 2500;
    const commission = Math.round(subtotal * 0.05);

    let pStatus = 'CONFIRMED';
    let payStatus = 'PENDING';
    let cStatus = 'PENDING_ACCEPTANCE';
    let taskStatus: string | null = null;

    if (i < 25) {
      pStatus = 'DELIVERED'; payStatus = 'PAID'; cStatus = 'DELIVERED'; taskStatus = 'DELIVERED';
    } else if (i < 45) {
      pStatus = 'CONFIRMED'; cStatus = 'READY_FOR_PICKUP'; taskStatus = i < 30 ? 'PICKED_UP' : 'OFFERED';
    } else if (i < 65) {
      pStatus = 'CONFIRMED'; cStatus = i % 2 === 0 ? 'ACCEPTED' : 'PREPARING';
    } else if (i < 80) {
      pStatus = 'CONFIRMED'; cStatus = 'PENDING_ACCEPTANCE';
    } else if (i < 90) {
      pStatus = 'CANCELLED'; payStatus = 'CANCELLED'; cStatus = 'CANCELLED';
    } else {
      pStatus = 'PENDING_PAYMENT'; cStatus = 'PENDING_ACCEPTANCE';
    }

    orders.push({
      parentId: `demo21-po-${idx}`,
      orderNumber: `DEMO21-ORD-${idx}`,
      customerId: cust.id,
      pStatus,
      payStatus,
      deliveryAddress: merch.store.addressLine,
      lat: merch.store.latitude,
      lng: merch.store.longitude,
      subtotal,
      deliveryFee,
      totalPaid: subtotal + deliveryFee,
      childId: `demo21-co-${idx}`,
      childNumber: `DEMO21-ORD-${idx}-M1`,
      storeId: merch.store.id,
      cStatus,
      commission,
      merchantPayable: subtotal - commission,
      itemId: `demo21-coi-${idx}`,
      productId: prod.id,
      productName: prod.name,
      qty,
      unitPrice: prod.pricePaise,
      taskStatus,
      taskId: `demo21-task-${idx}`,
      taskNumber: `DEMO21-TSK-${idx}`,
      riderId: taskStatus ? rider.profile.id : null,
      pickupLocationName: merch.store.name,
      ledgerId: taskStatus === 'DELIVERED' ? `demo21-rel-${idx}` : null,
    });
  }

  return { categories: DEMO_CATEGORIES, merchants, customers, riders, admin, products, orders };
}

export async function seedDemoMarketplace(prisma: PrismaClient, rawPassword = process.env.DEMO_ACCOUNT_PASSWORD || 'DemoPass@2026!') {
  const pwHash = await bcrypt.hash(rawPassword, 8);
  const data = buildDemoDataset(pwHash);

  for (const cat of data.categories) {
    await prisma.productCategory.upsert({
      where: { id: cat.id },
      update: { name: cat.name, slug: cat.slug, imageUrl: '/brand/product-placeholder.svg', displayOrder: 999, isActive: true },
      create: { id: cat.id, name: cat.name, slug: cat.slug, imageUrl: '/brand/product-placeholder.svg', displayOrder: 999, isActive: true },
    });
  }

  await prisma.user.upsert({
    where: { id: data.admin.id },
    update: { name: data.admin.name, role: data.admin.role, passwordHash: pwHash },
    create: data.admin,
  });

  for (const m of data.merchants) {
    await prisma.user.upsert({
      where: { id: m.user.id },
      update: { name: m.user.name, role: m.user.role, passwordHash: pwHash },
      create: m.user,
    });
    await prisma.store.upsert({
      where: { id: m.store.id },
      update: { name: m.store.name, isVerified: true, isOpen: true },
      create: m.store,
    });
  }

  for (const c of data.customers) {
    await prisma.user.upsert({
      where: { id: c.id },
      update: { name: c.name, role: 'CUSTOMER', passwordHash: pwHash },
      create: c,
    });
  }

  for (const r of data.riders) {
    await prisma.user.upsert({
      where: { id: r.user.id },
      update: { name: r.user.name, role: 'RIDER', passwordHash: pwHash },
      create: r.user,
    });
    await prisma.riderProfile.upsert({
      where: { id: r.profile.id },
      update: { isOnline: true, isActive: true, isVerified: true, approvalStatus: 'APPROVED' },
      create: r.profile,
    });
  }

  for (let i = 0; i < data.products.length; i += 50) {
    const chunk = data.products.slice(i, i + 50);
    await prisma.$transaction(
      chunk.map((p) =>
        prisma.product.upsert({
          where: { id: p.id },
          update: {
            name: p.name,
            pricePaise: p.pricePaise,
            mrpPaise: p.mrpPaise,
            stock: p.stock,
            imageUrl: p.imageUrl,
            isAvailable: true,
            environment: 'DEMO',
          },
          create: p,
        })
      )
    );
  }

  for (let i = 0; i < data.orders.length; i += 25) {
    const chunk = data.orders.slice(i, i + 25);
    const ops: any[] = [];
    for (const o of chunk) {
      ops.push(
        prisma.parentOrder.upsert({
          where: { id: o.parentId },
          update: { status: o.pStatus, paymentStatus: o.payStatus },
          create: {
            id: o.parentId,
            orderNumber: o.orderNumber,
            customerId: o.customerId,
            status: o.pStatus,
            paymentStatus: o.payStatus,
            paymentMethod: 'COD',
            deliveryAddress: o.deliveryAddress,
            deliveryLatitude: o.lat,
            deliveryLongitude: o.lng,
            totalItemSubtotalPaise: o.subtotal,
            totalDeliveryFeePaise: o.deliveryFee,
            totalPaidPaise: o.totalPaid,
          },
        }),
        prisma.merchantChildOrder.upsert({
          where: { id: o.childId },
          update: { status: o.cStatus },
          create: {
            id: o.childId,
            parentOrderId: o.parentId,
            storeId: o.storeId,
            childOrderNumber: o.childNumber,
            status: o.cStatus,
            subtotalPaise: o.subtotal,
            commissionRatePct: 5.0,
            commissionPaise: o.commission,
            merchantPayablePaise: o.merchantPayable,
          },
        }),
        prisma.merchantChildOrderItem.upsert({
          where: { id: o.itemId },
          update: {},
          create: {
            id: o.itemId,
            merchantOrderId: o.childId,
            productId: o.productId,
            productName: o.productName,
            quantity: o.qty,
            unitPricePaise: o.unitPrice,
            totalPricePaise: o.subtotal,
          },
        })
      );
      if (o.taskStatus) {
        ops.push(
          prisma.deliveryTask.upsert({
            where: { id: o.taskId },
            update: { status: o.taskStatus },
            create: {
              id: o.taskId,
              taskNumber: o.taskNumber,
              parentOrderId: o.parentId,
              merchantOrderId: o.childId,
              riderId: o.riderId,
              status: o.taskStatus,
              pickupLocationName: o.pickupLocationName,
              pickupAddress: o.deliveryAddress,
              pickupLatitude: o.lat,
              pickupLongitude: o.lng,
              deliveryAddress: o.deliveryAddress,
              deliveryLatitude: o.lat,
              deliveryLongitude: o.lng,
              riderBasePayoutPaise: o.deliveryFee,
              totalPayoutPaise: o.deliveryFee,
              pickupOtp: '1234',
              deliveryOtp: '5678',
              deliveryOtpExpiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000),
            },
          })
        );
      }
      if (o.ledgerId) {
        ops.push(
          prisma.riderEarningLedger.upsert({
            where: { id: o.ledgerId },
            update: {},
            create: {
              id: o.ledgerId,
              riderId: o.riderId,
              deliveryTaskId: o.taskId,
              type: 'BASE_PAYOUT',
              amountPaise: o.deliveryFee,
              description: `Demo payout for ${o.taskNumber}`,
              settlementStatus: 'UNSETTLED',
            },
          })
        );
      }
    }
    await prisma.$transaction(ops);
  }

  return {
    categories: data.categories.length,
    merchants: data.merchants.length,
    stores: data.merchants.length,
    products: data.products.length,
    customers: data.customers.length,
    riders: data.riders.length,
    orders: data.orders.length,
  };
}

export async function resetDemoMarketplace(
  prisma: PrismaClient,
  opts: { environment?: string; enableDemoAccounts?: boolean }
) {
  if (opts.environment === 'production' || !opts.enableDemoAccounts) {
    throw new Error('FORBIDDEN_DEMO_RESET: Demo reset is strictly blocked outside demo/staging environments.');
  }

  // Delete ONLY demo21-* transactional records; NEVER touch LIVE records
  const deletedLedger = await prisma.riderEarningLedger.deleteMany({
    where: { id: { startsWith: DEMO_PREFIX } },
  });
  const deletedTasks = await prisma.deliveryTask.deleteMany({
    where: { id: { startsWith: DEMO_PREFIX } },
  });
  const deletedOrders = await prisma.parentOrder.deleteMany({
    where: { id: { startsWith: DEMO_PREFIX } },
  });
  const deletedCartItems = await prisma.cartItem.deleteMany({
    where: { productId: { startsWith: DEMO_PREFIX } },
  });

  // Reset stock on demo21-prod-* only
  const resetProducts = await prisma.product.updateMany({
    where: { id: { startsWith: DEMO_PREFIX }, environment: 'DEMO' },
    data: { stock: 50, isAvailable: true },
  });

  return {
    deletedLedger: deletedLedger.count,
    deletedTasks: deletedTasks.count,
    deletedOrders: deletedOrders.count,
    deletedCartItems: deletedCartItems.count,
    resetProducts: resetProducts.count,
  };
}

function sqlEsc(v: unknown): string {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'boolean') return v ? '1' : '0';
  return `'${String(v).replace(/'/g, "''")}'`;
}

async function generateSqlFile() {
  const pwHash = await bcrypt.hash(process.env.DEMO_ACCOUNT_PASSWORD || 'DemoPass@2026!', 8);
  const d = buildDemoDataset(pwHash);
  const lines: string[] = [
    '-- ============================================================================',
    '-- PHASE 21: IDEMPOTENT SYNTHETIC DEMO MARKETPLACE SEED (STAGING/DEMO ONLY)',
    '-- Uses INSERT ... ON CONFLICT(id) DO UPDATE — NEVER INSERT OR REPLACE, NEVER LIVE',
    '-- ============================================================================',
    '',
  ];

  for (const c of d.categories) {
    lines.push(
      `INSERT INTO "ProductCategory" (id, name, slug, imageUrl, displayOrder, isActive, createdAt, updatedAt) VALUES (${sqlEsc(c.id)}, ${sqlEsc(c.name)}, ${sqlEsc(c.slug)}, '/brand/product-placeholder.svg', 999, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET name=excluded.name, displayOrder=excluded.displayOrder, isActive=1;`
    );
  }

  const allUsers = [
    d.admin,
    ...d.merchants.map((m) => m.user),
    ...d.customers,
    ...d.riders.map((r) => r.user),
  ];
  for (const u of allUsers) {
    lines.push(
      `INSERT INTO "User" (id, email, phone, name, passwordHash, role, createdAt, updatedAt) VALUES (${sqlEsc(u.id)}, ${sqlEsc(u.email)}, ${sqlEsc(u.phone)}, ${sqlEsc(u.name)}, ${sqlEsc(u.passwordHash)}, ${sqlEsc(u.role)}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET name=excluded.name, role=excluded.role, passwordHash=excluded.passwordHash;`
    );
  }

  for (const m of d.merchants) {
    const s = m.store;
    lines.push(
      `INSERT INTO "Store" (id, name, slug, ownerId, category, addressLine, city, pincode, latitude, longitude, serviceRadiusKm, isVerified, isOpen, commissionRatePct, createdAt, updatedAt) VALUES (${sqlEsc(s.id)}, ${sqlEsc(s.name)}, ${sqlEsc(s.slug)}, ${sqlEsc(s.ownerId)}, ${sqlEsc(s.category)}, ${sqlEsc(s.addressLine)}, ${sqlEsc(s.city)}, ${sqlEsc(s.pincode)}, ${s.latitude}, ${s.longitude}, ${s.serviceRadiusKm}, 1, 1, ${s.commissionRatePct}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET isVerified=1, isOpen=1;`
    );
  }

  for (const r of d.riders) {
    const p = r.profile;
    lines.push(
      `INSERT INTO "RiderProfile" (id, userId, riderCode, vehicleType, vehicleNumber, drivingLicenceNumber, isVerified, isActive, isOnline, approvalStatus, currentLatitude, currentLongitude, serviceArea, createdAt, updatedAt) VALUES (${sqlEsc(p.id)}, ${sqlEsc(p.userId)}, ${sqlEsc(p.riderCode)}, ${sqlEsc(p.vehicleType)}, ${sqlEsc(p.vehicleNumber)}, ${sqlEsc(p.drivingLicenceNumber)}, 1, 1, 1, 'APPROVED', ${p.currentLatitude}, ${p.currentLongitude}, ${sqlEsc(p.serviceArea)}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET isOnline=1, isActive=1, approvalStatus='APPROVED';`
    );
  }

  for (const p of d.products) {
    lines.push(
      `INSERT INTO "Product" (id, storeId, categoryId, name, description, category, sku, barcode, brand, packageSize, pricePaise, mrpPaise, stock, isAvailable, imageUrl, environment, createdAt, updatedAt) VALUES (${sqlEsc(p.id)}, ${sqlEsc(p.storeId)}, ${sqlEsc(p.categoryId)}, ${sqlEsc(p.name)}, ${sqlEsc(p.description)}, ${sqlEsc(p.category)}, ${sqlEsc(p.sku)}, ${sqlEsc(p.barcode)}, ${sqlEsc(p.brand)}, ${sqlEsc(p.packageSize)}, ${p.pricePaise}, ${p.mrpPaise}, ${p.stock}, 1, ${sqlEsc(p.imageUrl)}, 'DEMO', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET stock=excluded.stock, imageUrl=excluded.imageUrl, isAvailable=1, environment='DEMO';`
    );
  }

  for (const o of d.orders) {
    lines.push(
      `INSERT INTO "ParentOrder" (id, orderNumber, customerId, status, paymentStatus, paymentMethod, deliveryAddress, deliveryLatitude, deliveryLongitude, totalItemSubtotalPaise, totalDeliveryFeePaise, totalPaidPaise, createdAt, updatedAt) VALUES (${sqlEsc(o.parentId)}, ${sqlEsc(o.orderNumber)}, ${sqlEsc(o.customerId)}, ${sqlEsc(o.pStatus)}, ${sqlEsc(o.payStatus)}, 'COD', ${sqlEsc(o.deliveryAddress)}, ${o.lat}, ${o.lng}, ${o.subtotal}, ${o.deliveryFee}, ${o.totalPaid}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET status=excluded.status;`
    );
    lines.push(
      `INSERT INTO "MerchantChildOrder" (id, parentOrderId, storeId, childOrderNumber, status, subtotalPaise, commissionRatePct, commissionPaise, merchantPayablePaise, createdAt, updatedAt) VALUES (${sqlEsc(o.childId)}, ${sqlEsc(o.parentId)}, ${sqlEsc(o.storeId)}, ${sqlEsc(o.childNumber)}, ${sqlEsc(o.cStatus)}, ${o.subtotal}, 5.0, ${o.commission}, ${o.merchantPayable}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET status=excluded.status;`
    );
    lines.push(
      `INSERT INTO "MerchantChildOrderItem" (id, merchantOrderId, productId, productName, quantity, unitPricePaise, totalPricePaise) VALUES (${sqlEsc(o.itemId)}, ${sqlEsc(o.childId)}, ${sqlEsc(o.productId)}, ${sqlEsc(o.productName)}, ${o.qty}, ${o.unitPrice}, ${o.subtotal}) ON CONFLICT(id) DO NOTHING;`
    );
    if (o.taskStatus) {
      lines.push(
        `INSERT INTO "DeliveryTask" (id, taskNumber, parentOrderId, merchantOrderId, riderId, status, pickupLocationName, pickupAddress, pickupLatitude, pickupLongitude, deliveryAddress, deliveryLatitude, deliveryLongitude, riderBasePayoutPaise, totalPayoutPaise, pickupOtp, deliveryOtp, createdAt, updatedAt) VALUES (${sqlEsc(o.taskId)}, ${sqlEsc(o.taskNumber)}, ${sqlEsc(o.parentId)}, ${sqlEsc(o.childId)}, ${sqlEsc(o.riderId)}, ${sqlEsc(o.taskStatus)}, ${sqlEsc(o.pickupLocationName)}, ${sqlEsc(o.deliveryAddress)}, ${o.lat}, ${o.lng}, ${sqlEsc(o.deliveryAddress)}, ${o.lat}, ${o.lng}, ${o.deliveryFee}, ${o.deliveryFee}, '1234', '5678', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET status=excluded.status;`
      );
    }
    if (o.ledgerId) {
      lines.push(
        `INSERT INTO "RiderEarningLedger" (id, riderId, deliveryTaskId, type, amountPaise, description, settlementStatus, createdAt) VALUES (${sqlEsc(o.ledgerId)}, ${sqlEsc(o.riderId)}, ${sqlEsc(o.taskId)}, 'BASE_PAYOUT', ${o.deliveryFee}, ${sqlEsc('Demo payout for ' + o.taskNumber)}, 'UNSETTLED', CURRENT_TIMESTAMP) ON CONFLICT(id) DO NOTHING;`
      );
    }
  }

  const outPath = path.resolve(process.cwd(), 'd1-migrations/seed_phase21_demo_marketplace.sql');
  fs.writeFileSync(outPath, lines.join('\n'));
  console.log(`Generated ${outPath} (${lines.length} statements)`);
}

if (process.argv.includes('--generate-sql')) {
  generateSqlFile().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
