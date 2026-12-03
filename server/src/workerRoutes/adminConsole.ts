import { Hono } from 'hono';
import jwt from 'jsonwebtoken';
import type { Bindings, Variables } from '../worker';
import { getSecret } from '../worker';

export const adminConsoleRouter = new Hono<{ Bindings: Bindings; Variables: Variables }>();

export type AdminRole = 'SUPER_ADMIN' | 'OPERATIONS_ADMIN' | 'CATALOGUE_ADMIN' | 'FINANCE_ADMIN';

const ROLE_ALLOWLIST: Record<string, AdminRole[]> = {
  ADMIN: ['SUPER_ADMIN', 'OPERATIONS_ADMIN', 'CATALOGUE_ADMIN', 'FINANCE_ADMIN'],
  SUPER_ADMIN: ['SUPER_ADMIN', 'OPERATIONS_ADMIN', 'CATALOGUE_ADMIN', 'FINANCE_ADMIN'],
  OPERATIONS_ADMIN: ['OPERATIONS_ADMIN'],
  CATALOGUE_ADMIN: ['CATALOGUE_ADMIN'],
  FINANCE_ADMIN: ['FINANCE_ADMIN'],
};

async function requireRole(c: any, required: AdminRole) {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  try {
    const token = authHeader.split(' ')[1];
    const payload: any = jwt.verify(token, getSecret(c.env));
    const userId = payload.userId || payload.id;
    const user = await c.env.DB.prepare(`SELECT id, email, phone, name, role FROM User WHERE id = ?`).bind(userId).first();
    if (!user) return null;
    const effective = ROLE_ALLOWLIST[String(user.role || '').toUpperCase()] || [];
    if (!effective.includes(required)) return null;
    return user;
  } catch {
    return null;
  }
}

async function logAdminAction(db: any, actor: any, action: string, targetType: string, targetId: string, details: string) {
  await db.prepare(`
    INSERT INTO AdminAuditLog (id, actorId, actorEmail, actorRole, action, targetType, targetId, details)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(`aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, actor.id, actor.email || '', actor.role, action, targetType, targetId, details).run().catch(() => {});
}

// GET /api/admin/console/overview — Real D1 KPIs + Operational Lists
adminConsoleRouter.get('/overview', async (c) => {
  const user = await requireRole(c, 'OPERATIONS_ADMIN') || await requireRole(c, 'CATALOGUE_ADMIN') || await requireRole(c, 'FINANCE_ADMIN');
  if (!user) return c.json({ error: 'Admin access required' }, 403);

  const db = c.env.DB;
  const [
    ordStats,
    merchStats,
    custStats,
    prodStats,
    riderStats,
    recentOrders,
    pendingMerchants,
    lowInventory,
    recentTx,
    auditLogs,
    merchantPerf,
    demoSetting,
  ] = await Promise.all([
    db.prepare(`SELECT COUNT(*) as totalOrders, COALESCE(SUM(totalPaise), 0) as gmvPaise, COALESCE(SUM(commissionPaise), 0) as revenuePaise FROM "Order"`).first(),
    db.prepare(`SELECT COUNT(*) as totalMerchants, SUM(CASE WHEN isVerified = 0 THEN 1 ELSE 0 END) as pendingApprovals FROM Store`).first(),
    db.prepare(`SELECT COUNT(*) as activeCustomers FROM User WHERE role = 'CUSTOMER'`).first(),
    db.prepare(`SELECT COUNT(*) as totalProducts FROM Product`).first(),
    db.prepare(`SELECT COUNT(*) as activeRiders FROM DeliveryPartner WHERE isAvailable = 1`).first().catch(() => ({ activeRiders: 0 })),
    db.prepare(`SELECT o.id, o.orderNumber, o.status, o.totalPaise, o.createdAt, s.name as storeName FROM "Order" o LEFT JOIN Store s ON o.storeId = s.id ORDER BY o.createdAt DESC LIMIT 8`).all(),
    db.prepare(`SELECT id, name, category, city, isVerified, isActive, createdAt FROM Store WHERE isVerified = 0 ORDER BY createdAt DESC LIMIT 8`).all(),
    db.prepare(`SELECT p.id, p.name, p.category, p.stock, p.pricePaise, s.name as storeName FROM Product p LEFT JOIN Store s ON p.storeId = s.id WHERE p.stock <= 15 ORDER BY p.stock ASC LIMIT 8`).all(),
    db.prepare(`SELECT id, type, amountPaise, description, createdAt FROM FinancialLedgerEntry ORDER BY createdAt DESC LIMIT 8`).all().catch(() => ({ results: [] })),
    db.prepare(`SELECT id, actorEmail, actorRole, action, targetType, targetId, details, createdAt FROM AdminAuditLog ORDER BY createdAt DESC LIMIT 10`).all().catch(() => ({ results: [] })),
    db.prepare(`SELECT s.id, s.name, s.category, COUNT(o.id) as orderCount, COALESCE(SUM(o.totalPaise), 0) as gmvPaise FROM Store s LEFT JOIN "Order" o ON s.id = o.storeId GROUP BY s.id ORDER BY gmvPaise DESC LIMIT 8`).all(),
    db.prepare(`SELECT value FROM AdminSetting WHERE key = 'demo_mode_enabled'`).first().catch(() => ({ value: 'true' })),
  ]);

  return c.json({
    kpis: {
      totalOrders: Number(ordStats?.totalOrders || 0),
      totalMerchants: Number(merchStats?.totalMerchants || 0),
      pendingApprovals: Number(merchStats?.pendingApprovals || 0),
      activeCustomers: Number(custStats?.activeCustomers || 0),
      totalProducts: Number(prodStats?.totalProducts || 0),
      gmvPaise: Number(ordStats?.gmvPaise || 0),
      platformRevenuePaise: Number(ordStats?.revenuePaise || 0),
      activeDeliveryPartners: Number(riderStats?.activeRiders || 0),
      isDemoMode: demoSetting?.value === 'true',
    },
    recentOrders: recentOrders.results || [],
    pendingMerchants: pendingMerchants.results || [],
    lowInventoryAlerts: lowInventory.results || [],
    recentTransactions: recentTx.results || [],
    auditLogs: auditLogs.results || [],
    merchantPerformance: merchantPerf.results || [],
  });
});

