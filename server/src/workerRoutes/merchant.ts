import { Hono } from 'hono';
import { authMiddleware, Bindings, Variables } from '../worker';

export const merchantRouter = new Hono<{ Bindings: Bindings; Variables: Variables }>();

// All routes require merchant/admin auth
merchantRouter.use('*', authMiddleware, async (c, next) => {
  const user = c.get('user');
  if (!user || !['MERCHANT', 'ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
    return c.json({ error: 'Forbidden: Merchant access required' }, 403);
  }
  return next();
});

/**
 * Helper to fetch store for authenticated user
 */
async function getMerchantStore(prisma: any, user: { id: string; storeId?: string }) {
  let store = null;
  if (user.storeId) {
    store = await prisma.store.findUnique({
      where: { id: user.storeId },
      include: {
        products: { orderBy: { createdAt: 'desc' } },
        orders: { orderBy: { createdAt: 'desc' }, take: 50 }
      }
    });
  }
  if (!store) {
    store = await prisma.store.findFirst({
      where: { ownerId: user.id },
      include: {
        products: { orderBy: { createdAt: 'desc' } },
        orders: { orderBy: { createdAt: 'desc' }, take: 50 }
      }
    });
  }
  return store;
}

/**
 * GET /api/merchant/store
 * Returns full Store profile for authenticated merchant
 */
merchantRouter.get('/store', async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;

  try {
    const store = await getMerchantStore(prisma, user);
    if (!store) {
      return c.json({ error: 'No store found associated with this merchant account' }, 404);
    }

    return c.json({
      id: store.id,
      name: store.name,
      slug: store.slug,
      description: store.description || '',
      category: store.category || 'grocery',
      addressLine: store.addressLine || '',
      city: store.city || 'Indore',
      pincode: store.pincode || '',
      latitude: store.latitude || 22.7196,
      longitude: store.longitude || 75.8577,
      distanceKm: 0.0,
      isServiceable: true,
      isPickupAvailable: true,
      serviceRadiusKm: store.serviceRadiusKm || 3.0,
      rating: 4.8,
      reviewCount: 0,
      isOpen: store.isOpen ?? true,
      isVerified: store.isVerified ?? true,
      sampleProducts: []
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch store details', message: err.message }, 500);
  }
});

/**
 * GET /api/merchant/products
 * Returns all products belonging to the merchant's store
 */
merchantRouter.get('/products', async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;

  try {
    const store = await getMerchantStore(prisma, user);
    if (!store) {
      return c.json([]);
    }

    const products = await prisma.product.findMany({
      where: { storeId: store.id },
      orderBy: { createdAt: 'desc' }
    });

    return c.json(
      products.map((p: any) => ({
        id: p.id,
        storeId: p.storeId,
        name: p.name,
        description: p.description || '',
        category: p.category || 'grocery',
        mrpPaise: p.mrpPaise || p.pricePaise,
        pricePaise: p.pricePaise,
        stock: p.stock || 0,
        isAvailable: p.isAvailable && (p.stock > 0),
        imageUrl: p.imageUrl || null,
        sku: p.sku || null,
        barcode: p.barcode || null,
        brand: p.brand || null,
        packageSize: p.packageSize || null
      }))
    );
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch products', message: err.message }, 500);
  }
});

/**
 * POST /api/merchant/products
 * Create a new product in the store catalogue
 */
merchantRouter.post('/products', async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;

  try {
    const store = await getMerchantStore(prisma, user);
    if (!store) {
      return c.json({ error: 'No store found for product creation' }, 404);
    }

    const body = await c.req.json();
    const { name, category, mrpPaise, pricePaise, stock, imageUrl, barcode, brand, packageSize, description, sku } = body;

    if (!name || !pricePaise) {
      return c.json({ error: 'Product name and selling price are required' }, 400);
    }

    const created = await prisma.product.create({
      data: {
        storeId: store.id,
        name: name.trim(),
        description: description?.trim() || `${name} by ${brand || store.name}`,
        category: category?.trim() || 'grocery',
        mrpPaise: parseInt(mrpPaise) || parseInt(pricePaise),
        pricePaise: parseInt(pricePaise),
        stock: parseInt(stock) || 0,
        isAvailable: (parseInt(stock) || 0) > 0,
        imageUrl: imageUrl || null,
        barcode: barcode?.trim() || null,
        sku: sku?.trim() || null,
        brand: brand?.trim() || null,
        packageSize: packageSize?.trim() || null,
        environment: 'LIVE'
      }
    });

    return c.json({
      id: created.id,
      storeId: created.storeId,
      name: created.name,
      description: created.description,
      category: created.category,
      mrpPaise: created.mrpPaise,
      pricePaise: created.pricePaise,
      stock: created.stock,
      isAvailable: created.isAvailable,
      imageUrl: created.imageUrl,
      sku: created.sku,
      barcode: created.barcode,
      brand: created.brand,
      packageSize: created.packageSize
    }, 201);
  } catch (err: any) {
    return c.json({ error: 'Failed to create product', message: err.message }, 500);
  }
});

