import { Hono } from 'hono';
import { verify } from 'hono/jwt';
import type { Bindings, Variables } from '../worker';
import { GeospatialEngine } from '../core/geospatial';

export const verticalsRouter = new Hono<{ Bindings: Bindings; Variables: Variables }>();

const INDORE_DEFAULT_LAT = 22.7196;
const INDORE_DEFAULT_LNG = 75.8577;

async function requireUser(c: any) {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  try {
    const token = authHeader.split(' ')[1];
    const secret = c.env.JWT_SECRET || 'everything_local_super_secret_key_2026_indore';
    const payload: any = await verify(token, secret, 'HS256');
    const prisma = c.get('prisma');
    return await prisma.user.findUnique({ where: { id: payload.userId } });
  } catch {
    return null;
  }
}

function isWithinIndoreStoreRadius(store: any, lat?: number, lng?: number): { serviceable: boolean; distanceKm: number } {
  if (!store || (store.city && store.city.toLowerCase() !== 'indore')) {
    return { serviceable: false, distanceKm: 999 };
  }
  const cLat = lat && !isNaN(lat) ? lat : INDORE_DEFAULT_LAT;
  const cLng = lng && !isNaN(lng) ? lng : INDORE_DEFAULT_LNG;
  const distKm = GeospatialEngine.calculateDistanceKm(
    { latitude: store.latitude || INDORE_DEFAULT_LAT, longitude: store.longitude || INDORE_DEFAULT_LNG },
    { latitude: cLat, longitude: cLng }
  );
  // Indore city-wide soft radius up to max(serviceRadiusKm, 12km) when default center is used, or strict radius when customer coords provided
  const maxKm = lat && lng ? Math.max(store.serviceRadiusKm || 3.0, 6.0) : 18.0;
  return { serviceable: distKm <= maxKm, distanceKm: Math.round(distKm * 10) / 10 };
}

// 1. Centralized Category & Subcategory Tree
verticalsRouter.get('/categories', async (c) => {
  const prisma = c.get('prisma');
  try {
    const includeInactive = c.req.query('includeInactive') === 'true';
    const whereClause: any = { parentId: null };
    if (!includeInactive) {
      whereClause.isActive = true;
    }

    const categories = await prisma.productCategory.findMany({
      where: whereClause,
      orderBy: { displayOrder: 'asc' },
      include: {
        children: {
          where: includeInactive ? {} : { isActive: true },
          orderBy: { displayOrder: 'asc' }
        }
      }
    });

    return c.json({ categories, city: 'Indore' });
  } catch (err: any) {
    return c.json({ error: 'Failed to load vertical categories', message: err.message }, 500);
  }
});