// GET /api/admin/console/customers
adminConsoleRouter.get('/customers', async (c) => {
  const user = await requireRole(c, 'OPERATIONS_ADMIN');
  if (!user) return c.json({ error: 'Operations Admin access required' }, 403);
  const res = await c.env.DB.prepare(`
    SELECT u.id, u.name, u.email, u.phone, u.role, u.createdAt,
           COUNT(o.id) as orderCount, COALESCE(SUM(o.totalPaise), 0) as totalSpendPaise
    FROM User u
    LEFT JOIN "Order" o ON u.id = o.customerId
    WHERE u.role = 'CUSTOMER'
    GROUP BY u.id
    ORDER BY u.createdAt DESC
    LIMIT 100
  `).all();
  return c.json({ customers: res.results || [] });
});

// GET /api/admin/console/brands
adminConsoleRouter.get('/brands', async (c) => {
  const user = await requireRole(c, 'CATALOGUE_ADMIN');
  if (!user) return c.json({ error: 'Catalogue Admin access required' }, 403);
  const res = await c.env.DB.prepare(`
    SELECT COALESCE(NULLIF(TRIM(brand), ''), 'Local / Unbranded') as brandName,
           COUNT(*) as productCount,
           COALESCE(SUM(stock), 0) as totalStock,
           ROUND(AVG(pricePaise)) as avgPricePaise
    FROM Product
    GROUP BY brandName
    ORDER BY productCount DESC
    LIMIT 80
  `).all();
  return c.json({ brands: res.results || [] });
});

// GET /api/admin/console/inventory
adminConsoleRouter.get('/inventory', async (c) => {
  const user = await requireRole(c, 'CATALOGUE_ADMIN');
  if (!user) return c.json({ error: 'Catalogue Admin access required' }, 403);
  const res = await c.env.DB.prepare(`
    SELECT p.id, p.name, p.category, p.brand, p.stock, p.pricePaise, p.isAvailable, p.imageUrl, s.name as storeName
    FROM Product p
    LEFT JOIN Store s ON p.storeId = s.id
    ORDER BY p.stock ASC
    LIMIT 120
  `).all();
  return c.json({ products: res.results || [] });
});

// PATCH /api/admin/console/inventory/:id
adminConsoleRouter.patch('/inventory/:id', async (c) => {
  const user = await requireRole(c, 'CATALOGUE_ADMIN');
  if (!user) return c.json({ error: 'Catalogue Admin access required' }, 403);
  const id = c.req.param('id');
  const body = await c.req.json();
  await c.env.DB.prepare(`UPDATE Product SET stock = ?, isAvailable = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?`)
    .bind(Number(body.stock ?? 0), body.isAvailable ? 1 : 0, id)
    .run();
  await logAdminAction(c.env.DB, user, 'UPDATE_INVENTORY', 'Product', id, `stock=${body.stock}, available=${body.isAvailable}`);
  return c.json({ success: true });
});