/**
 * PUT /api/merchant/products/:id
 * Update product pricing, stock, availability or metadata
 */
merchantRouter.put('/products/:id', async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  const id = c.req.param('id');

  try {
    const store = await getMerchantStore(prisma, user);
    if (!store) {
      return c.json({ error: 'Store not found' }, 404);
    }

    const existing = await prisma.product.findFirst({
      where: { id, storeId: store.id }
    });
    if (!existing) {
      return c.json({ error: 'Product not found or not owned by your store' }, 404);
    }

    const body = await c.req.json();
    const updateData: any = {};

    if (body.stock !== undefined) {
      const s = parseInt(body.stock);
      updateData.stock = s;
      updateData.isAvailable = s > 0;
    }
    if (body.pricePaise !== undefined) updateData.pricePaise = parseInt(body.pricePaise);
    if (body.mrpPaise !== undefined) updateData.mrpPaise = parseInt(body.mrpPaise);
    if (body.price !== undefined) updateData.pricePaise = Math.round(parseFloat(body.price) * 100);
    if (body.mrp !== undefined) updateData.mrpPaise = Math.round(parseFloat(body.mrp) * 100);
    if (body.name !== undefined) updateData.name = body.name.trim();
    if (body.isAvailable !== undefined) updateData.isAvailable = Boolean(body.isAvailable);
    if (body.imageUrl !== undefined) updateData.imageUrl = body.imageUrl;
    if (body.brand !== undefined) updateData.brand = body.brand;
    if (body.packageSize !== undefined) updateData.packageSize = body.packageSize;
    if (body.description !== undefined) updateData.description = body.description;

    const updated = await prisma.product.update({
      where: { id },
      data: updateData
    });

    return c.json({
      id: updated.id,
      storeId: updated.storeId,
      name: updated.name,
      description: updated.description,
      category: updated.category,
      mrpPaise: updated.mrpPaise,
      pricePaise: updated.pricePaise,
      stock: updated.stock,
      isAvailable: updated.isAvailable,
      imageUrl: updated.imageUrl,
      sku: updated.sku,
      barcode: updated.barcode,
      brand: updated.brand,
      packageSize: updated.packageSize
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to update product', message: err.message }, 500);
  }
});

/**
 * DELETE /api/merchant/products/:id
 * Remove product from store catalogue
 */
merchantRouter.delete('/products/:id', async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  const id = c.req.param('id');

  try {
    const store = await getMerchantStore(prisma, user);
    if (!store) return c.json({ error: 'Store not found' }, 404);

    const existing = await prisma.product.findFirst({
      where: { id, storeId: store.id }
    });
    if (!existing) return c.json({ error: 'Product not found' }, 404);

    await prisma.product.delete({ where: { id } });
    return c.json({ success: true, message: 'Product removed from catalogue' });
  } catch (err: any) {
    return c.json({ error: 'Failed to delete product', message: err.message }, 500);
  }
});

/**
 * GET /api/merchant/orders
 * Returns all customer orders assigned to this store
 */
