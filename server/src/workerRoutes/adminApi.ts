import { Hono } from 'hono';
import jwt from 'jsonwebtoken';
import type { Bindings, Variables } from '../worker';
import { getSecret } from '../worker';

export const adminApiRouter = new Hono<{ Bindings: Bindings; Variables: Variables }>();

const ADMIN_ROLES = new Set(['ADMIN', 'SUPER_ADMIN', 'OPERATIONS_ADMIN', 'CATALOGUE_ADMIN', 'FINANCE_ADMIN']);

async function requireAdmin(c: any) {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  try {
    const token = authHeader.split(' ')[1];
    const payload: any = jwt.verify(token, getSecret(c.env));
    const userId = payload.userId || payload.id;
    const prisma = c.get('prisma');
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !ADMIN_ROLES.has(String(user.role || '').toUpperCase())) return null;
    return user;
  } catch {
    return null;
  }
}

adminApiRouter.use('*', async (c, next) => {
  const admin = await requireAdmin(c);
  if (!admin) return c.json({ error: 'Admin access required' }, 403);
  c.set('user', admin);
  await next();
});

adminApiRouter.get('/metrics', async (c) => {
  const prisma = c.get('prisma');
  try {
    const [totalCustomers, totalMerchants, totalStores, totalProducts, totalOrders, activeRiders, orders] = await Promise.all([
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.user.count({ where: { role: 'MERCHANT' } }),
      prisma.store.count(),
      prisma.product.count(),
      prisma.parentOrder.count(),
      prisma.riderProfile.count({ where: { isActive: true } }),
      prisma.parentOrder.findMany({ take: 200, orderBy: { createdAt: 'desc' } }),
    ]);
    const gmvPaise = orders.reduce((s: number, o: any) => s + Number(o.totalPaidPaise || 0), 0);
    const completedOrders = orders.filter((o: any) => o.status === 'DELIVERED').length;
    return c.json({
      metrics: {
        totalCustomers,
        totalMerchants,
        totalStores,
        totalProducts,
        totalOrders,
        completedOrders,
        activeRiders,
        gmvPaise,
      },
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to load admin metrics', message: err.message }, 500);
  }
});

adminApiRouter.get('/merchants', async (c) => {
  const prisma = c.get('prisma');
  try {
    const stores = await prisma.store.findMany({
      include: { owner: { select: { id: true, name: true, email: true, phone: true } } },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return c.json({ stores });
  } catch (err: any) {
    return c.json({ error: 'Failed to load merchants', message: err.message }, 500);
  }
});

adminApiRouter.post('/merchants/:id/verify', async (c) => {
  const prisma = c.get('prisma');
  const id = c.req.param('id');
  try {
    const body = await c.req.json();
    const store = await prisma.store.update({
      where: { id },
      data: { isVerified: Boolean(body.isVerified) },
    });
    return c.json({ success: true, store });
  } catch (err: any) {
    return c.json({ error: 'Failed to verify store', message: err.message }, 500);
  }
});

adminApiRouter.put('/merchants/:id/commission', async (c) => {
  const prisma = c.get('prisma');
  const id = c.req.param('id');
  try {
    const body = await c.req.json();
    const rate = parseFloat(body.commissionRatePct);
    if (!Number.isFinite(rate) || rate < 0 || rate > 50) {
      return c.json({ error: 'Invalid commission rate' }, 400);
    }
    const store = await prisma.store.update({
      where: { id },
      data: { commissionRatePct: rate },
    });
    return c.json({ success: true, store });
  } catch (err: any) {
    return c.json({ error: 'Failed to update commission', message: err.message }, 500);
  }
});

adminApiRouter.get('/orders', async (c) => {
  const prisma = c.get('prisma');
  try {
    const orders = await prisma.parentOrder.findMany({
      include: {
        customer: { select: { id: true, name: true, email: true } },
        childOrders: { include: { store: { select: { id: true, name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 150,
    });
    return c.json({ orders });
  } catch (err: any) {
    return c.json({ error: 'Failed to load orders', message: err.message }, 500);
  }
});

adminApiRouter.get('/finance/ledger', async (c) => {
  const prisma = c.get('prisma');
  try {
    const childOrders = await prisma.merchantChildOrder.findMany({
      include: { store: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    const entries = childOrders.map((co: any) => ({
      id: co.id,
      orderId: co.parentOrderId,
      storeId: co.storeId,
      storeName: co.store?.name || co.storeId,
      grossAmountPaise: co.subtotalPaise,
      commissionPaise: co.commissionPaise,
      netPayablePaise: co.merchantPayablePaise,
      status: co.status,
      createdAt: co.createdAt,
    }));
    return c.json({ entries });
  } catch (err: any) {
    return c.json({ error: 'Failed to load ledger', message: err.message }, 500);
  }
});

adminApiRouter.get('/control-tower/metrics', async (c) => {
  const prisma = c.get('prisma');
  try {
    const [pendingOrders, activeTasks, onlineRiders] = await Promise.all([
      prisma.merchantChildOrder.count({ where: { status: { in: ['PENDING_ACCEPTANCE', 'ACCEPTED', 'PREPARING'] } } }),
      prisma.deliveryTask.count({ where: { status: { in: ['OFFERED', 'ACCEPTED', 'ARRIVED_AT_STORE', 'PICKED_UP'] } } }),
      prisma.riderProfile.count({ where: { isOnline: true } }),
    ]);
    return c.json({ metrics: { pendingOrders, activeTasks, onlineRiders } });
  } catch (err: any) {
    return c.json({ metrics: { pendingOrders: 0, activeTasks: 0, onlineRiders: 0 } });
  }
});

adminApiRouter.get('/control-tower/delivery', async (c) => {
  const prisma = c.get('prisma');
  try {
    const [activeTasks, onlineRiders] = await Promise.all([
      prisma.deliveryTask.findMany({
        where: { status: { in: ['OFFERED', 'ACCEPTED', 'ARRIVED_AT_STORE', 'PICKED_UP', 'OUT_FOR_DELIVERY'] } },
        orderBy: { updatedAt: 'desc' },
        take: 50,
      }),
      prisma.riderProfile.findMany({
        where: { isOnline: true },
        include: { user: { select: { id: true, name: true, email: true } } },
        take: 50,
      }),
    ]);
    return c.json({ activeTasks, onlineRiders });
  } catch {
    return c.json({ activeTasks: [], onlineRiders: [] });
  }
});

adminApiRouter.get('/delivery-pricing', (c) => {
  return c.json({
    rules: [
      { id: 'indore-std', city: 'Indore', minOrderPaise: 19900, baseFeePaise: 2500, priorityTier: 'STANDARD' },
    ],
  });
});

adminApiRouter.get('/commissions', async (c) => {
  const prisma = c.get('prisma');
  try {
    const cats = await prisma.productCategory.findMany({ take: 30 });
    return c.json({
      commissions: cats.map((cat: any) => ({
        categoryId: cat.id,
        categoryName: cat.name,
        commissionRatePct: 5.0,
      })),
    });
  } catch {
    return c.json({ commissions: [] });
  }
});

adminApiRouter.get('/demo/overview', async (c) => {
  const prisma = c.get('prisma');
  const demoEnabled =
    c.env.ENABLE_DEMO_ACCOUNTS === 'true' ||
    String(c.env.ENVIRONMENT || '').toLowerCase() === 'staging' ||
    String(c.env.ENVIRONMENT || '').toLowerCase() === 'development';

  try {
    const [
      demoMerchants,
      demoStores,
      demoProductsCount,
      demoOrdersCount,
      demoCustomers,
      demoRiders,
      recentDemoOrders,
      liveProductsCount,
    ] = await Promise.all([
      prisma.user.findMany({
        where: { id: { startsWith: 'demo21-' }, role: 'MERCHANT' },
        select: { id: true, name: true, email: true },
        take: 30,
      }),
      prisma.store.findMany({
        where: { id: { startsWith: 'demo21-' } },
        select: { id: true, name: true, city: true, isOpen: true, isVerified: true, _count: { select: { products: true } } },
        take: 30,
      }),
      prisma.product.count({ where: { environment: 'DEMO' } }),
      prisma.parentOrder.count({ where: { id: { startsWith: 'demo21-' } } }),
      prisma.user.findMany({
        where: { id: { startsWith: 'demo21-' }, role: 'CUSTOMER' },
        select: { id: true, name: true, email: true },
        take: 20,
      }),
      prisma.riderProfile.findMany({
        where: { id: { startsWith: 'demo21-' } },
        include: { user: { select: { id: true, name: true, email: true } } },
        take: 20,
      }),
      prisma.parentOrder.findMany({
        where: { id: { startsWith: 'demo21-' } },
        orderBy: { createdAt: 'desc' },
        take: 15,
      }),
      prisma.product.count({ where: { NOT: { environment: 'DEMO' } } }),
    ]);

    return c.json({
      demoEnabled,
      environment: c.env.ENVIRONMENT || 'unknown',
      counts: {
        merchants: demoMerchants.length,
        stores: demoStores.length,
        products: demoProductsCount,
        orders: demoOrdersCount,
        customers: demoCustomers.length,
        riders: demoRiders.length,
        liveProductsProtected: liveProductsCount,
      },
      merchants: demoMerchants,
      stores: demoStores,
      customers: demoCustomers,
      riders: demoRiders,
      recentOrders: recentDemoOrders,
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to load demo overview', message: err.message }, 500);
  }
});