// 2. Indore-Filtered Multi-Vertical Discovery Feed
verticalsRouter.get('/discover', async (c) => {
  const prisma = c.get('prisma');
  try {
    const lat = parseFloat(c.req.query('lat') || '');
    const lng = parseFloat(c.req.query('lng') || '');

    const allStores = await prisma.store.findMany({
      where: { isOpen: true, city: 'Indore' },
      include: {
        products: {
          where: { isAvailable: true, environment: { not: 'DEMO' } },
          include: { variants: true },
          take: 12
        }
      }
    });

    const nearbyStores = allStores
      .map((s: any) => {
        const geo = isWithinIndoreStoreRadius(s, isNaN(lat) ? undefined : lat, isNaN(lng) ? undefined : lng);
        return { ...s, distanceKm: geo.distanceKm, serviceable: geo.serviceable };
      })
      .filter((s: any) => s.serviceable);

    const byType = (types: string[]) =>
      nearbyStores
        .filter((s: any) => types.includes((s.merchantType || 'KIRANA').toUpperCase()))
        .flatMap((s: any) => s.products.map((p: any) => ({ ...p, store: { id: s.id, name: s.name, merchantType: s.merchantType, distanceKm: s.distanceKm } })));

    const restaurants = await prisma.restaurantProfile.findMany({
      where: { isOpen: true },
      include: {
        store: true,
        menuItems: { where: { isAvailable: true }, take: 4 }
      }
    });

    const nearbyRestaurants = restaurants
      .map((r: any) => {
        const geo = isWithinIndoreStoreRadius(r.store, isNaN(lat) ? undefined : lat, isNaN(lng) ? undefined : lng);
        return { ...r, distanceKm: geo.distanceKm, serviceable: geo.serviceable };
      })
      .filter((r: any) => r.serviceable);

    return c.json({
      city: 'Indore',
      sections: {
        fashion: byType(['FASHION']).slice(0, 8),
        homeDecor: byType(['HOME_DECOR']).slice(0, 8),
        electronics: byType(['ELECTRONICS', 'ELECTRICAL']).slice(0, 8),
        dairy: byType(['DAIRY']).slice(0, 8),
        sweets: byType(['SWEET_SHOP']).slice(0, 8),
        pooja: byType(['POOJA_STORE', 'FLOWERS_GIFTS']).slice(0, 8),
        restaurants: nearbyRestaurants.slice(0, 6)
      }
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to load vertical discovery feed', message: err.message }, 500);
  }
});

// 3. Product Variants & Attributes
verticalsRouter.get('/products/:id/variants', async (c) => {
  const prisma = c.get('prisma');
  const productId = c.req.param('id');
  try {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { variants: { where: { isAvailable: true } } }
    });
    if (!product) return c.json({ error: 'Product not found' }, 404);
    return c.json({
      productId: product.id,
      attributes: product.attributesJson ? JSON.parse(product.attributesJson) : null,
      variants: product.variants || []
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to load product variants', message: err.message }, 500);
  }
});

// 4. Restaurants & Food Delivery Vertical
verticalsRouter.get('/restaurants', async (c) => {
  const prisma = c.get('prisma');
  try {
    const vegOnly = c.req.query('vegOnly') === 'true';
    const jainOnly = c.req.query('jainOnly') === 'true';
    const q = (c.req.query('q') || '').toLowerCase().trim();
    const lat = parseFloat(c.req.query('lat') || '');
    const lng = parseFloat(c.req.query('lng') || '');

    const whereClause: any = {};
    if (vegOnly) whereClause.isPureVeg = true;
    if (jainOnly) whereClause.supportsJain = true;

    const restaurants = await prisma.restaurantProfile.findMany({
      where: whereClause,
      include: {
        store: true,
        menuItems: { where: { isAvailable: true } }
      }
    });

    const filtered = restaurants
      .map((r: any) => {
        const geo = isWithinIndoreStoreRadius(r.store, isNaN(lat) ? undefined : lat, isNaN(lng) ? undefined : lng);
        return { ...r, distanceKm: geo.distanceKm, serviceable: geo.serviceable };
      })
      .filter((r: any) => r.serviceable)
      .filter((r: any) => {
        if (!q) return true;
        return (
          r.store.name.toLowerCase().includes(q) ||
          r.cuisineTypes.toLowerCase().includes(q) ||
          r.menuItems.some((m: any) => m.name.toLowerCase().includes(q))
        );
      });

    return c.json({ restaurants: filtered, city: 'Indore' });
  } catch (err: any) {
    return c.json({ error: 'Failed to load Indore restaurants', message: err.message }, 500);
  }
});

verticalsRouter.get('/restaurants/:id/menu', async (c) => {
  const prisma = c.get('prisma');
  const id = c.req.param('id');
  try {
    const restaurant = await prisma.restaurantProfile.findUnique({
      where: { id },
      include: {
        store: true,
        menuItems: { where: { isAvailable: true } }
      }
    });
    if (!restaurant) return c.json({ error: 'Restaurant not found' }, 404);
    return c.json({ restaurant });
  } catch (err: any) {
    return c.json({ error: 'Failed to load restaurant menu', message: err.message }, 500);
  }
});

verticalsRouter.post('/food-orders', async (c) => {
  const user = await requireUser(c);
  if (!user) return c.json({ error: 'Authentication required to place food order' }, 401);

  const prisma = c.get('prisma');
  try {
    const body = await c.req.json();
    const { restaurantId, items = [], deliveryAddress = 'Vijay Nagar, Indore', scheduledFor = null, paymentMethod = 'UPI' } = body;

    if (!restaurantId || !Array.isArray(items) || items.length === 0) {
      return c.json({ error: 'Restaurant ID and at least one menu item are required' }, 400);
    }

    const restaurant = await prisma.restaurantProfile.findUnique({
      where: { id: restaurantId },
      include: { store: true, menuItems: true }
    });
    if (!restaurant) return c.json({ error: 'Restaurant not found' }, 404);

    const menuMap = new Map(restaurant.menuItems.map((m: any) => [m.id, m]));
    let subtotalPaise = 0;
    const normalizedItems: any[] = [];

    for (const item of items) {
      const menuItem: any = menuMap.get(item.menuItemId);
      if (!menuItem) continue;
      const qty = Math.max(1, Number(item.quantity || 1));
      const unitPrice = Number(item.unitPricePaise || menuItem.pricePaise);
      subtotalPaise += unitPrice * qty;
      normalizedItems.push({
        menuItemId: menuItem.id,
        name: menuItem.name,
        quantity: qty,
        unitPricePaise: unitPrice,
        variant: item.variant || null,
        addons: item.addons || [],
        isVeg: menuItem.isVeg,
        isJain: menuItem.isJain
      });
    }

    if (normalizedItems.length === 0) {
      return c.json({ error: 'No valid menu items found for this restaurant' }, 400);
    }

    const rule = await prisma.orderTypeDeliveryRule.findUnique({ where: { orderType: 'FOOD' } }).catch(() => null);
    const freeAbove = rule?.freeDeliveryAbovePaise ?? 39900;
    const deliveryFeePaise = subtotalPaise >= freeAbove ? 0 : (rule?.baseFeePaise ?? 3000);
    const totalPaidPaise = subtotalPaise + deliveryFeePaise;
    const orderNumber = `EB-FOOD-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    const foodOrder = await prisma.foodOrder.create({
      data: {
        orderNumber,
        customerId: user.id,
        restaurantId: restaurant.id,
        status: 'PLACED',
        itemsJson: JSON.stringify(normalizedItems),
        subtotalPaise,
        deliveryFeePaise,
        totalPaidPaise,
        deliveryAddress,
        scheduledFor,
        paymentMethod,
        paymentStatus: paymentMethod === 'COD' ? 'PENDING' : 'PAID'
      }
    });

    return c.json({ success: true, order: foodOrder }, 201);
  } catch (err: any) {
    return c.json({ error: 'Failed to place food order', message: err.message }, 500);
  }
});

verticalsRouter.get('/food-orders', async (c) => {
  const user = await requireUser(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);

  const prisma = c.get('prisma');
  try {
    const orders = await prisma.foodOrder.findMany({
      where: { customerId: user.id },
      include: { restaurant: { include: { store: true } } },
      orderBy: { createdAt: 'desc' }
    });
    return c.json({ orders });
  } catch (err: any) {
    return c.json({ error: 'Failed to load food orders', message: err.message }, 500);
  }
});

// 5. Local Dairy Subscriptions
verticalsRouter.get('/dairy/subscriptions', async (c) => {
  const user = await requireUser(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);

  const prisma = c.get('prisma');
  try {
    const subscriptions = await prisma.dairySubscription.findMany({
      where: { customerId: user.id },
      include: { store: true },
      orderBy: { createdAt: 'desc' }
    });
    return c.json({ subscriptions });
  } catch (err: any) {
    return c.json({ error: 'Failed to load dairy subscriptions', message: err.message }, 500);
  }
});

verticalsRouter.post('/dairy/subscriptions', async (c) => {
  const user = await requireUser(c);
  if (!user) return c.json({ error: 'Authentication required to start dairy subscription' }, 401);

  const prisma = c.get('prisma');
  try {
    const body = await c.req.json();
    const {
      storeId = 'mv-store-dairy',
      productId,
      productName,
      unitLabel = '1 Litre',
      quantityPerDelivery = 1,
      pricePerUnitPaise,
      frequency = 'DAILY',
      slot = 'MORNING',
      deliveryAddress = 'Vijay Nagar, Indore'
    } = body;

    if (!productId || !productName || !pricePerUnitPaise) {
      return c.json({ error: 'Product details are required for dairy subscription' }, 400);
    }

    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

    const subscription = await prisma.dairySubscription.create({
      data: {
        customerId: user.id,
        storeId,
        productId,
        productName,
        unitLabel,
        quantityPerDelivery: Math.max(1, Number(quantityPerDelivery)),
        pricePerUnitPaise: Number(pricePerUnitPaise),
        frequency,
        slot,
        status: 'ACTIVE',
        deliveryAddress,
        nextDeliveryDate: tomorrow
      }
    });

    return c.json({ success: true, subscription }, 201);
  } catch (err: any) {
    return c.json({ error: 'Failed to create dairy subscription', message: err.message }, 500);
  }
});

verticalsRouter.patch('/dairy/subscriptions/:id', async (c) => {
  const user = await requireUser(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);

  const prisma = c.get('prisma');
  const id = c.req.param('id');
  try {
    const existing = await prisma.dairySubscription.findUnique({ where: { id } });
    if (!existing || existing.customerId !== user.id) {
      return c.json({ error: 'Subscription not found' }, 404);
    }

    const body = await c.req.json();
    const updated = await prisma.dairySubscription.update({
      where: { id },
      data: {
        status: body.status || existing.status,
        frequency: body.frequency || existing.frequency,
        slot: body.slot || existing.slot,
        quantityPerDelivery: body.quantityPerDelivery ? Math.max(1, Number(body.quantityPerDelivery)) : existing.quantityPerDelivery
      }
    });

    return c.json({ success: true, subscription: updated });
  } catch (err: any) {
    return c.json({ error: 'Failed to update dairy subscription', message: err.message }, 500);
  }
});

// 6. Admin Vertical Governance (Delivery Rules by Order Type & Vertical Commissions)
verticalsRouter.get('/admin/delivery-rules', async (c) => {
  const prisma = c.get('prisma');
  try {
    const rules = await prisma.orderTypeDeliveryRule.findMany({ orderBy: { orderType: 'asc' } });
    return c.json({ rules });
  } catch (err: any) {
    return c.json({ error: 'Failed to load order type delivery rules', message: err.message }, 500);
  }
});

verticalsRouter.patch('/admin/delivery-rules/:orderType', async (c) => {
  const user = await requireUser(c);
  if (!user || user.role !== 'ADMIN') return c.json({ error: 'Admin access required' }, 403);

  const prisma = c.get('prisma');
  const orderType = c.req.param('orderType').toUpperCase();
  try {
    const body = await c.req.json();
    const updated = await prisma.orderTypeDeliveryRule.update({
      where: { orderType },
      data: {
        baseFeePaise: typeof body.baseFeePaise === 'number' ? body.baseFeePaise : undefined,
        freeDeliveryAbovePaise: typeof body.freeDeliveryAbovePaise === 'number' ? body.freeDeliveryAbovePaise : undefined,
        maxRadiusKm: typeof body.maxRadiusKm === 'number' ? body.maxRadiusKm : undefined,
        estimatedMinutes: typeof body.estimatedMinutes === 'number' ? body.estimatedMinutes : undefined,
        isActive: typeof body.isActive === 'boolean' ? body.isActive : undefined
      }
    });
    return c.json({ success: true, rule: updated });
  } catch (err: any) {
    return c.json({ error: 'Failed to update delivery rule', message: err.message }, 500);
  }
});

verticalsRouter.get('/admin/commissions', async (c) => {
  const prisma = c.get('prisma');
  try {
    const rules = await prisma.categoryCommissionRule.findMany({ orderBy: { categoryName: 'asc' } });
    return c.json({ rules });
  } catch (err: any) {
    return c.json({ error: 'Failed to load commission rules', message: err.message }, 500);
  }
});

verticalsRouter.patch('/admin/commissions/:categorySlug', async (c) => {
  const user = await requireUser(c);
  if (!user || user.role !== 'ADMIN') return c.json({ error: 'Admin access required' }, 403);

  const prisma = c.get('prisma');
  const categorySlug = c.req.param('categorySlug');
  try {
    const body = await c.req.json();
    const updated = await prisma.categoryCommissionRule.update({
      where: { categorySlug },
      data: {
        defaultCommissionPct: typeof body.defaultCommissionPct === 'number' ? body.defaultCommissionPct : undefined,
        listingFeePct: typeof body.listingFeePct === 'number' ? body.listingFeePct : undefined,
        minOrderValuePaise: typeof body.minOrderValuePaise === 'number' ? body.minOrderValuePaise : undefined
      }
    });
    return c.json({ success: true, rule: updated });
  } catch (err: any) {
    return c.json({ error: 'Failed to update commission rule', message: err.message }, 500);
  }
});

verticalsRouter.patch('/admin/categories/:id/toggle', async (c) => {
  const user = await requireUser(c);
  if (!user || user.role !== 'ADMIN') return c.json({ error: 'Admin access required' }, 403);

  const prisma = c.get('prisma');
  const id = c.req.param('id');
  try {
    const cat = await prisma.productCategory.findUnique({ where: { id } });
    if (!cat) return c.json({ error: 'Category not found' }, 404);
    const updated = await prisma.productCategory.update({
      where: { id },
      data: { isActive: !cat.isActive }
    });
    return c.json({ success: true, category: updated });
  } catch (err: any) {
    return c.json({ error: 'Failed to toggle category', message: err.message }, 500);
  }
});

// 5. Food Categories & Dishes (48 Cuisines & Dishes)
verticalsRouter.get('/food-categories', async (c) => {
  try {
    const q = (c.req.query('q') || '').toLowerCase().trim();
    const vegOnly = c.req.query('vegOnly') === 'true';
    const includeInactive = c.req.query('includeInactive') === 'true';

    let sql = `SELECT * FROM FoodCategory WHERE 1=1`;
    if (!includeInactive) sql += ` AND isActive = 1`;
    if (vegOnly) sql += ` AND isVeg = 1`;
    sql += ` ORDER BY displayOrder ASC, name ASC`;

    const res = await c.env.DB.prepare(sql).all();
    let categories = (res.results || []) as any[];
    if (q) {
      categories = categories.filter(
        (cat) =>
          String(cat.name || '').toLowerCase().includes(q) ||
          String(cat.keywords || '').toLowerCase().includes(q) ||
          String(cat.slug || '').toLowerCase().includes(q)
      );
    }

    return c.json({ categories, total: categories.length, city: 'Indore' });
  } catch (err: any) {
    return c.json({ error: 'Failed to load food categories', message: err.message }, 500);
  }
});

verticalsRouter.get('/food-categories/:slug/items', async (c) => {
  const slug = c.req.param('slug').toLowerCase();
  const vegOnly = c.req.query('vegOnly') === 'true';
  const jainOnly = c.req.query('jainOnly') === 'true';
  const q = (c.req.query('q') || '').toLowerCase().trim();
  const lat = parseFloat(c.req.query('lat') || '');
  const lng = parseFloat(c.req.query('lng') || '');

  try {
    const category: any = await c.env.DB.prepare(`SELECT * FROM FoodCategory WHERE slug = ? OR id = ?`).bind(slug, slug).first();
    if (!category) return c.json({ error: 'Food category not found' }, 404);

    const [assocRes, menuRes] = await Promise.all([
      c.env.DB.prepare(`SELECT menuItemId FROM FoodCategoryDish WHERE categoryId = ?`).bind(category.id).all(),
      c.env.DB.prepare(`
        SELECT m.*, r.cuisineTypes, r.rating, r.avgPrepMinutes as prepTimeMinutes, r.isPureVeg, r.supportsJain,
               s.id as storeId, s.name as storeName, s.city, s.latitude, s.longitude, s.serviceRadiusKm, s.isOpen
        FROM RestaurantMenuItem m
        JOIN RestaurantProfile r ON m.restaurantId = r.id
        JOIN Store s ON r.storeId = s.id
        WHERE m.isAvailable = 1 AND s.isOpen = 1 AND LOWER(s.city) = 'indore'
      `).all(),
    ]);

    const assocSet = new Set((assocRes.results || []).map((a: any) => a.menuItemId));
    const keywords = [
      String(category.name || '').toLowerCase(),
      ...String(category.keywords || '')
        .toLowerCase()
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean),
    ];

    const items = ((menuRes.results || []) as any[])
      .map((row) => {
        const geo = isWithinIndoreStoreRadius(row, isNaN(lat) ? undefined : lat, isNaN(lng) ? undefined : lng);
        return { ...row, distanceKm: geo.distanceKm, serviceable: geo.serviceable };
      })
      .filter((row) => row.serviceable)
      .filter((row) => {
        if (vegOnly && !row.isVeg) return false;
        if (jainOnly && !row.isJain) return false;
        if (q) {
          const hitQ =
            String(row.name || '').toLowerCase().includes(q) ||
            String(row.storeName || '').toLowerCase().includes(q) ||
            String(row.cuisineTypes || '').toLowerCase().includes(q);
          if (!hitQ) return false;
        }
        if (assocSet.has(row.id)) return true;
        const hay = `${row.name || ''} ${row.categoryName || ''} ${row.description || ''} ${row.cuisineTypes || ''}`.toLowerCase();
        return keywords.some((kw) => kw.length >= 2 && hay.includes(kw));
      });

    return c.json({ category, items, city: 'Indore' });
  } catch (err: any) {
    return c.json({ error: 'Failed to load dishes for category', message: err.message }, 500);
  }
});