// PATCH /api/admin/console/merchants/:id/status
adminConsoleRouter.patch('/merchants/:id/status', async (c) => {
  const user = await requireRole(c, 'OPERATIONS_ADMIN');
  if (!user) return c.json({ error: 'Operations Admin access required' }, 403);
  const id = c.req.param('id');
  const body = await c.req.json();
  await c.env.DB.prepare(`UPDATE Store SET isActive = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?`)
    .bind(body.isActive ? 1 : 0, id)
    .run();
  await logAdminAction(c.env.DB, user, body.isActive ? 'ACTIVATE_MERCHANT' : 'DEACTIVATE_MERCHANT', 'Store', id, `isActive=${body.isActive}`);
  return c.json({ success: true });
});

// PATCH /api/admin/console/orders/:id/status
adminConsoleRouter.patch('/orders/:id/status', async (c) => {
  const user = await requireRole(c, 'OPERATIONS_ADMIN') || await requireRole(c, 'FINANCE_ADMIN');
  if (!user) return c.json({ error: 'Operations or Finance Admin access required' }, 403);
  const id = c.req.param('id');
  const body = await c.req.json();
  const status = String(body.status || '').toUpperCase();
  if (!status) return c.json({ error: 'status is required' }, 400);
  await c.env.DB.prepare(`UPDATE "Order" SET status = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?`).bind(status, id).run();
  await logAdminAction(c.env.DB, user, 'UPDATE_ORDER_STATUS', 'Order', id, `status=${status}`);
  return c.json({ success: true, status });
});

// GET & POST /api/admin/console/coupons
adminConsoleRouter.get('/coupons', async (c) => {
  const user = await requireRole(c, 'CATALOGUE_ADMIN');
  if (!user) return c.json({ error: 'Catalogue Admin access required' }, 403);
  const res = await c.env.DB.prepare(`SELECT * FROM AdminCoupon ORDER BY createdAt DESC`).all();
  return c.json({ coupons: res.results || [] });
});

adminConsoleRouter.post('/coupons', async (c) => {
  const user = await requireRole(c, 'SUPER_ADMIN');
  if (!user) return c.json({ error: 'Super Admin access required' }, 403);
  const body = await c.req.json();
  const id = `cpn-${Date.now()}`;
  await c.env.DB.prepare(`
    INSERT INTO AdminCoupon (id, code, title, discountType, discountValue, minOrderPaise, isActive)
    VALUES (?, ?, ?, ?, ?, ?, 1)
  `).bind(id, String(body.code).toUpperCase(), body.title, body.discountType || 'PERCENT', Number(body.discountValue || 10), Number(body.minOrderPaise || 19900)).run();
  await logAdminAction(c.env.DB, user, 'CREATE_COUPON', 'AdminCoupon', id, body.code);
  return c.json({ success: true, id }, 201);
});

// GET & PATCH /api/admin/console/admin-users (SUPER_ADMIN only)
adminConsoleRouter.get('/admin-users', async (c) => {
  const user = await requireRole(c, 'SUPER_ADMIN');
  if (!user) return c.json({ error: 'Super Admin access required' }, 403);
  const res = await c.env.DB.prepare(`
    SELECT id, name, email, phone, role, createdAt
    FROM User
    WHERE role IN ('ADMIN', 'SUPER_ADMIN', 'OPERATIONS_ADMIN', 'CATALOGUE_ADMIN', 'FINANCE_ADMIN')
    ORDER BY createdAt DESC
  `).all();
  return c.json({ adminUsers: res.results || [] });
});

adminConsoleRouter.patch('/admin-users/:id/role', async (c) => {
  const user = await requireRole(c, 'SUPER_ADMIN');
  if (!user) return c.json({ error: 'Super Admin access required' }, 403);
  const id = c.req.param('id');
  const body = await c.req.json();
  const nextRole = String(body.role || '').toUpperCase();
  if (!['ADMIN', 'SUPER_ADMIN', 'OPERATIONS_ADMIN', 'CATALOGUE_ADMIN', 'FINANCE_ADMIN'].includes(nextRole)) {
    return c.json({ error: 'Invalid admin role' }, 400);
  }
  await c.env.DB.prepare(`UPDATE User SET role = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?`).bind(nextRole, id).run();
  await logAdminAction(c.env.DB, user, 'CHANGE_ADMIN_ROLE', 'User', id, `role=${nextRole}`);
  return c.json({ success: true });
});