merchantRouter.get('/orders', async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;

  try {
    const store = await getMerchantStore(prisma, user);
    if (!store) return c.json({ orders: [] });

    const orders = await prisma.order.findMany({
      where: { storeId: store.id },
      include: {
        items: {
          include: {
            product: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return c.json({
      orders: orders.map((o: any) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        customerId: o.customerId,
        storeId: o.storeId,
        status: o.status,
        fulfillmentMode: o.fulfillmentMode || 'PICKUP',
        itemSubtotalPaise: o.itemSubtotalPaise || 0,
        deliveryFeePaise: o.deliveryFeePaise || 0,
        taxPaise: o.taxPaise || 0,
        discountPaise: o.discountPaise || 0,
        totalAmountPaise: o.totalAmountPaise || 0,
        createdAt: o.createdAt.toISOString(),
        items: (o.items || []).map((it: any) => ({
          id: it.id,
          productId: it.productId,
          quantity: it.quantity,
          unitPricePaise: it.unitPricePaise,
          product: it.product ? {
            id: it.product.id,
            name: it.product.name,
            imageUrl: it.product.imageUrl,
            pricePaise: it.product.pricePaise,
            mrpPaise: it.product.mrpPaise,
            category: it.product.category,
            brand: it.product.brand
          } : null
        }))
      }))
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch orders', message: err.message }, 500);
  }
});

/**
 * POST /api/merchant/orders/:id/status
 * Transition order through lifecycle: ACCEPTED -> PREPARING -> READY_FOR_PICKUP
 */
merchantRouter.post('/orders/:id/status', async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  const id = c.req.param('id');

  try {
    const store = await getMerchantStore(prisma, user);
    if (!store) return c.json({ error: 'Store not found' }, 404);

    const order = await prisma.order.findFirst({
      where: { id, storeId: store.id }
    });
    if (!order) return c.json({ error: 'Order not found' }, 404);

    const body = await c.req.json();
    const newStatus = body.status?.toUpperCase();

    // Valid merchant transitions
    const allowedTransitions: Record<string, string[]> = {
      PLACED: ['ACCEPTED', 'REJECTED'],
      ACCEPTED: ['PREPARING', 'CANCELLED'],
      PREPARING: ['READY_FOR_PICKUP', 'CANCELLED'],
      READY_FOR_PICKUP: ['COLLECTED', 'OUT_FOR_DELIVERY']
    };

    if (newStatus === 'DELIVERED') {
      return c.json({
        error: 'Forbidden: Order delivery is managed and marked exclusively by the delivery partner fleet.'
      }, 403);
    }

    const updated = await prisma.order.update({
      where: { id },
      data: { status: newStatus },
      include: {
        items: { include: { product: true } }
      }
    });

    return c.json({
      success: true,
      order: {
        id: updated.id,
        orderNumber: updated.orderNumber,
        customerId: updated.customerId,
        storeId: updated.storeId,
        status: updated.status,
        fulfillmentMode: updated.fulfillmentMode,
        itemSubtotalPaise: updated.itemSubtotalPaise,
        totalAmountPaise: updated.totalAmountPaise,
        createdAt: updated.createdAt.toISOString(),
        items: (updated.items || []).map((it: any) => ({
          id: it.id,
          productId: it.productId,
          quantity: it.quantity,
          unitPricePaise: it.unitPricePaise,
          product: it.product ? {
            id: it.product.id,
            name: it.product.name,
            imageUrl: it.product.imageUrl
          } : null
        }))
      }
    });
  } catch (err: any) {
    return c.json({ error: 'Status update failed', message: err.message }, 500);
  }
});

/**
 * GET /api/merchant/catalogue/lookup
 * Barcode / GTIN catalogue lookup
 */
merchantRouter.get('/catalogue/lookup', async (c) => {
  const prisma = c.get('prisma');
  const barcode = c.req.query('barcode')?.trim();

  if (!barcode) {
    return c.json({ matchFound: false, error: 'Barcode is required' }, 400);
  }

  try {
    // 1. Check CatalogueProduct master database
    const catProd = await prisma.catalogueProduct.findFirst({
      where: {
        OR: [
          { sku: barcode },
          { id: barcode }
        ]
      }
    });

    if (catProd) {
      return c.json({
        matchFound: true,
        source: 'MASTER_CATALOGUE',
        product: {
          id: catProd.id,
          name: catProd.name,
          category: catProd.categoryName,
          mrpPaise: catProd.mrpPaise,
          pricePaise: catProd.targetPricePaise || catProd.mrpPaise,
          imageUrl: catProd.imageUrl,
          barcode: catProd.sku,
          brand: catProd.brand,
          packageSize: catProd.packageSize
        }
      });
    }

    // 2. Check existing store products database
    const prod = await prisma.product.findFirst({
      where: {
        OR: [
          { barcode: barcode },
          { sku: barcode }
        ]
      }
    });

    if (prod) {
      return c.json({
        matchFound: true,
        source: 'STORE_INVENTORY',
        product: {
          id: prod.id,
          name: prod.name,
          category: prod.category,
          mrpPaise: prod.mrpPaise,
          pricePaise: prod.pricePaise,
          imageUrl: prod.imageUrl,
          barcode: prod.barcode,
          brand: prod.brand,
          packageSize: prod.packageSize
        }
      });
    }

    return c.json({
      matchFound: false,
      product: null
    });
  } catch (err: any) {
    return c.json({ matchFound: false, error: err.message });
  }
});

/**
 * GET /api/merchant/analytics
 * Comprehensive operational and sales analytics
 */
merchantRouter.get('/analytics', async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;

  try {
    const store = await getMerchantStore(prisma, user);
    if (!store) return c.json({ error: 'Store not found' }, 404);

    const allOrders = await prisma.order.findMany({
      where: { storeId: store.id },
      include: { items: { include: { product: true } } },
      orderBy: { createdAt: 'desc' }
    });

    const now = Date.now();
    const oneDayAgo = new Date(now - 24 * 60 * 60 * 1000);
    const oneWeekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const oneMonthAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

    const completed = allOrders.filter((o: any) => o.status === 'DELIVERED' || o.status === 'COLLECTED');
    const cancelled = allOrders.filter((o: any) => o.status === 'CANCELLED' || o.status === 'REJECTED');

    const dailySalesPaise = completed
      .filter((o: any) => new Date(o.createdAt) >= oneDayAgo)
      .reduce((sum: number, o: any) => sum + (o.totalAmountPaise || 0), 0);

    const weeklySalesPaise = completed
      .filter((o: any) => new Date(o.createdAt) >= oneWeekAgo)
      .reduce((sum: number, o: any) => sum + (o.totalAmountPaise || 0), 0);

    const monthlySalesPaise = completed
      .filter((o: any) => new Date(o.createdAt) >= oneMonthAgo)
      .reduce((sum: number, o: any) => sum + (o.totalAmountPaise || 0), 0);

    const totalRevenuePaise = completed.reduce((sum: number, o: any) => sum + (o.totalAmountPaise || 0), 0);
    const orderCount = allOrders.length;
    const avgOrderValuePaise = completed.length > 0 ? Math.round(totalRevenuePaise / completed.length) : 0;
    const cancellationRatePct = orderCount > 0 ? Math.round((cancelled.length / orderCount) * 100) : 0;

    // Aggregate top selling products
    const productSalesMap = new Map<string, { name: string; count: number; revenuePaise: number }>();
    for (const o of completed) {
      for (const item of o.items || []) {
        if (!item.productId) continue;
        const curr = productSalesMap.get(item.productId) || {
          name: item.product?.name || 'Product',
          count: 0,
          revenuePaise: 0
        };
        curr.count += item.quantity || 1;
        curr.revenuePaise += (item.unitPricePaise || 0) * (item.quantity || 1);
        productSalesMap.set(item.productId, curr);
      }
    }

    const topSelling = Array.from(productSalesMap.values())
      .sort((a, b) => b.revenuePaise - a.revenuePaise)
      .slice(0, 5);

    return c.json({
      metrics: {
        dailySalesPaise,
        weeklySalesPaise,
        monthlySalesPaise,
        totalRevenuePaise,
        orderCount,
        completedCount: completed.length,
        cancelledCount: cancelled.length,
        avgOrderValuePaise,
        cancellationRatePct
      },
      topSelling
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to compute analytics', message: err.message }, 500);
  }
});

/**
 * PUT /api/merchant/store
 * Update store settings (name, description, isOpen, serviceRadiusKm)
 */
merchantRouter.put('/store', async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;

  try {
    const store = await getMerchantStore(prisma, user);
    if (!store) return c.json({ error: 'Store not found' }, 404);

    const body = await c.req.json();
    const updateData: any = {};

    if (body.name !== undefined) updateData.name = body.name.trim();
    if (body.description !== undefined) updateData.description = body.description.trim();
    if (body.isOpen !== undefined) updateData.isOpen = Boolean(body.isOpen);
    if (body.serviceRadiusKm !== undefined) updateData.serviceRadiusKm = parseFloat(body.serviceRadiusKm);
    if (body.addressLine !== undefined) updateData.addressLine = body.addressLine.trim();
    if (body.pincode !== undefined) updateData.pincode = body.pincode.trim();

    const updated = await prisma.store.update({
      where: { id: store.id },
      data: updateData
    });

    return c.json({
      id: updated.id,
      name: updated.name,
      slug: updated.slug,
      description: updated.description,
      category: updated.category,
      addressLine: updated.addressLine,
      city: updated.city,
      pincode: updated.pincode,
      serviceRadiusKm: updated.serviceRadiusKm,
      isOpen: updated.isOpen,
      isVerified: updated.isVerified
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to update store settings', message: err.message }, 500);
  }
});
