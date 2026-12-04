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

  // Synthetic Demo Wholesaler (Phase 24)
  await prisma.user.upsert({
    where: { id: 'demo21-wholesaler-01' },
    update: { name: 'Demo Wholesaler 01 (Fictional)', role: 'WHOLESALER', passwordHash: pwHash },
    create: {
      id: 'demo21-wholesaler-01',
      email: 'demo-wholesaler-01@demo.everybazaar.local',
      phone: '9990050001',
      name: 'Demo Wholesaler 01 (Fictional)',
      passwordHash: pwHash,
      role: 'WHOLESALER',
    },
  });

  await prisma.wholesalerProfile.upsert({
    where: { id: 'demo21-wp-01' },
    update: { verificationStatus: 'APPROVED', isVerified: true },
    create: {
      id: 'demo21-wp-01',
      userId: 'demo21-wholesaler-01',
      businessName: 'Demo Agro & Kirana Distributors (DEMO)',
      legalBusinessName: 'Demo Agro Distributors Pvt Ltd',
      slug: 'demo21-agro-kirana-distributors',
      businessType: 'DISTRIBUTOR',
      hasGst: true,
      gstin: '23DEMOA0000A1Z5',
      businessAddress: 'Plot 42, Dewas Naka Industrial Area, Indore',
      city: 'Indore',
      state: 'Madhya Pradesh',
      pincode: '452010',
      contactName: 'Demo Wholesaler 01',
      contactPhone: '9990050001',
      contactEmail: 'demo-wholesaler-01@demo.everybazaar.local',
      verificationStatus: 'APPROVED',
      isVerified: true,
    },
  });

  await prisma.wholesaleWarehouse.upsert({
    where: { id: 'demo21-wwh-01' },
    update: { isDefault: true, isActive: true },
    create: {
      id: 'demo21-wwh-01',
      wholesalerId: 'demo21-wp-01',
      name: 'Dewas Naka Main Godown',
      addressLine: 'Plot 42, Dewas Naka, Indore',
      city: 'Indore',
      state: 'Madhya Pradesh',
      pincode: '452010',
      contactPhone: '9990050001',
      isDefault: true,
      isActive: true,
    },
  });

  const wCats = [
    { id: 'demo21-wcat-01', name: 'Bulk Staples & Grains', slug: 'demo-bulk-staples-grains' },
    { id: 'demo21-wcat-02', name: 'FMCG & Beverages Bulk', slug: 'demo-fmcg-beverages-bulk' },
  ];
  for (const wc of wCats) {
    await prisma.wholesaleCategory.upsert({
      where: { id: wc.id },
      update: { name: wc.name, isActive: true },
      create: { id: wc.id, name: wc.name, slug: wc.slug, sortOrder: 99, isActive: true },
    });
  }

  const wProds = [
    { id: 'demo21-wprod-01', catId: 'demo21-wcat-01', title: '[DEMO] Sharbati Wheat Atta 50kg Sack', sku: 'DEMO21-WSKU-01', unit: 'bags', moq: 5, price: 185000, stock: 120 },
    { id: 'demo21-wprod-02', catId: 'demo21-wcat-01', title: '[DEMO] Royal Basmati Rice 25kg Bag', sku: 'DEMO21-WSKU-02', unit: 'bags', moq: 10, price: 245000, stock: 85 },
    { id: 'demo21-wprod-03', catId: 'demo21-wcat-02', title: '[DEMO] Mustard Oil 15L Tin', sku: 'DEMO21-WSKU-03', unit: 'tins', moq: 5, price: 210000, stock: 18 },
    { id: 'demo21-wprod-04', catId: 'demo21-wcat-02', title: '[DEMO] Masala Tea 1kg x 20 Master Carton', sku: 'DEMO21-WSKU-04', unit: 'cartons', moq: 3, price: 640000, stock: 45 },
  ];
  for (let idx = 0; idx < wProds.length; idx++) {
    const wp = wProds[idx];
    const img = data.products[idx]?.imageUrl || '/brand/product-placeholder.svg';
    await prisma.wholesaleProduct.upsert({
      where: { id: wp.id },
      update: { basePricePaise: wp.price, status: 'ACTIVE', approvalStatus: 'APPROVED' },
      create: {
        id: wp.id,
        wholesalerId: 'demo21-wp-01',
        categoryId: wp.catId,
        warehouseId: 'demo21-wwh-01',
        title: wp.title,
        slug: `demo21-wprod-${idx + 1}`,
        brand: 'EveryBazaar Demo Wholesale',
        description: 'Synthetic demo wholesale B2B bulk SKU for staging verification.',
        mainImageUrl: img,
        sku: wp.sku,
        unitOfMeasurement: wp.unit,
        moq: wp.moq,
        basePricePaise: wp.price,
        listingType: 'TIERED',
        status: 'ACTIVE',
        approvalStatus: 'APPROVED',
      },
    });
    await prisma.wholesaleInventory.upsert({
      where: { productId_warehouseId: { productId: wp.id, warehouseId: 'demo21-wwh-01' } },
      update: { availableQty: wp.stock },
      create: {
        id: `demo21-winv-0${idx + 1}`,
        productId: wp.id,
        warehouseId: 'demo21-wwh-01',
        availableQty: wp.stock,
        lowStockThreshold: 20,
      },
    });
    await prisma.wholesalePriceTier.upsert({
      where: { id: `demo21-wtier-0${idx + 1}` },
      update: { pricePaise: Math.round(wp.price * 0.92) },
      create: {
        id: `demo21-wtier-0${idx + 1}`,
        productId: wp.id,
        minQty: wp.moq * 3,
        pricePaise: Math.round(wp.price * 0.92),
      },
    });
  }

  await prisma.wholesaleOrder.upsert({
    where: { id: 'demo21-word-01' },
    update: { status: 'CONFIRMED' },
    create: {
      id: 'demo21-word-01',
      orderNumber: 'DEMO21-WO-001',
      buyerId: 'demo21-merch-01',
      wholesalerId: 'demo21-wp-01',
      status: 'CONFIRMED',
      paymentStatus: 'PAID',
      paymentMethod: 'BANK_TRANSFER',
      subtotalPaise: 925000,
      taxPaise: 46250,
      totalPaise: 971250,
      shippingAddressJson: JSON.stringify({ address: 'Plot 10, Palasia, Indore', city: 'Indore', pincode: '452001' }),
      invoiceNumber: 'INV-DEMO21-001',
    },
  });
  await prisma.wholesaleOrderItem.upsert({
    where: { id: 'demo21-woi-01' },
    update: {},
    create: {
      id: 'demo21-woi-01',
      orderId: 'demo21-word-01',
      productId: 'demo21-wprod-01',
      productTitle: '[DEMO] Sharbati Wheat Atta 50kg Sack',
      sku: 'DEMO21-WSKU-01',
      unitOfMeasurement: 'bags',
      quantity: 5,
      agreedUnitPricePaise: 185000,
      lineTotalPaise: 925000,
    },
  });

  await prisma.wholesaleQuotationRequest.upsert({
    where: { id: 'demo21-wrfq-01' },
    update: { status: 'OPEN' },
    create: {
      id: 'demo21-wrfq-01',
      rfqNumber: 'DEMO21-RFQ-001',
      buyerId: 'demo21-merch-01',
      wholesalerId: 'demo21-wp-01',
      productId: 'demo21-wprod-02',
      requestedQty: 25,
      deliveryCity: 'Indore',
      deliveryState: 'Madhya Pradesh',
      deliveryPincode: '452001',
      deliveryAddress: 'Plot 10, Palasia, Indore',
      requirements: 'Need weekly bulk delivery before 10 AM.',
      status: 'OPEN',
    },
  });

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

  // Synthetic Demo Wholesaler SQL (Phase 24)
  lines.push(
    `INSERT INTO "User" (id, email, phone, name, passwordHash, role, createdAt, updatedAt) VALUES ('demo21-wholesaler-01', 'demo-wholesaler-01@demo.everybazaar.local', '9990050001', 'Demo Wholesaler 01 (Fictional)', ${sqlEsc(pwHash)}, 'WHOLESALER', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET role='WHOLESALER', passwordHash=excluded.passwordHash;`
  );
  lines.push(
    `INSERT INTO "WholesalerProfile" (id, userId, businessName, legalBusinessName, slug, businessType, hasGst, gstin, businessAddress, city, state, pincode, contactName, contactPhone, contactEmail, verificationStatus, isVerified, createdAt, updatedAt) VALUES ('demo21-wp-01', 'demo21-wholesaler-01', 'Demo Agro & Kirana Distributors (DEMO)', 'Demo Agro Distributors Pvt Ltd', 'demo21-agro-kirana-distributors', 'DISTRIBUTOR', 1, '23DEMOA0000A1Z5', 'Plot 42, Dewas Naka Industrial Area, Indore', 'Indore', 'Madhya Pradesh', '452010', 'Demo Wholesaler 01', '9990050001', 'demo-wholesaler-01@demo.everybazaar.local', 'APPROVED', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET verificationStatus='APPROVED', isVerified=1;`
  );
  lines.push(
    `INSERT INTO "WholesaleWarehouse" (id, wholesalerId, name, addressLine, city, state, pincode, contactPhone, isDefault, isActive, createdAt, updatedAt) VALUES ('demo21-wwh-01', 'demo21-wp-01', 'Dewas Naka Main Godown', 'Plot 42, Dewas Naka, Indore', 'Indore', 'Madhya Pradesh', '452010', '9990050001', 1, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET isDefault=1, isActive=1;`
  );
  lines.push(
    `INSERT INTO "WholesaleCategory" (id, name, slug, sortOrder, isActive, createdAt, updatedAt) VALUES ('demo21-wcat-01', 'Bulk Staples & Grains', 'demo-bulk-staples-grains', 99, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET isActive=1;`
  );
  lines.push(
    `INSERT INTO "WholesaleCategory" (id, name, slug, sortOrder, isActive, createdAt, updatedAt) VALUES ('demo21-wcat-02', 'FMCG & Beverages Bulk', 'demo-fmcg-beverages-bulk', 99, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET isActive=1;`
  );
  const wSqlProds = [
    { id: 'demo21-wprod-01', catId: 'demo21-wcat-01', title: '[DEMO] Sharbati Wheat Atta 50kg Sack', sku: 'DEMO21-WSKU-01', unit: 'bags', moq: 5, price: 185000, stock: 120 },
    { id: 'demo21-wprod-02', catId: 'demo21-wcat-01', title: '[DEMO] Royal Basmati Rice 25kg Bag', sku: 'DEMO21-WSKU-02', unit: 'bags', moq: 10, price: 245000, stock: 85 },
    { id: 'demo21-wprod-03', catId: 'demo21-wcat-02', title: '[DEMO] Mustard Oil 15L Tin', sku: 'DEMO21-WSKU-03', unit: 'tins', moq: 5, price: 210000, stock: 18 },
    { id: 'demo21-wprod-04', catId: 'demo21-wcat-02', title: '[DEMO] Masala Tea 1kg x 20 Master Carton', sku: 'DEMO21-WSKU-04', unit: 'cartons', moq: 3, price: 640000, stock: 45 },
  ];
  wSqlProds.forEach((wp, idx) => {
    const img = d.products[idx]?.imageUrl || '/brand/product-placeholder.svg';
    lines.push(
      `INSERT INTO "WholesaleProduct" (id, wholesalerId, categoryId, warehouseId, title, slug, brand, description, mainImageUrl, sku, unitOfMeasurement, moq, basePricePaise, listingType, status, approvalStatus, createdAt, updatedAt) VALUES (${sqlEsc(wp.id)}, 'demo21-wp-01', ${sqlEsc(wp.catId)}, 'demo21-wwh-01', ${sqlEsc(wp.title)}, 'demo21-wprod-${idx + 1}', 'EveryBazaar Demo Wholesale', 'Synthetic demo wholesale B2B bulk SKU for staging verification.', ${sqlEsc(img)}, ${sqlEsc(wp.sku)}, ${sqlEsc(wp.unit)}, ${wp.moq}, ${wp.price}, 'TIERED', 'ACTIVE', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET status='ACTIVE', approvalStatus='APPROVED';`
    );
    lines.push(
      `INSERT INTO "WholesaleInventory" (id, productId, warehouseId, availableQty, reservedQty, lowStockThreshold, updatedAt) VALUES ('demo21-winv-0${idx + 1}', ${sqlEsc(wp.id)}, 'demo21-wwh-01', ${wp.stock}, 0, 20, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET availableQty=${wp.stock};`
    );
    lines.push(
      `INSERT INTO "WholesalePriceTier" (id, productId, minQty, pricePaise, createdAt) VALUES ('demo21-wtier-0${idx + 1}', ${sqlEsc(wp.id)}, ${wp.moq * 3}, ${Math.round(wp.price * 0.92)}, CURRENT_TIMESTAMP) ON CONFLICT(id) DO NOTHING;`
    );
  });
  lines.push(
    `INSERT INTO "WholesaleOrder" (id, orderNumber, buyerId, wholesalerId, status, paymentStatus, paymentMethod, subtotalPaise, taxPaise, totalPaise, shippingAddressJson, invoiceNumber, createdAt, updatedAt) VALUES ('demo21-word-01', 'DEMO21-WO-001', 'demo21-merch-01', 'demo21-wp-01', 'CONFIRMED', 'PAID', 'BANK_TRANSFER', 925000, 46250, 971250, '{"address":"Plot 10, Palasia, Indore","city":"Indore","pincode":"452001"}', 'INV-DEMO21-001', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET status='CONFIRMED';`
  );
  lines.push(
    `INSERT INTO "WholesaleOrderItem" (id, orderId, productId, productTitle, sku, unitOfMeasurement, quantity, agreedUnitPricePaise, lineTotalPaise) VALUES ('demo21-woi-01', 'demo21-word-01', 'demo21-wprod-01', '[DEMO] Sharbati Wheat Atta 50kg Sack', 'DEMO21-WSKU-01', 'bags', 5, 185000, 925000) ON CONFLICT(id) DO NOTHING;`
  );
  lines.push(
    `INSERT INTO "WholesaleQuotationRequest" (id, rfqNumber, buyerId, wholesalerId, productId, requestedQty, deliveryCity, deliveryState, deliveryPincode, deliveryAddress, requirements, status, createdAt, updatedAt) VALUES ('demo21-wrfq-01', 'DEMO21-RFQ-001', 'demo21-merch-01', 'demo21-wp-01', 'demo21-wprod-02', 25, 'Indore', 'Madhya Pradesh', '452001', 'Plot 10, Palasia, Indore', 'Need weekly bulk delivery before 10 AM.', 'OPEN', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET status='OPEN';`
  );
  lines.push(
    `INSERT INTO "CustomerAddress" (id, userId, label, addressLine, landmark, city, pincode, latitude, longitude, isDefault, createdAt) VALUES ('demo21-addr-01', 'demo21-cust-01', 'Home', 'Flat 101, Demo Residency, Vijay Nagar, Indore', 'Near Demo Square', 'Indore', '452010', 22.7533, 75.8937, 1, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET addressLine=excluded.addressLine, landmark=excluded.landmark, city=excluded.city, pincode=excluded.pincode, latitude=excluded.latitude, longitude=excluded.longitude, isDefault=1;`
  );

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