// GET & PUT /api/admin/console/settings (SUPER_ADMIN for writes)
adminConsoleRouter.get('/settings', async (c) => {
  const user = await requireRole(c, 'OPERATIONS_ADMIN') || await requireRole(c, 'SUPER_ADMIN');
  if (!user) return c.json({ error: 'Admin access required' }, 403);
  const res = await c.env.DB.prepare(`SELECT * FROM AdminSetting ORDER BY key ASC`).all();
  return c.json({ settings: res.results || [] });
});

adminConsoleRouter.put('/settings', async (c) => {
  const user = await requireRole(c, 'SUPER_ADMIN');
  if (!user) return c.json({ error: 'Super Admin access required' }, 403);
  const body = await c.req.json();
  const key = String(body.key || '');
  const value = String(body.value ?? '');
  if (!key) return c.json({ error: 'key is required' }, 400);
  await c.env.DB.prepare(`UPDATE AdminSetting SET value = ?, updatedBy = ?, updatedAt = CURRENT_TIMESTAMP WHERE key = ?`)
    .bind(value, user.email || user.id, key)
    .run();
  await logAdminAction(c.env.DB, user, 'UPDATE_SETTING', 'AdminSetting', key, `value=${value}`);
  return c.json({ success: true });
});

// GET /api/admin/console/audit-logs
adminConsoleRouter.get('/audit-logs', async (c) => {
  const user = await requireRole(c, 'OPERATIONS_ADMIN') || await requireRole(c, 'FINANCE_ADMIN');
  if (!user) return c.json({ error: 'Admin access required' }, 403);
  const res = await c.env.DB.prepare(`SELECT * FROM AdminAuditLog ORDER BY createdAt DESC LIMIT 100`).all();
  return c.json({ logs: res.results || [] });
});

// ==============================================================================
// FOOD CATEGORIES MANAGEMENT (48 CUISINES & DISHES)
// ==============================================================================
adminConsoleRouter.get('/food-categories', async (c) => {
  const user = await requireRole(c, 'CATALOGUE_ADMIN') || await requireRole(c, 'OPERATIONS_ADMIN') || await requireRole(c, 'SUPER_ADMIN');
  if (!user) return c.json({ error: 'Admin access required' }, 403);
  const res = await c.env.DB.prepare(`SELECT * FROM FoodCategory ORDER BY displayOrder ASC, name ASC`).all();
  return c.json({ categories: res.results || [] });
});

adminConsoleRouter.post('/food-categories', async (c) => {
  const user = await requireRole(c, 'CATALOGUE_ADMIN') || await requireRole(c, 'OPERATIONS_ADMIN') || await requireRole(c, 'SUPER_ADMIN');
  if (!user) return c.json({ error: 'Admin access required' }, 403);
  const body = await c.req.json();
  const name = String(body.name || '').trim();
  if (!name) return c.json({ error: 'name is required' }, 400);
  const slug = String(body.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
  const id = `fc-${slug}`;
  const imageUrl = String(body.imageUrl || `https://everything-local-api.everything-local.workers.dev/media/public/food-categories/${slug}.png`);
  const keywords = String(body.keywords || name.toLowerCase());
  const isVeg = body.isVeg === false ? 0 : 1;
  const displayOrder = Number(body.displayOrder || 99);
  const isActive = body.isActive === false ? 0 : 1;

  await c.env.DB.prepare(`
    INSERT INTO FoodCategory (id, name, slug, imageUrl, keywords, isVeg, displayOrder, isActive)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(id, name, slug, imageUrl, keywords, isVeg, displayOrder, isActive).run();
  await logAdminAction(c.env.DB, user, 'CREATE_FOOD_CATEGORY', 'FoodCategory', id, name);
  const created = await c.env.DB.prepare(`SELECT * FROM FoodCategory WHERE id = ?`).bind(id).first();
  return c.json({ category: created }, 201);
});

adminConsoleRouter.patch('/food-categories/:id', async (c) => {
  const user = await requireRole(c, 'CATALOGUE_ADMIN') || await requireRole(c, 'OPERATIONS_ADMIN') || await requireRole(c, 'SUPER_ADMIN');
  if (!user) return c.json({ error: 'Admin access required' }, 403);
  const id = c.req.param('id');
  const existing: any = await c.env.DB.prepare(`SELECT * FROM FoodCategory WHERE id = ?`).bind(id).first();
  if (!existing) return c.json({ error: 'Food category not found' }, 404);

  const body = await c.req.json();
  const name = body.name !== undefined ? String(body.name).trim() : existing.name;
  const imageUrl = body.imageUrl !== undefined ? String(body.imageUrl).trim() : existing.imageUrl;
  const keywords = body.keywords !== undefined ? String(body.keywords).trim() : existing.keywords;
  const isVeg = body.isVeg !== undefined ? (body.isVeg ? 1 : 0) : existing.isVeg;
  const displayOrder = body.displayOrder !== undefined ? Number(body.displayOrder) : existing.displayOrder;
  const isActive = body.isActive !== undefined ? (body.isActive ? 1 : 0) : existing.isActive;

  await c.env.DB.prepare(`
    UPDATE FoodCategory
    SET name = ?, imageUrl = ?, keywords = ?, isVeg = ?, displayOrder = ?, isActive = ?, updatedAt = CURRENT_TIMESTAMP
    WHERE id = ?
  `).bind(name, imageUrl, keywords, isVeg, displayOrder, isActive, id).run();
  await logAdminAction(c.env.DB, user, 'UPDATE_FOOD_CATEGORY', 'FoodCategory', id, `name=${name},active=${isActive}`);
  const updated = await c.env.DB.prepare(`SELECT * FROM FoodCategory WHERE id = ?`).bind(id).first();
  return c.json({ category: updated });
});

adminConsoleRouter.delete('/food-categories/:id', async (c) => {
  const user = await requireRole(c, 'CATALOGUE_ADMIN') || await requireRole(c, 'OPERATIONS_ADMIN') || await requireRole(c, 'SUPER_ADMIN');
  if (!user) return c.json({ error: 'Admin access required' }, 403);
  const id = c.req.param('id');
  await c.env.DB.prepare(`DELETE FROM FoodCategoryDish WHERE categoryId = ?`).bind(id).run();
  await c.env.DB.prepare(`DELETE FROM FoodCategory WHERE id = ?`).bind(id).run();
  await logAdminAction(c.env.DB, user, 'DELETE_FOOD_CATEGORY', 'FoodCategory', id, '');
  return c.json({ success: true });
});

adminConsoleRouter.post('/food-categories/:id/image', async (c) => {
  const user = await requireRole(c, 'CATALOGUE_ADMIN') || await requireRole(c, 'OPERATIONS_ADMIN') || await requireRole(c, 'SUPER_ADMIN');
  if (!user) return c.json({ error: 'Admin access required' }, 403);
  const id = c.req.param('id');
  const existing: any = await c.env.DB.prepare(`SELECT * FROM FoodCategory WHERE id = ?`).bind(id).first();
  if (!existing) return c.json({ error: 'Food category not found' }, 404);

  const formData = await c.req.formData();
  const file = formData.get('file');
  if (!file || typeof file === 'string') return c.json({ error: 'Image file is required' }, 400);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = file.type === 'image/webp' ? 'webp' : file.type === 'image/jpeg' ? 'jpg' : 'png';
  const r2Key = `public/food-categories/${existing.slug}.${ext}`;
  await c.env.MEDIA_BUCKET?.put(r2Key, bytes, { httpMetadata: { contentType: file.type } });
  const imageUrl = `https://everything-local-api.everything-local.workers.dev/media/${r2Key}?v=${Date.now()}`;
  await c.env.DB.prepare(`UPDATE FoodCategory SET imageUrl = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?`)
    .bind(imageUrl, id).run();
  await logAdminAction(c.env.DB, user, 'UPLOAD_FOOD_CATEGORY_IMAGE', 'FoodCategory', id, r2Key);
  return c.json({ imageUrl });
});

adminConsoleRouter.post('/food-categories/:id/dishes', async (c) => {
  const user = await requireRole(c, 'CATALOGUE_ADMIN') || await requireRole(c, 'OPERATIONS_ADMIN') || await requireRole(c, 'SUPER_ADMIN');
  if (!user) return c.json({ error: 'Admin access required' }, 403);
  const id = c.req.param('id');
  const body = await c.req.json();
  const menuItemIds: string[] = Array.isArray(body.menuItemIds) ? body.menuItemIds : [];
  await c.env.DB.prepare(`DELETE FROM FoodCategoryDish WHERE categoryId = ?`).bind(id).run();
  for (const mid of menuItemIds) {
    await c.env.DB.prepare(`INSERT OR IGNORE INTO FoodCategoryDish (id, categoryId, menuItemId) VALUES (?, ?, ?)`)
      .bind(`fcd-${id}-${mid}`, id, mid).run();
  }
  return c.json({ success: true, count: menuItemIds.length });
});
