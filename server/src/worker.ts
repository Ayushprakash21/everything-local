import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { PrismaClient } from '@prisma/client';
import { PrismaD1 } from '@prisma/adapter-d1';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { wholesaleRouter } from './workerRoutes/wholesale';
import { publicAppsRouter, adminAppReleasesRouter } from './workerRoutes/appReleases';
import { deliveryPartnerRouter } from './workerRoutes/deliveryPartner';
import { merchantRouter } from './workerRoutes/merchant';
import { verticalsRouter } from './workerRoutes/verticals';
import { imageryRouter } from './workerRoutes/imagery';
import { adminConsoleRouter } from './workerRoutes/adminConsole';
import { adminApiRouter } from './workerRoutes/adminApi';
import { smartListsRouter } from './workerRoutes/smartLists';
import { healthcareRouter } from './workerRoutes/healthcare';
import { DynamicLocationEngine, IndoreLocationEngine } from './core/locationEngine';
import { GeospatialEngine } from './core/geospatial';

declare type D1Database = any;
declare type R2Bucket = any;
declare type KVNamespace = any;

export type Bindings = {
  DB: D1Database;
  MEDIA_BUCKET: R2Bucket;
  CACHE_KV: KVNamespace;
  ENVIRONMENT?: string;
  JWT_SECRET?: string;
  CORS_ORIGIN?: string;
  ENABLE_DEMO_ACCOUNTS?: string;
  PILOT_USER_IDS?: string;
  PILOT_STORE_IDS?: string;
};

export type Variables = {
  prisma: PrismaClient;
  user?: {
    id: string;
    userId: string;
    email: string;
    role: string;
    storeId?: string;
    pilotAuthorized?: boolean;
    pilotStoreIds?: string[];
    isDemoAccount?: boolean;
  };
};

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>();

let cachedPrisma: PrismaClient | null = null;
function getPrismaClient(d1: D1Database): PrismaClient {
  if (!cachedPrisma) {
    const adapter = new PrismaD1(d1);
    cachedPrisma = new PrismaClient({ adapter });
  }
  return cachedPrisma;
}

// P0 Remediation: Enforce strict secret binding requirement without hardcoded fallbacks
export const COMPROMISED_FALLBACK_SECRET = 'everything_local_indore_jwt_prod_key_2026_secured_cf';

export function getSecret(env: Bindings): string {
  const secret = env.JWT_SECRET;
  if (!secret) {
    throw new Error('SECURITY FATAL: JWT_SECRET secret binding is required. Set via wrangler secret put JWT_SECRET.');
  }
  if (secret.length < 32) {
    throw new Error('SECURITY FATAL: JWT_SECRET must be at least 32 characters.');
  }
  if (secret === COMPROMISED_FALLBACK_SECRET || secret.includes('placeholder') || secret.includes('example')) {
    throw new Error('SECURITY FATAL: Compromised or placeholder JWT_SECRET is strictly forbidden.');
  }
  return secret;
}

// 1. CORS Configuration
app.use('*', async (c, next) => {
  const isDev = c.env.ENVIRONMENT === 'development';
  const allowed = [
    'https://everybazar.everything-local.workers.dev',
    'https://everything-local-web.everything-local.workers.dev',
    'https://everybazaar-web.everything-local.workers.dev',
    'http://localhost:5173',
    'http://localhost:3000',
    'http://localhost:4173',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:3000',
    c.env.CORS_ORIGIN || ''
  ].filter(Boolean);

  const origin = c.req.header('Origin') || '';
  const isAllowed = isDev || allowed.includes(origin) || c.env.CORS_ORIGIN === '*' || !origin;

  const corsMiddleware = cors({
    origin: isAllowed ? (origin || '*') : allowed[0],
    credentials: true,
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Idempotency-Key', 'x-store-id']
  });

  return corsMiddleware(c, next);
});

// 2. Prisma Injection Middleware
app.use('*', async (c, next) => {
  const override = !c.env?.DB ? (c.env as any)?.__PRISMA_OVERRIDE__ : undefined;
  c.set('prisma', override || getPrismaClient(c.env.DB));
  await next();
});

// 2b. Structured 4xx/5xx telemetry middleware (checkout/stock/auth failures without PII or secrets)
app.use('*', async (c, next) => {
  await next();
  const status = c.res.status;
  if (status === 401 || status === 403 || status === 409 || status >= 500 || (status >= 400 && (c.req.path.includes('/checkout') || c.req.path.includes('/orders')))) {
    const event = status === 401 || status === 403
      ? 'auth_failure'
      : status === 409
        ? 'stock_or_state_conflict'
        : c.req.path.includes('/checkout') || c.req.path.includes('/orders')
          ? 'checkout_or_order_failure'
          : 'request_failure';
    console.warn(JSON.stringify({ event, method: c.req.method, path: c.req.path, status }));
  }
});

// 3. Auth & DEMO/Pilot Isolation Helpers
function parseCsvList(val?: string): string[] {
  if (!val || typeof val !== 'string') return [];
  return val.split(',').map((s) => s.trim()).filter(Boolean);
}

function getOptionalVerifiedUser(c: any): Variables['user'] | undefined {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) return undefined;
  const token = authHeader.split(' ')[1];
  try {
    const secret = getSecret(c.env);
    const decoded = jwt.verify(token, secret, { algorithms: ['HS256'] }) as any;
    if (!decoded || (!decoded.userId && !decoded.id)) return undefined;
    return {
      ...decoded,
      id: decoded.userId || decoded.id,
      userId: decoded.userId || decoded.id
    };
  } catch {
    return undefined;
  }
}

export function isDemoEnvironmentEnabled(env?: Bindings): boolean {
  return env?.ENVIRONMENT !== 'production' && env?.ENABLE_DEMO_ACCOUNTS === 'true';
}

function isDemoIdentity(user?: { id?: string; email?: string }): boolean {
  return Boolean(
    user && (String(user.id || '').startsWith('demo21-') || String(user.email || '').endsWith('@demo.everybazaar.local'))
  );
}

function isAuthorizedPilotUser(user?: Variables['user']): boolean {
  return Boolean(user && user.pilotAuthorized === true);
}

function canAccessDemoProduct(user: Variables['user'] | undefined, product: { environment?: string | null; storeId: string }): boolean {
  if (!product) return false;
  const env = (product.environment || 'DEMO').toUpperCase();
  if (user?.isDemoAccount) {
    return env === 'DEMO';
  }
  if (env !== 'DEMO') return true;
  if (!isAuthorizedPilotUser(user)) return false;
  if (Array.isArray(user?.pilotStoreIds) && user!.pilotStoreIds.length > 0) {
    return user!.pilotStoreIds.includes(product.storeId);
  }
  return true;
}

function buildProductEnvironmentFilter(user?: Variables['user']): Record<string, any> {
  if (user?.isDemoAccount) {
    return { environment: 'DEMO' };
  }
  if (!isAuthorizedPilotUser(user)) {
    return { environment: { not: 'DEMO' } };
  }
  if (Array.isArray(user?.pilotStoreIds) && user!.pilotStoreIds.length > 0) {
    return {
      OR: [
        { environment: { not: 'DEMO' } },
        { environment: 'DEMO', storeId: { in: user!.pilotStoreIds } }
      ]
    };
  }
  return {};
}

export async function authMiddleware(c: any, next: any) {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ error: 'Access token required' }, 401);
  }
  const token = authHeader.split(' ')[1];
  try {
    const secret = getSecret(c.env);
    const decoded = jwt.verify(token, secret, {
      algorithms: ['HS256']
    }) as any;

    if (!decoded || (!decoded.userId && !decoded.id)) {
      return c.json({ error: 'Malformed token payload: Missing subject identity' }, 403);
    }

    c.set('user', {
      ...decoded,
      id: decoded.userId || decoded.id,
      userId: decoded.userId || decoded.id
    });
    await next();
  } catch (err: any) {
    if (err.message && err.message.startsWith('SECURITY FATAL')) {
      return c.json({ error: 'Server authentication configuration error' }, 500);
    }
    return c.json({ error: 'Invalid or expired token' }, 403);
  }
}

// ==========================================
// 4. API Endpoints
// ==========================================

// Health Check
app.get('/api/health', async (c) => {
  const prisma = c.get('prisma');
  let dbStatus = 'CONNECTED';
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (err: any) {
    dbStatus = 'ERROR: ' + (err.message || 'Unknown');
  }

  return c.json({
    status: 'HEALTHY',
    service: 'EveryBazaar Hyperlocal Engine',
    environment: c.env.ENVIRONMENT || 'production',
    platform: 'Cloudflare Workers (Edge)',
    market: 'Indore, MP',
    database: dbStatus,
    timestamp: new Date().toISOString()
  });
});

// AUTH: Register Customer (P0-01: role is strictly forced to CUSTOMER server-side)
app.post('/api/auth/register', async (c) => {
  const prisma = c.get('prisma');
  try {
    const body = await c.req.json();
    const { email, phone, name, password } = body;

    if (!email || !password || !name) {
      return c.json({ error: 'Name, email and password are required' }, 400);
    }

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, phone ? { phone } : {}] }
    });
    if (existing) {
      return c.json({ error: 'User with this email or phone already exists' }, 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        email,
        phone,
        name,
        passwordHash,
        role: 'CUSTOMER'
      }
    });

    const secret = getSecret(c.env);
    const token = jwt.sign(
      { userId: user.id, id: user.id, email: user.email, role: user.role },
      secret,
      { expiresIn: '7d' }
    );

    return c.json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role, phone: user.phone },
      token
    }, 201);
  } catch (err: any) {
    return c.json({ error: 'Registration failed', message: err.message }, 500);
  }
});

// AUTH: Login (with non-lockout IP sliding-window rate limit)
const authRateMemory = new Map<string, { count: number; resetAt: number }>();

async function isAuthRateLimited(c: any, scope: string, maxRequests = 30, windowSec = 60): Promise<boolean> {
  const ip = c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For')?.split(',')[0]?.trim() || 'unknown';
  if (ip === 'unknown' && c.env?.ENVIRONMENT !== 'production') return false;
  const key = `rl_${scope}_${ip}`;
  const now = Date.now();
  try {
    if (c.env?.CACHE_KV) {
      const raw = await c.env.CACHE_KV.get(key);
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && parsed.resetAt > now) {
        if (parsed.count >= maxRequests) return true;
        await c.env.CACHE_KV.put(key, JSON.stringify({ count: parsed.count + 1, resetAt: parsed.resetAt }), { expirationTtl: windowSec });
        return false;
      }
      await c.env.CACHE_KV.put(key, JSON.stringify({ count: 1, resetAt: now + windowSec * 1000 }), { expirationTtl: windowSec });
      return false;
    }
  } catch {
    // Fall through to memory limiter
  }
  const mem = authRateMemory.get(key);
  if (mem && mem.resetAt > now) {
    if (mem.count >= maxRequests) return true;
    mem.count += 1;
    return false;
  }
  authRateMemory.set(key, { count: 1, resetAt: now + windowSec * 1000 });
  return false;
}

app.post('/api/auth/login', async (c) => {
  const prisma = c.get('prisma');
  try {
    if (await isAuthRateLimited(c, 'login', 30, 60)) {
      return c.json({ error: 'Too many login attempts. Please wait a minute and try again.' }, 429);
    }
    const body = await c.req.json();
    const identifier = body.emailOrPhone || body.email || body.phone;
    const { password } = body;

    if (!identifier || !password) {
      return c.json({ error: 'Email/phone and password are required' }, 400);
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: identifier }, { phone: identifier }]
      },
      include: { stores: true }
    });

    if (!user) {
      return c.json({ error: 'Invalid credentials' }, 401);
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      return c.json({ error: 'Invalid credentials' }, 401);
    }

    const demoUser = isDemoIdentity(user);
    if (demoUser && !isDemoEnvironmentEnabled(c.env)) {
      return c.json({ error: 'Demo accounts are disabled in production', code: 'DEMO_ACCOUNTS_DISABLED' }, 403);
    }

    const storeId = user.stores && user.stores.length > 0 ? user.stores[0].id : undefined;
    const pilotAllowlist = parseCsvList(c.env?.PILOT_USER_IDS);
    const pilotAuthorized = pilotAllowlist.includes(user.id) || (demoUser && isDemoEnvironmentEnabled(c.env));
    const pilotStoreIds = pilotAuthorized && !demoUser ? parseCsvList(c.env?.PILOT_STORE_IDS) : undefined;
    const secret = getSecret(c.env);
    const tokenPayload: Record<string, any> = {
      userId: user.id,
      id: user.id,
      email: user.email,
      role: user.role,
      storeId
    };
    if (demoUser) {
      tokenPayload.isDemoAccount = true;
    }
    if (pilotAuthorized) {
      tokenPayload.pilotAuthorized = true;
      if (pilotStoreIds && pilotStoreIds.length > 0) {
        tokenPayload.pilotStoreIds = pilotStoreIds;
      }
    }
    const token = jwt.sign(tokenPayload, secret, { expiresIn: '7d' });

    return c.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        phone: user.phone,
        storeId,
        stores: user.stores
      },
      token
    });
  } catch (err: any) {
    return c.json({ error: 'Login failed', message: err.message }, 500);
  }
});

// AUTH: Current User
app.get('/api/auth/me', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const authUser = c.get('user')!;

  const user = await prisma.user.findUnique({
    where: { id: authUser.id },
    select: {
      id: true,
      email: true,
      phone: true,
      name: true,
      role: true,
      stores: true
    }
  });

  if (!user) {
    return c.json({ error: 'User not found' }, 404);
  }

  return c.json({ user });
});

// CATEGORIES: List All / Homepage Categories
app.get('/api/categories', async (c) => {
  const prisma = c.get('prisma');
  try {
    const categories = await prisma.productCategory.findMany({
      where: { parentId: null, isActive: true },
      orderBy: { displayOrder: 'asc' },
      include: {
        children: { where: { isActive: true }, orderBy: { displayOrder: 'asc' } },
        _count: { select: { products: true } }
      }
    });
    return c.json({ categories });
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch categories', message: err.message }, 500);
  }
});

app.get('/api/categories/homepage', async (c) => {
  const prisma = c.get('prisma');
  try {
    const categories = await prisma.productCategory.findMany({
      where: { parentId: null, isActive: true, isHomepageVisible: true },
      orderBy: { displayOrder: 'asc' },
      include: {
        children: { where: { isActive: true }, orderBy: { displayOrder: 'asc' } },
        _count: { select: { products: true } }
      }
    });
    return c.json({ categories });
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch homepage categories', message: err.message }, 500);
  }
});

app.get('/api/categories/:slug', async (c) => {
  const prisma = c.get('prisma');
  const slug = c.req.param('slug');
  try {
    const category = await prisma.productCategory.findUnique({
      where: { slug },
      include: {
        parent: true,
        children: { where: { isActive: true }, orderBy: { displayOrder: 'asc' } },
        _count: { select: { products: true } }
      }
    });
    if (!category) return c.json({ error: 'Category not found' }, 404);
    return c.json({ category });
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch category', message: err.message }, 500);
  }
});

app.get('/api/categories/:slug/products', async (c) => {
  const prisma = c.get('prisma');
  const slug = c.req.param('slug');
  const subcategory = c.req.query('subcategory');
  const brand = c.req.query('brand');
  const inStock = c.req.query('inStock');
  const sortBy = c.req.query('sortBy') || 'relevance';
  const scope = (c.req.query('scope') || 'INDORE').toUpperCase();
  const pincode = c.req.query('pincode') || '';

  try {
    const category = await prisma.productCategory.findUnique({
      where: { slug },
      include: { children: { where: { isActive: true }, orderBy: { displayOrder: 'asc' } } }
    });
    if (!category) return c.json({ error: 'Category not found' }, 404);

    let targetIds = [category.id, ...category.children.map((ch) => ch.id)];
    if (subcategory) {
      const matched = category.children.find((ch) => ch.slug === subcategory);
      if (matched) targetIds = [matched.id];
    }

    const optionalUser = getOptionalVerifiedUser(c);
    const envFilter = buildProductEnvironmentFilter(optionalUser);
    const where: any = {
      isAvailable: true,
      ...envFilter,
      OR: subcategory
        ? [{ categoryId: { in: targetIds } }, { subcategoryId: { in: targetIds } }]
        : [
            { categoryId: { in: targetIds } },
            { subcategoryId: { in: targetIds } },
            { category: { contains: category.name } }
          ]
    };

    if (brand && brand !== 'all') where.brand = brand;
    if (inStock === 'true') where.stock = { gt: 0 };

    let orderBy: any = { createdAt: 'desc' };
    if (sortBy === 'price_asc') orderBy = { pricePaise: 'asc' };
    if (sortBy === 'price_desc') orderBy = { pricePaise: 'desc' };

    const products = await prisma.product.findMany({
      where,
      orderBy,
      include: {
        store: {
          select: { id: true, name: true, slug: true, category: true, addressLine: true, city: true, isOpen: true }
        }
      },
      take: 50
    });

    const enrichedProducts = products.map((p: any) => ({
      ...p,
      shippingScope: 'INDORE_ONLY',
      estimatedDelivery: '15-20 min'
    }));

    const allBrands = Array.from(new Set(products.map((p) => p.brand).filter(Boolean)));

    return c.json({
      category,
      scope,
      subcategories: category.children,
      products: enrichedProducts,
      filters: { brands: allBrands }
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch category products', message: err.message }, 500);
  }
});

// CUSTOMER: Stores List
app.get('/api/customer/stores', async (c) => {
  const prisma = c.get('prisma');
  const category = c.req.query('category');
  const search = c.req.query('search');
  const latStr = c.req.query('lat');
  const lngStr = c.req.query('lng');
  const city = (c.req.query('city') || '').trim();
  const pincode = (c.req.query('pincode') || '').trim();

  const lat = parseFloat(latStr || '');
  const lng = parseFloat(lngStr || '');
  const hasCoords = !isNaN(lat) && !isNaN(lng);

  try {
    const where: any = { isOpen: true };
    if (category && category !== 'all') {
      where.category = { contains: category };
    }
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } }
      ];
    }

    const stores = await prisma.store.findMany({
      where,
      include: {
        products: {
          take: 250,
          where: { isAvailable: true }
        }
      },
      take: 50
    });

    const evaluatedStores = stores.map((s: any) => {
      let distanceKm: number | undefined;
      let isServiceable = true;
      let deliveryEta = '15-20 min';

      if (hasCoords) {
        distanceKm = GeospatialEngine.calculateDistanceKm(
          { latitude: s.latitude, longitude: s.longitude },
          { latitude: lat, longitude: lng }
        );
        isServiceable = distanceKm <= (s.serviceRadiusKm || 3.0);
        if (isServiceable) {
          deliveryEta = distanceKm <= 1.2 ? '15-20 min' : distanceKm <= 2.5 ? '20-30 min' : '25-35 min';
        } else {
          deliveryEta = `${distanceKm.toFixed(1)} km away (Out of delivery zone)`;
        }
      } else if (city && s.city && s.city.toLowerCase() !== city.toLowerCase()) {
        isServiceable = false;
        deliveryEta = `Store in ${s.city}`;
      }

      return {
        ...s,
        distanceKm,
        isServiceable,
        deliveryEta
      };
    });

    // Sort by serviceability first, then by closest distance
    evaluatedStores.sort((a: any, b: any) => {
      if (a.isServiceable && !b.isServiceable) return -1;
      if (!a.isServiceable && b.isServiceable) return 1;
      if (a.distanceKm !== undefined && b.distanceKm !== undefined) {
        return a.distanceKm - b.distanceKm;
      }
      return 0;
    });

    return c.json({
      stores: evaluatedStores,
      serviceableCount: evaluatedStores.filter((s: any) => s.isServiceable).length,
      totalCount: evaluatedStores.length,
      customerCoords: hasCoords ? { latitude: lat, longitude: lng } : null
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch stores', message: err.message }, 500);
  }
});

// CUSTOMER: Store Detail
app.get('/api/customer/stores/:id', async (c) => {
  const prisma = c.get('prisma');
  const id = c.req.param('id');
  const optionalUser = getOptionalVerifiedUser(c);
  const envFilter = buildProductEnvironmentFilter(optionalUser);

  try {
    const store = await prisma.store.findUnique({
      where: { id },
      include: {
        products: {
          where: { isAvailable: true, ...envFilter }
        }
      }
    });

    if (!store) {
      return c.json({ error: 'Store not found' }, 404);
    }

    return c.json({ store });
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch store', message: err.message }, 500);
  }
});

// CUSTOMER: Products List
app.get('/api/customer/products', async (c) => {
  const prisma = c.get('prisma');
  const storeId = c.req.query('storeId');
  const category = c.req.query('category');
  const search = c.req.query('search');
  const optionalUser = getOptionalVerifiedUser(c);
  const envFilter = buildProductEnvironmentFilter(optionalUser);

  try {
    const where: any = { isAvailable: true, ...envFilter };
    if (storeId) where.storeId = storeId;
    if (category && category !== 'all') {
      where.category = { contains: category };
    }
    if (search) {
      where.AND = [
        ...(Array.isArray(where.AND) ? where.AND : []),
        {
          OR: [
            { name: { contains: search } },
            { description: { contains: search } },
            { brand: { contains: search } }
          ]
        }
      ];
    }

    const products = await prisma.product.findMany({
      where,
      take: 50,
      orderBy: { createdAt: 'desc' }
    });

    return c.json({ products });
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch products', message: err.message }, 500);
  }
});

// CUSTOMER: Product Detail
app.get('/api/customer/products/:id', async (c) => {
  const prisma = c.get('prisma');
  const id = c.req.param('id');
  const optionalUser = getOptionalVerifiedUser(c);

  try {
    const product = await prisma.product.findUnique({
      where: { id }
    });

    if (!product || !canAccessDemoProduct(optionalUser, product)) {
      return c.json({ error: 'Product not found' }, 404);
    }

    return c.json({ product });
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch product', message: err.message }, 500);
  }
});

// CUSTOMER: Get Active Cart
app.get('/api/customer/cart', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  const MIN_MOV_PAISE = 19900;

  try {
    let cart = await prisma.cart.findFirst({
      where: { userId: user.id },
      include: {
        store: true,
        items: {
          include: {
            product: {
              include: { store: true }
            }
          }
        }
      }
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId: user.id },
        include: {
          store: true,
          items: {
            include: {
              product: {
                include: { store: true }
              }
            }
          }
        }
      });
    }

    const visibleItems = (cart.items || []).filter((item: any) => canAccessDemoProduct(user, item.product));
    const filteredCart = { ...cart, items: visibleItems };
    const subtotalPaise = visibleItems.reduce((sum: number, item: any) => sum + item.unitPricePaise * item.quantity, 0);
    const shortfallPaise = Math.max(0, MIN_MOV_PAISE - subtotalPaise);
    const meetsMinimumOrderValue = subtotalPaise >= MIN_MOV_PAISE;

    return c.json({
      cart: filteredCart,
      subtotalPaise,
      minimumOrderValuePaise: MIN_MOV_PAISE,
      meetsMinimumOrderValue,
      shortfallPaise
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch cart', message: err.message }, 500);
  }
});

// CUSTOMER: Add or Update Cart Item
app.post('/api/customer/cart/items', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;

  try {
    const body = await c.req.json();
    const { storeId, productId, quantity } = body;
    if (!productId || typeof quantity !== 'number' || quantity < 0) {
      return c.json({ error: 'Invalid cart item payload' }, 400);
    }

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      return c.json({ error: 'Product not found' }, 404);
    }
    if (!canAccessDemoProduct(user, product)) {
      return c.json({ error: 'Demo/pilot product is restricted', code: 'DEMO_PRODUCT_RESTRICTED' }, 403);
    }
    if (product.isAvailable === false && quantity > 0) {
      return c.json({ error: 'Product is currently unavailable' }, 400);
    }

    const resolvedStoreId = storeId || product.storeId;

    let cart = await prisma.cart.findFirst({ where: { userId: user.id } });
    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId: user.id, storeId: resolvedStoreId }
      });
    } else if (!cart.storeId && quantity > 0) {
      await prisma.cart.update({
        where: { id: cart.id },
        data: { storeId: resolvedStoreId }
      });
    }

    const existingItem = await prisma.cartItem.findFirst({
      where: { cartId: cart.id, productId }
    });

    if (quantity === 0) {
      if (existingItem) {
        await prisma.cartItem.delete({ where: { id: existingItem.id } });
      }
      const remainingCount = await prisma.cartItem.count({ where: { cartId: cart.id } });
      if (remainingCount === 0) {
        await prisma.cart.update({ where: { id: cart.id }, data: { storeId: null } });
      }
    } else if (existingItem) {
      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity, unitPricePaise: product.pricePaise }
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId,
          quantity,
          unitPricePaise: product.pricePaise
        }
      });
    }

    const updatedCart = await prisma.cart.findUnique({
      where: { id: cart.id },
      include: {
        store: true,
        items: {
          include: {
            product: { include: { store: true } }
          }
        }
      }
    });

    return c.json({ message: 'Cart updated', cart: updatedCart });
  } catch (err: any) {
    return c.json({ error: 'Failed to update cart', message: err.message }, 500);
  }
});

// CUSTOMER: Remove Cart Item
app.delete('/api/customer/cart/items/:itemId', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const itemId = c.req.param('itemId');

  try {
    await prisma.cartItem.delete({ where: { id: itemId } });
    return c.json({ message: 'Item removed from cart' });
  } catch (err: any) {
    return c.json({ error: 'Failed to remove cart item', message: err.message }, 500);
  }
});

// CUSTOMER: Clear Cart
app.delete('/api/customer/cart', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;

  try {
    const cart = await prisma.cart.findFirst({ where: { userId: user.id } });
    if (cart) {
      await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
      await prisma.cart.update({ where: { id: cart.id }, data: { storeId: null } });
    }
    return c.json({ message: 'Cart cleared' });
  } catch (err: any) {
    return c.json({ error: 'Failed to clear cart', message: err.message }, 500);
  }
});

// LOCATION: Popular Localities Across Indian Hubs
app.get('/api/location/localities', (c) => {
  const localities = DynamicLocationEngine.getCuratedPopularLocalities();
  return c.json({ localities });
});

// LOCATION: Verify Indore PIN Code & Local Hyperlocal Serviceability
app.get('/api/location/pincode/:pin', async (c) => {
  const prisma = c.get('prisma');
  const pin = (c.req.param('pin') || '').trim();
  if (!/^[1-9][0-9]{5}$/.test(pin)) {
    return c.json({ error: 'Please enter a valid 6-digit Indian PIN code' }, 400);
  }

  // Check if any registered store in Everything Local is in this PIN code or if it's an Indore PIN
  let localStoreCount = 0;
  let isLocalServiceable = false;
  try {
    const matchingStores = await prisma.store.findMany({
      where: { pincode: pin, isOpen: true, isVerified: true }
    });
    localStoreCount = matchingStores.length;
    isLocalServiceable = localStoreCount > 0;
  } catch (err) {
    console.warn('Could not query stores for pincode:', err);
  }

  const isIndorePin = pin.startsWith('452') || pin.startsWith('453') || isLocalServiceable;

  return c.json({
    pincode: pin,
    isServiceable: isIndorePin,
    isLocalHyperlocal: isIndorePin,
    localStoreCount,
    state: 'Madhya Pradesh',
    hub: 'Indore Central Hub',
    estimatedDeliveryText: isIndorePin ? '15-20 min' : 'Outside Indore hyperlocal delivery zone',
    isIndoreLocal: isIndorePin
  });
});

// LOCATION: Search Localities / Roads / Cities / PINs Across India
app.get('/api/location/search', async (c) => {
  const q = (c.req.query('q') || '').trim();
  const results = await DynamicLocationEngine.searchAddresses(q);
  return c.json({ results });
});

// LOCATION: Reverse Geocode GPS Coordinates (All-India Dynamic Resolution)
app.get('/api/location/reverse', async (c) => {
  const prisma = c.get('prisma');
  const lat = parseFloat(c.req.query('lat') || '');
  const lng = parseFloat(c.req.query('lng') || '');
  if (isNaN(lat) || isNaN(lng)) {
    return c.json({ error: 'Valid latitude and longitude required' }, 400);
  }

  const address = await DynamicLocationEngine.reverseGeocode({ latitude: lat, longitude: lng });

  // Evaluate real merchant coverage for this reverse-geocoded location
  let isServiceable = false;
  let serviceableStoreCount = 0;
  let nearestStoreDistanceKm = 0;
  let deliveryEta = 'Expanding to this area soon';

  if (address.isInsideIndia) {
    try {
      const stores = await prisma.store.findMany({ where: { isOpen: true, isVerified: true } });
      const distances = stores.map((s: any) => ({
        store: s,
        distanceKm: GeospatialEngine.calculateDistanceKm(
          { latitude: s.latitude, longitude: s.longitude },
          { latitude: lat, longitude: lng }
        )
      }));
      const serviceable = distances.filter((d: any) => d.distanceKm <= (d.store.serviceRadiusKm || 3.0));
      serviceableStoreCount = serviceable.length;
      isServiceable = serviceableStoreCount > 0;
      if (distances.length > 0) {
        nearestStoreDistanceKm = Math.min(...distances.map((d: any) => d.distanceKm));
      }
      if (isServiceable) {
        const nearest = Math.min(...serviceable.map((d: any) => d.distanceKm));
        deliveryEta = nearest <= 1.2 ? '15-20 min' : nearest <= 2.5 ? '20-30 min' : '25-35 min';
      }
    } catch (dbErr) {
      console.warn('Could not query stores for reverse geocode serviceability:', dbErr);
    }
  }

  address.isServiceable = isServiceable;
  address.serviceableStoreCount = serviceableStoreCount;
  address.nearestStoreDistanceKm = nearestStoreDistanceKm;
  address.deliveryEta = deliveryEta;

  return c.json({ address });
});

// LOCATION: Evaluate Store Serviceability
app.get('/api/location/serviceability', async (c) => {
  const prisma = c.get('prisma');
  const lat = parseFloat(c.req.query('lat') || '');
  const lng = parseFloat(c.req.query('lng') || '');
  if (isNaN(lat) || isNaN(lng)) {
    return c.json({ error: 'Valid latitude and longitude required' }, 400);
  }
  try {
    const customerCoord = { latitude: lat, longitude: lng };
    const stores = await prisma.store.findMany({ where: { isOpen: true, isVerified: true } });
    const evaluatedStores = stores.map((s: any) => {
      const serv = GeospatialEngine.evaluateServiceability(
        { latitude: s.latitude, longitude: s.longitude },
        customerCoord,
        s.serviceRadiusKm
      );
      let estimatedTime = 'Store Pickup Only';
      if (serv.isServiceable) {
        estimatedTime = serv.distanceKm <= 1.2 ? '15-20 min' : serv.distanceKm <= 2.5 ? '20-30 min' : '25-35 min';
      }
      return {
        storeId: s.id,
        storeName: s.name,
        category: s.category,
        distanceKm: serv.distanceKm,
        isDeliveryServiceable: serv.isServiceable,
        isPickupAvailable: serv.isPickupAvailable,
        serviceRadiusKm: s.serviceRadiusKm,
        estimatedTime
      };
    });
    const serviceableStores = evaluatedStores.filter((s: any) => s.isDeliveryServiceable);
    const minDistance = evaluatedStores.length > 0 ? Math.min(...evaluatedStores.map((s: any) => s.distanceKm)) : 0;
    let overallEta = 'Expanding to this area soon';
    if (serviceableStores.length > 0) {
      const nearest = Math.min(...serviceableStores.map((s: any) => s.distanceKm));
      overallEta = nearest <= 1.2 ? '15-20 min' : nearest <= 2.5 ? '20-30 min' : '25-35 min';
    }
    return c.json({
      customerLocation: customerCoord,
      isAnyStoreServiceable: serviceableStores.length > 0,
      serviceableStoreCount: serviceableStores.length,
      totalStoreCount: stores.length,
      nearestStoreDistanceKm: minDistance,
      deliveryEta: overallEta,
      stores: evaluatedStores
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to evaluate serviceability', message: err.message }, 500);
  }
});

// LOCATION: Revalidate Cart Items When Location Changes (Cart Safety)
app.post('/api/location/validate-cart', async (c) => {
  const prisma = c.get('prisma');
  try {
    const body = await c.req.json().catch(() => ({}));
    const { items = [], lat, lng, city = '' } = body;

    const latNum = parseFloat(lat);
    const lngNum = parseFloat(lng);
    const hasCoords = !isNaN(latNum) && !isNaN(lngNum);

    const storeIds: string[] = Array.from(new Set(items.map((it: any) => String(it.storeId || '')).filter(Boolean)));
    const stores = await prisma.store.findMany({
      where: { id: { in: storeIds } }
    });
    const storeMap = new Map(stores.map((s: any) => [s.id, s]));

    const unserviceableItems: Array<{ productId: string; storeId: string; storeName: string; reason: string }> = [];

    for (const item of items) {
      const store: any = storeMap.get(item.storeId);
      if (!store) {
        unserviceableItems.push({
          productId: item.productId,
          storeId: item.storeId,
          storeName: 'Unknown Store',
          reason: 'Store is no longer active'
        });
        continue;
      }

      if (hasCoords) {
        const distKm = GeospatialEngine.calculateDistanceKm(
          { latitude: store.latitude, longitude: store.longitude },
          { latitude: latNum, longitude: lngNum }
        );
        if (distKm > (store.serviceRadiusKm || 3.0)) {
          unserviceableItems.push({
            productId: item.productId,
            storeId: store.id,
            storeName: store.name,
            reason: `Store ${store.name} is ${distKm.toFixed(1)} km away (exceeds delivery radius of ${store.serviceRadiusKm || 3} km)`
          });
        }
      } else if (city && store.city && store.city.toLowerCase() !== city.toLowerCase()) {
        unserviceableItems.push({
          productId: item.productId,
          storeId: store.id,
          storeName: store.name,
          reason: `Store ${store.name} only delivers locally in ${store.city}`
        });
      }
    }

    return c.json({
      isAllServiceable: unserviceableItems.length === 0,
      unserviceableCount: unserviceableItems.length,
      unserviceableItems,
      message: unserviceableItems.length > 0
        ? `${unserviceableItems.length} item(s) cannot be delivered to your selected location, but remain saved in your cart.`
        : 'All cart items are deliverable to this location.'
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to validate cart location', message: err.message }, 500);
  }
});

// CUSTOMER: Saved Addresses
app.get('/api/customer/addresses', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  try {
    const addresses = await prisma.customerAddress.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }]
    });
    return c.json({ addresses });
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch saved addresses', message: err.message }, 500);
  }
});

app.post('/api/customer/addresses', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  try {
    const body = await c.req.json();
    if (!body.addressLine || String(body.addressLine).trim().length < 3) {
      return c.json({ error: 'Address line must be at least 3 characters' }, 400);
    }
    if (body.isDefault) {
      await prisma.customerAddress.updateMany({
        where: { userId: user.id, isDefault: true },
        data: { isDefault: false }
      });
    }
    const address = await prisma.customerAddress.create({
      data: {
        userId: user.id,
        label: body.label || 'Home',
        addressLine: String(body.addressLine).trim(),
        landmark: body.landmark || null,
        city: body.city || 'Indore',
        pincode: String(body.pincode || '452001').slice(0, 6),
        latitude: Number(body.latitude || 22.7244),
        longitude: Number(body.longitude || 75.8839),
        isDefault: Boolean(body.isDefault)
      }
    });
    return c.json({ address }, 201);
  } catch (err: any) {
    return c.json({ error: 'Failed to save address', message: err.message }, 400);
  }
});

app.put('/api/customer/addresses/:id/default', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  const id = c.req.param('id');
  try {
    const exists = await prisma.customerAddress.findFirst({ where: { id, userId: user.id } });
    if (!exists) return c.json({ error: 'Address not found' }, 404);
    await prisma.customerAddress.updateMany({ where: { userId: user.id, isDefault: true }, data: { isDefault: false } });
    await prisma.customerAddress.update({ where: { id }, data: { isDefault: true } });
    return c.json({ message: 'Default address updated' });
  } catch (err: any) {
    return c.json({ error: 'Failed to set default address', message: err.message }, 500);
  }
});

app.put('/api/customer/addresses/:id', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  const id = c.req.param('id');
  try {
    const exists = await prisma.customerAddress.findFirst({ where: { id, userId: user.id } });
    if (!exists) return c.json({ error: 'Address not found' }, 404);
    const body = await c.req.json();
    if (body.addressLine !== undefined && String(body.addressLine).trim().length < 3) {
      return c.json({ error: 'Address line must be at least 3 characters' }, 400);
    }
    if (body.isDefault) {
      await prisma.customerAddress.updateMany({ where: { userId: user.id, isDefault: true }, data: { isDefault: false } });
    }
    const updated = await prisma.customerAddress.update({
      where: { id },
      data: {
        label: body.label !== undefined ? String(body.label).trim() : exists.label,
        addressLine: body.addressLine !== undefined ? String(body.addressLine).trim() : exists.addressLine,
        landmark: body.landmark !== undefined ? (body.landmark ? String(body.landmark).trim() : null) : exists.landmark,
        city: body.city !== undefined ? String(body.city).trim() : exists.city,
        pincode: body.pincode !== undefined ? String(body.pincode).trim().slice(0, 6) : exists.pincode,
        latitude: body.latitude !== undefined ? Number(body.latitude) : exists.latitude,
        longitude: body.longitude !== undefined ? Number(body.longitude) : exists.longitude,
        isDefault: body.isDefault !== undefined ? Boolean(body.isDefault) : exists.isDefault,
      },
    });
    return c.json({ address: updated });
  } catch (err: any) {
    return c.json({ error: 'Failed to update address', message: err.message }, 400);
  }
});

app.put('/api/customer/profile', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  try {
    const body = await c.req.json();
    const name = body.name !== undefined ? String(body.name).trim() : undefined;
    const phone = body.phone !== undefined ? String(body.phone).trim() : undefined;
    if (name !== undefined && name.length < 2) {
      return c.json({ error: 'Name must be at least 2 characters' }, 400);
    }
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(phone !== undefined ? { phone } : {}),
      },
      select: { id: true, email: true, phone: true, name: true, role: true },
    });
    return c.json({ user: updated });
  } catch (err: any) {
    return c.json({ error: 'Failed to update profile', message: err.message }, 400);
  }
});

app.delete('/api/customer/addresses/:id', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  const id = c.req.param('id');
  try {
    const exists = await prisma.customerAddress.findFirst({ where: { id, userId: user.id } });
    if (!exists) return c.json({ error: 'Address not found' }, 404);
    await prisma.customerAddress.delete({ where: { id } });
    return c.json({ message: 'Address removed successfully' });
  } catch (err: any) {
    return c.json({ error: 'Failed to delete address', message: err.message }, 500);
  }
});

// CUSTOMER: Server-side preferences persistence (wishlist, recentlyViewed, notifications)
const memoryPreferencesStore = new Map<string, string>();

app.get('/api/customer/preferences', authMiddleware, async (c) => {
  const user = c.get('user')!;
  const key = `cust_prefs:${user.id}`;
  try {
    let raw: string | null = null;
    if (c.env?.CACHE_KV?.get) {
      raw = await c.env.CACHE_KV.get(key);
    } else {
      raw = memoryPreferencesStore.get(key) ?? null;
    }
    const parsed = raw ? JSON.parse(raw) : {};
    return c.json({
      wishlistProducts: Array.isArray(parsed.wishlistProducts) ? parsed.wishlistProducts : [],
      recentlyViewed: Array.isArray(parsed.recentlyViewed) ? parsed.recentlyViewed : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      appearance: ['light', 'dark', 'system'].includes(parsed.appearance) ? parsed.appearance : 'light',
      notificationPrefs: parsed.notificationPrefs || {
        orderUpdates: true,
        deliveryUpdates: true,
        paymentUpdates: true,
        offersPromotions: true,
        wishlistAlerts: true,
        announcements: true,
      },
      gstDetails: parsed.gstDetails || null,
      contentPrefs: parsed.contentPrefs || { personalizedRecommendations: true, vegOnlyFilter: false },
      recentSearches: Array.isArray(parsed.recentSearches) ? parsed.recentSearches : [],
      updatedAt: parsed.updatedAt || null,
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to load preferences', message: err.message }, 500);
  }
});

app.put('/api/customer/preferences', authMiddleware, async (c) => {
  const user = c.get('user')!;
  const key = `cust_prefs:${user.id}`;
  try {
    const body = await c.req.json();
    let prev: any = {};
    try {
      const existingRaw = c.env?.CACHE_KV?.get ? await c.env.CACHE_KV.get(key) : (memoryPreferencesStore.get(key) ?? null);
      if (existingRaw) prev = JSON.parse(existingRaw);
    } catch {}
    const payload = {
      wishlistProducts: Array.isArray(body.wishlistProducts) ? body.wishlistProducts.slice(0, 50) : (prev.wishlistProducts || []),
      recentlyViewed: Array.isArray(body.recentlyViewed) ? body.recentlyViewed.slice(0, 20) : (prev.recentlyViewed || []),
      notifications: Array.isArray(body.notifications) ? body.notifications.slice(0, 30) : (prev.notifications || []),
      appearance: ['light', 'dark', 'system'].includes(body.appearance) ? body.appearance : (prev.appearance || 'light'),
      notificationPrefs: body.notificationPrefs ?? prev.notificationPrefs ?? {
        orderUpdates: true,
        deliveryUpdates: true,
        paymentUpdates: true,
        offersPromotions: true,
        wishlistAlerts: true,
        announcements: true,
      },
      gstDetails: body.gstDetails !== undefined ? body.gstDetails : (prev.gstDetails ?? null),
      contentPrefs: body.contentPrefs ?? prev.contentPrefs ?? { personalizedRecommendations: true, vegOnlyFilter: false },
      recentSearches: Array.isArray(body.recentSearches) ? body.recentSearches.slice(0, 10) : (prev.recentSearches || []),
      updatedAt: new Date().toISOString(),
    };
    const serialized = JSON.stringify(payload);
    if (c.env?.CACHE_KV?.put) {
      await c.env.CACHE_KV.put(key, serialized);
    } else {
      memoryPreferencesStore.set(key, serialized);
    }
    return c.json({ success: true, ...payload });
  } catch (err: any) {
    return c.json({ error: 'Failed to save preferences', message: err.message }, 500);
  }
});

// CUSTOMER: Available coupons & rewards (read-only from D1 Coupon table if present; never fabricates cash)
app.get('/api/customer/rewards', authMiddleware, async (c) => {
  try {
    let coupons: any[] = [];
    if (c.env?.DB?.prepare) {
      const res = await c.env.DB.prepare(
        `SELECT id, code, discountType, discountValue, minOrderPaise, maxDiscountPaise, expiresAt FROM Coupon WHERE isActive = 1 ORDER BY createdAt DESC LIMIT 20`
      ).all().catch(() => ({ results: [] }));
      coupons = res?.results || [];
    }
    return c.json({
      coupons,
      rewards: [],
      walletEnabled: false,
      walletBalancePaise: 0,
      walletNotice: 'EveryBazar Money wallet is pending PSP/PPI compliance activation. COD and verified order checkout remain active.',
    });
  } catch (err: any) {
    return c.json({ coupons: [], rewards: [], walletEnabled: false, walletBalancePaise: 0 });
  }
});

// CUSTOMER: Support tickets (authenticated, per-user isolated)
const memorySupportTickets = new Map<string, string>();

app.get('/api/customer/support-tickets', authMiddleware, async (c) => {
  const user = c.get('user')!;
  const key = `cust_tickets:${user.id}`;
  try {
    const raw = c.env?.CACHE_KV?.get ? await c.env.CACHE_KV.get(key) : (memorySupportTickets.get(key) ?? null);
    const tickets = raw ? JSON.parse(raw) : [];
    return c.json({ tickets: Array.isArray(tickets) ? tickets : [] });
  } catch {
    return c.json({ tickets: [] });
  }
});

app.post('/api/customer/support-tickets', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  const key = `cust_tickets:${user.id}`;
  try {
    const body = await c.req.json();
    const category = String(body.category || 'GENERAL').trim();
    const subject = String(body.subject || '').trim();
    const message = String(body.message || '').trim();
    const orderId = body.orderId ? String(body.orderId).trim() : null;
    if (message.length < 5) {
      return c.json({ error: 'Please describe your issue (at least 5 characters).' }, 400);
    }
    if (orderId) {
      const ownsOrder = await prisma.parentOrder.findFirst({ where: { id: orderId, customerId: user.id } });
      if (!ownsOrder) {
        return c.json({ error: 'Order not found for this account' }, 404);
      }
    }
    const raw = c.env?.CACHE_KV?.get ? await c.env.CACHE_KV.get(key) : (memorySupportTickets.get(key) ?? null);
    const list: any[] = raw ? JSON.parse(raw) : [];
    const ticket = {
      id: `TKT-${Date.now().toString().slice(-6)}`,
      userId: user.id,
      orderId,
      category,
      subject: subject || `${category} Support`,
      message,
      status: 'OPEN',
      createdAt: new Date().toISOString(),
    };
    const updated = [ticket, ...list].slice(0, 30);
    const serialized = JSON.stringify(updated);
    if (c.env?.CACHE_KV?.put) {
      await c.env.CACHE_KV.put(key, serialized);
    } else {
      memorySupportTickets.set(key, serialized);
    }
    return c.json({ ticket }, 201);
  } catch (err: any) {
    return c.json({ error: 'Failed to submit support ticket', message: err.message }, 500);
  }
});

// CUSTOMER: 4-Tier Delivery Priority Quote
app.post('/api/customer/delivery/quote', async (c) => {
  const prisma = c.get('prisma');
  try {
    const body = await c.req.json();
    const storeIds: string[] = body.storeIds || body.merchantIds || [];
    if (!Array.isArray(storeIds) || storeIds.length === 0) {
      return c.json({ error: 'storeIds array is required' }, 400);
    }
    const custLat = Number(body.customerLat || GeospatialEngine.INDORE_LANDMARKS.PALASIA.latitude);
    const custLng = Number(body.customerLng || GeospatialEngine.INDORE_LANDMARKS.PALASIA.longitude);
    const stores = await prisma.store.findMany({ where: { id: { in: storeIds } } });
    const maxDistKm = stores.length > 0
      ? Math.max(...stores.map((s: any) => GeospatialEngine.calculateDistanceKm({ latitude: s.latitude, longitude: s.longitude }, { latitude: custLat, longitude: custLng })))
      : 1.5;

    // Multi-store stop surcharge: ₹15 per extra store stop
    const extraStops = Math.max(0, storeIds.length - 1);
    const extraPickupStopPaise = extraStops * 1500;
    const distFee = Math.round(Math.max(0, maxDistKm - 1.5) * 600);

    // Canonical Delivery Priority Tiers with verified numeric pricing
    const tiers = [
      {
        tier: 'EXPRESS_20',
        tierCode: 'EXPRESS_20',
        tierName: 'Express 15-20 Min',
        label: '15-20 Min Express',
        displayName: '15-20 Min Express',
        etaMinutes: '15-20 min',
        promisedMinutes: 20,
        feasible: maxDistKm <= 3.0 && storeIds.length <= 2,
        unfeasibleReason: 'Max 2 stores / 3km radius',
        baseFee: 4900, // ₹49.00
        maxRadiusKm: 3.0
      },
      {
        tier: 'PRIORITY_40',
        tierCode: 'PRIORITY_40',
        tierName: '30-40 Min Priority',
        label: '30-40 Min Priority',
        displayName: '30-40 Min Priority',
        etaMinutes: '30-40 min',
        promisedMinutes: 40,
        feasible: maxDistKm <= 4.5,
        unfeasibleReason: 'Exceeds 4.5km direct SLA',
        baseFee: 3500, // ₹35.00
        maxRadiusKm: 4.5
      },
      {
        tier: 'STANDARD_60',
        tierCode: 'STANDARD_60',
        tierName: 'Standard 45-60 Min',
        label: '45-60 Min Standard',
        displayName: '45-60 Min Standard',
        etaMinutes: '45-60 min',
        promisedMinutes: 60,
        feasible: maxDistKm <= 6.0,
        unfeasibleReason: 'Exceeds 6.0km service radius',
        baseFee: 2500, // ₹25.00 (Configured Standard Delivery Price)
        maxRadiusKm: 6.0
      },
      {
        tier: 'SCHEDULED_120',
        tierCode: 'SCHEDULED_120',
        tierName: '2 Hours Eco Slotted',
        label: '2 Hours Eco Slotted',
        displayName: '2 Hours Eco Slotted',
        etaMinutes: '1-2 hours',
        promisedMinutes: 120,
        feasible: true,
        unfeasibleReason: undefined,
        baseFee: 1500, // ₹15.00 (Eco)
        maxRadiusKm: 10.0
      }
    ];

    const quotes = tiers.map((t) => {
      const totalDeliveryPaise = t.baseFee + distFee + extraPickupStopPaise;
      return {
        ...t,
        isServiceable: t.feasible,
        unserviceableReason: t.unfeasibleReason,
        pricing: {
          basePaise: t.baseFee,
          baseFeePaise: t.baseFee,
          baseDeliveryPaise: t.baseFee,
          distancePaise: distFee,
          distanceFeePaise: distFee,
          distanceChargePaise: distFee,
          extraPickupStopPaise,
          additionalPickupChargePaise: extraPickupStopPaise,
          prioritySurchargePaise: 0,
          weightSurchargePaise: 0,
          peakMultiplier: 1.0,
          maxRadiusKm: t.maxRadiusKm,
          totalDeliveryFeePaise: totalDeliveryPaise,
          totalDeliveryPaise
        }
      };
    });

    return c.json({ quotes });
  } catch (err: any) {
    return c.json({ error: 'Failed to calculate delivery quote', message: err.message }, 500);
  }
});

// CUSTOMER: Multi-Store Unified Checkout Session Initialization
app.post('/api/customer/orders/multi-store', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;

  try {
    const body = await c.req.json();
    const {
      deliveryPriorityTier = 'STANDARD_60',
      customerLat,
      customerLng,
      deliveryAddress = 'Vijay Nagar, Indore',
      paymentMethod = 'ONLINE',
      idempotencyKey
    } = body;

    // 1. Check idempotency if key provided
    if (idempotencyKey) {
      const existing = await prisma.parentOrder.findUnique({
        where: { orderNumber: idempotencyKey },
        include: {
          childOrders: {
            include: { items: true, store: true }
          }
        }
      }).catch(() => null);
      if (existing) {
        return c.json({
          success: true,
          message: 'Checkout session retrieved',
          checkoutSessionId: existing.id,
          order: existing,
          parentOrder: existing,
          childOrders: existing.childOrders
        });
      }
    }

    // 2. Fetch customer's active cart with products and stores
    const cart = await prisma.cart.findFirst({
      where: { userId: user.id },
      include: {
        items: {
          include: {
            product: { include: { store: true } }
          }
        }
      }
    });

    if (!cart || !cart.items || cart.items.length === 0) {
      return c.json({ error: 'Cannot checkout an empty cart. Please add items to your basket.' }, 400);
    }

    // 3. Fail-fast product availability, store status, 3 km radius serviceability & stock validation
    const hasCustCoords = customerLat !== undefined && customerLng !== undefined && customerLat !== null && customerLng !== null;
    const latNum = hasCustCoords ? Number(customerLat) : NaN;
    const lngNum = hasCustCoords ? Number(customerLng) : NaN;
    if (hasCustCoords && (isNaN(latNum) || isNaN(lngNum))) {
      return c.json({ error: 'Invalid delivery coordinates.' }, 400);
    }

    for (const item of cart.items) {
      if (!canAccessDemoProduct(user, item.product)) {
        return c.json({
          error: `Product "${item.product.name}" is a restricted demo/pilot item.`,
          code: 'DEMO_PRODUCT_RESTRICTED'
        }, 403);
      }
      if (item.product.isAvailable === false) {
        return c.json({
          error: `Product "${item.product.name}" is currently unavailable.`
        }, 400);
      }
      if (item.product.store && item.product.store.isVerified === false) {
        return c.json({
          error: `Store "${item.product.store.name}" is not verified or is currently inactive.`
        }, 400);
      }
      if (hasCustCoords && item.product.store && item.product.store.latitude != null && item.product.store.longitude != null) {
        const radiusKm = item.product.store.serviceRadiusKm || 3.0;
        const distKm = GeospatialEngine.calculateDistanceKm(
          { latitude: item.product.store.latitude, longitude: item.product.store.longitude },
          { latitude: latNum, longitude: lngNum }
        );
        if (distKm > radiusKm) {
          return c.json({
            error: `Selected delivery location is outside "${item.product.store.name}" ${radiusKm} km serviceability radius (${distKm.toFixed(1)} km away).`
          }, 400);
        }
      }
      if (item.product.stock !== undefined && item.product.stock !== null && item.product.stock < item.quantity) {
        return c.json({
          error: `Insufficient stock for "${item.product.name}". Only ${item.product.stock} available (you requested ${item.quantity}).`
        }, 400);
      }
    }

    // 4. Calculate items subtotal and group by store
    let itemsSubtotalPaise = 0;
    const storeMap = new Map<string, typeof cart.items>();

    for (const item of cart.items) {
      const price = item.product.pricePaise;
      itemsSubtotalPaise += price * item.quantity;
      const sId = item.product.storeId || cart.storeId || 'default-store';
      const list = storeMap.get(sId) || [];
      list.push(item);
      storeMap.set(sId, list);
    }

    // 5. Minimum Order Value check (₹199)
    if (itemsSubtotalPaise < 19900) {
      const shortfallRs = ((19900 - itemsSubtotalPaise) / 100).toFixed(2);
      return c.json({
        error: `Minimum order value for Indore delivery is ₹199.00. Please add ₹${shortfallRs} more to proceed.`
      }, 400);
    }

    // 6. Delivery priority tier pricing
    const tierPricingMap: Record<string, { baseFee: number; eta: number }> = {
      EXPRESS_20: { baseFee: 4900, eta: 20 },
      PRIORITY_40: { baseFee: 3500, eta: 40 },
      STANDARD_60: { baseFee: 2500, eta: 60 },
      SCHEDULED_120: { baseFee: 1500, eta: 120 }
    };

    const chosenTier = tierPricingMap[deliveryPriorityTier] || tierPricingMap.STANDARD_60;
    const storeIds = Array.from(storeMap.keys());
    const extraStops = Math.max(0, storeIds.length - 1);
    const multiStoreSurchargePaise = extraStops * 1500;

    const totalDeliveryFeePaise = chosenTier.baseFee + multiStoreSurchargePaise;
    const totalPaidPaise = itemsSubtotalPaise + totalDeliveryFeePaise;

    const parentOrderNumber = idempotencyKey || `EL-ORD-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    // 7. Sequential DB creation with concurrent-idempotency race protection
    let parentOrder: any;
    try {
      parentOrder = await prisma.parentOrder.create({
        data: {
          orderNumber: parentOrderNumber,
          customerId: user.id,
          status: 'PENDING_PAYMENT',
          paymentStatus: 'PENDING',
          paymentMethod,
          deliveryTier: deliveryPriorityTier,
          deliveryAddress: deliveryAddress || 'Vijay Nagar, Indore',
          deliveryLatitude: customerLat ? Number(customerLat) : 22.7244,
          deliveryLongitude: customerLng ? Number(customerLng) : 75.8839,
          deliveryEtaMinutes: chosenTier.eta,
          totalItemSubtotalPaise: itemsSubtotalPaise,
          totalDeliveryFeePaise,
          totalDiscountPaise: 0,
          totalTaxPaise: 0,
          totalPaidPaise,
          refundedAmountPaise: 0
        }
      });
    } catch (createErr: any) {
      if (idempotencyKey) {
        const existingConcurrent = await prisma.parentOrder.findUnique({
          where: { orderNumber: idempotencyKey },
          include: { childOrders: { include: { items: true, store: true } } }
        }).catch(() => null);
        if (existingConcurrent && existingConcurrent.customerId === user.id) {
          if (existingConcurrent.totalItemSubtotalPaise !== itemsSubtotalPaise) {
            return c.json({ error: 'Idempotency key already used with a different cart payload.' }, 409);
          }
          return c.json({
            success: true,
            message: 'Checkout session retrieved (concurrent idempotency)',
            checkoutSessionId: existingConcurrent.id,
            order: existingConcurrent,
            parentOrder: existingConcurrent,
            childOrders: existingConcurrent.childOrders
          });
        }
      }
      throw createErr;
    }

    const childOrders = [];
    let storeIndex = 1;

    for (const [sId, items] of storeMap.entries()) {
      const storeSubtotal = items.reduce((sum, i) => sum + i.product.pricePaise * i.quantity, 0);
      const childOrderNumber = `${parentOrderNumber}-M${storeIndex++}`;

      const childOrder = await prisma.merchantChildOrder.create({
        data: {
          parentOrderId: parentOrder.id,
          storeId: sId,
          childOrderNumber,
          status: 'PENDING_ACCEPTANCE',
          subtotalPaise: storeSubtotal,
          commissionRatePct: 5.0,
          commissionPaise: Math.round(storeSubtotal * 0.05),
          merchantPayablePaise: Math.round(storeSubtotal * 0.95),
          items: {
            create: items.map((i) => ({
              productId: i.productId,
              productName: i.product.name,
              quantity: i.quantity,
              unitPricePaise: i.product.pricePaise,
              totalPricePaise: i.product.pricePaise * i.quantity
            }))
          }
        },
        include: { items: true, store: true }
      });

      childOrders.push(childOrder);
    }

    return c.json({
      success: true,
      message: 'Checkout session successfully initialized',
      checkoutSessionId: parentOrder.id,
      order: parentOrder,
      parentOrder,
      childOrders,
      merchantChildOrders: childOrders
    }, 201);
  } catch (err: any) {
    return c.json({ error: 'Failed to initialize checkout session', message: err.message }, 500);
  }
});

// CUSTOMER: Confirm Payment / Complete Order
app.post('/api/customer/orders/:id/pay', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  const orderId = c.req.param('id');

  try {
    const body = await c.req.json().catch(() => ({}));
    const { paymentMethod = 'ONLINE' } = body;

    const parentOrder = await prisma.parentOrder.findFirst({
      where: {
        id: orderId,
        customerId: user.id
      },
      include: {
        childOrders: {
          include: { items: true }
        }
      }
    });

    if (!parentOrder) {
      return c.json({ error: 'Order not found or unauthorized' }, 404);
    }

    if (parentOrder.paymentStatus === 'PAID') {
      return c.json({
        success: true,
        message: 'Order already paid',
        order: parentOrder
      });
    }

    const isCod = paymentMethod === 'COD';
    const newPaymentStatus = isCod ? 'PENDING' : 'PAID';

    // 1. Update Parent Order
    const updatedOrder = await prisma.parentOrder.update({
      where: { id: parentOrder.id },
      data: {
        status: 'CONFIRMED',
        paymentStatus: newPaymentStatus,
        paymentMethod
      },
      include: {
        childOrders: {
          include: { items: true, store: true }
        }
      }
    });

    // 2. Ensure Child Orders remain PENDING_ACCEPTANCE for explicit merchant acceptance
    await prisma.merchantChildOrder.updateMany({
      where: { parentOrderId: parentOrder.id, status: 'PENDING_PAYMENT' },
      data: { status: 'PENDING_ACCEPTANCE' }
    });

    // 3. Decrement Inventory stock sequentially
    for (const child of parentOrder.childOrders) {
      for (const item of child.items) {
        await prisma.product.update({
          where: { id: item.productId },
          data: {
            stock: { decrement: item.quantity }
          }
        }).catch(() => null);
      }
    }

    // 4. Clear Customer's active cart upon confirmed payment
    const cart = await prisma.cart.findFirst({ where: { userId: user.id } });
    if (cart) {
      await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
      await prisma.cart.update({ where: { id: cart.id }, data: { storeId: null } });
    }

    return c.json({
      success: true,
      message: isCod ? 'Order confirmed with Cash on Delivery' : 'Payment successful and order confirmed',
      order: updatedOrder
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to process payment', message: err.message }, 500);
  }
});

// CUSTOMER: Get Single Order Details
app.get('/api/customer/orders/:id', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  const orderId = c.req.param('id');

  try {
    const parentOrder = await prisma.parentOrder.findFirst({
      where: {
        id: orderId,
        customerId: user.id
      },
      include: {
        childOrders: {
          include: { items: true, store: true }
        }
      }
    });

    if (parentOrder) {
      return c.json({ order: parentOrder, parentOrder, childOrders: parentOrder.childOrders });
    }

    // Check single store legacy Order
    const legacyOrder = await prisma.order.findFirst({
      where: {
        id: orderId,
        customerId: user.id
      },
      include: {
        items: true,
        store: true
      }
    });

    if (legacyOrder) {
      return c.json({ order: legacyOrder });
    }

    return c.json({ error: 'Order not found' }, 404);
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch order details', message: err.message }, 500);
  }
});

// CUSTOMER: Cancel Order (ParentOrder or legacy Order) with atomic stock restoration
app.post('/api/customer/orders/:id/cancel', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  const orderId = c.req.param('id');

  try {
    const body = await c.req.json().catch(() => ({}));
    const reason = typeof body?.reason === 'string' && body.reason.trim()
      ? body.reason.trim().slice(0, 240)
      : 'Customer requested cancellation';

    // 1. Check ParentOrder (multi-store) owned by authenticated customer
    const parentOrder = await prisma.parentOrder.findUnique({
      where: { id: orderId },
      include: {
        childOrders: {
          include: { items: true }
        }
      }
    });

    if (parentOrder) {
      if (parentOrder.customerId !== user.id) {
        return c.json({ error: 'Forbidden: You do not own this order' }, 403);
      }

      if (parentOrder.status === 'CANCELLED' || parentOrder.status === 'REFUNDED') {
        return c.json({ error: 'Order is already cancelled', code: 'ALREADY_CANCELLED' }, 409);
      }

      const cancellableParentStatuses = ['PENDING_PAYMENT', 'PLACED', 'CONFIRMED'];
      if (!cancellableParentStatuses.includes(parentOrder.status)) {
        return c.json({ error: `Cannot cancel order in status: ${parentOrder.status}` }, 400);
      }

      // Also reject if any child order is already out for delivery / delivered / completed
      const blockedChild = (parentOrder.childOrders || []).find((ch: any) =>
        ['DISPATCHED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'COMPLETED'].includes(ch.status)
      );
      if (blockedChild) {
        return c.json({ error: `Cannot cancel order while fulfillment is ${blockedChild.status}` }, 400);
      }

      const isPaid = parentOrder.paymentStatus === 'PAID';
      const stockWasDecremented = parentOrder.status === 'CONFIRMED';

      // Atomic conditional claim: only ONE concurrent request can transition status -> CANCELLED
      const claimed = await prisma.parentOrder.updateMany({
        where: {
          id: parentOrder.id,
          customerId: user.id,
          status: { in: cancellableParentStatuses }
        },
        data: {
          status: 'CANCELLED',
          paymentStatus: isPaid ? 'REFUNDED' : 'CANCELLED',
          refundedAmountPaise: isPaid ? parentOrder.totalPaidPaise : 0
        }
      });

      if (claimed.count === 0) {
        return c.json({ error: 'Order is already cancelled or cannot be cancelled', code: 'ALREADY_CANCELLED' }, 409);
      }

      try {
        const txOps: any[] = [
          prisma.merchantChildOrder.updateMany({
            where: { parentOrderId: parentOrder.id },
            data: { status: 'CANCELLED' }
          })
        ];

        if (stockWasDecremented) {
          for (const child of parentOrder.childOrders || []) {
            for (const item of child.items || []) {
              txOps.push(
                prisma.product.update({
                  where: { id: item.productId },
                  data: { stock: { increment: item.quantity } }
                })
              );
            }
          }
        }

        await prisma.$transaction(txOps);
      } catch (txErr) {
        // Compensating rollback if batch transaction fails
        await prisma.parentOrder.update({
          where: { id: parentOrder.id },
          data: {
            status: parentOrder.status,
            paymentStatus: parentOrder.paymentStatus,
            refundedAmountPaise: parentOrder.refundedAmountPaise
          }
        }).catch(() => null);
        console.error('Worker ParentOrder cancel transaction failed:', { orderId });
        return c.json({ error: 'Failed to cancel order' }, 500);
      }

      return c.json({
        success: true,
        message: 'Order successfully cancelled',
        orderId: parentOrder.id,
        status: 'CANCELLED',
        stockRestored: stockWasDecremented,
        reason
      });
    }

    // 2. Fallback: Check legacy single-store Order
    const legacyOrder = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true }
    });

    if (!legacyOrder) {
      return c.json({ error: 'Order not found' }, 404);
    }

    if (legacyOrder.customerId !== user.id) {
      return c.json({ error: 'Forbidden: You do not own this order' }, 403);
    }

    if (legacyOrder.status === 'CANCELLED' || legacyOrder.status === 'REFUNDED') {
      return c.json({ error: 'Order is already cancelled', code: 'ALREADY_CANCELLED' }, 409);
    }

    if (legacyOrder.status !== 'PLACED') {
      return c.json({ error: `Cannot cancel order in status: ${legacyOrder.status}` }, 400);
    }

    const claimedLegacy = await prisma.order.updateMany({
      where: {
        id: legacyOrder.id,
        customerId: user.id,
        status: 'PLACED'
      },
      data: { status: 'CANCELLED' }
    });

    if (claimedLegacy.count === 0) {
      return c.json({ error: 'Order is already cancelled or cannot be cancelled', code: 'ALREADY_CANCELLED' }, 409);
    }

    try {
      const legacyOps: any[] = (legacyOrder.items || []).map((item: any) =>
        prisma.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } }
        })
      );
      legacyOps.push(
        prisma.orderEvent.create({
          data: {
            orderId: legacyOrder.id,
            status: 'CANCELLED',
            actorId: user.id,
            note: reason
          }
        })
      );
      await prisma.$transaction(legacyOps);
    } catch (txErr) {
      await prisma.order.update({
        where: { id: legacyOrder.id },
        data: { status: legacyOrder.status }
      }).catch(() => null);
      console.error('Worker Order cancel transaction failed:', { orderId });
      return c.json({ error: 'Failed to cancel order' }, 500);
    }

    return c.json({
      success: true,
      message: 'Order successfully cancelled',
      orderId: legacyOrder.id,
      status: 'CANCELLED',
      stockRestored: true,
      reason
    });
  } catch (err) {
    console.error('Worker order cancel error:', { orderId });
    return c.json({ error: 'Failed to cancel order' }, 500);
  }
});

// CUSTOMER: Orders List
app.get('/api/customer/orders', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;

  try {
    const [parentOrders, legacyOrders] = await Promise.all([
      prisma.parentOrder.findMany({
        where: { customerId: user.id },
        include: {
          childOrders: {
            include: { items: true, store: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.order.findMany({
        where: { customerId: user.id },
        include: {
          store: { select: { name: true, category: true, addressLine: true } },
          items: true
        },
        orderBy: { createdAt: 'desc' }
      })
    ]);

    // Format parent orders to match UI Order interface
    const mappedParentOrders = parentOrders.map((p) => {
      const allItems = p.childOrders.flatMap((c) => c.items);
      const storeNames = p.childOrders.map((c) => c.store?.name || 'Local Store').join(', ');
      return {
        id: p.id,
        orderNumber: p.orderNumber,
        customerId: p.customerId,
        storeId: p.childOrders[0]?.storeId || 'multi-store',
        store: { name: storeNames, category: 'Multi-Store', addressLine: p.deliveryAddress },
        status: p.status,
        fulfillmentMode: 'PLATFORM_DELIVERY',
        itemSubtotalPaise: p.totalItemSubtotalPaise,
        deliveryFeePaise: p.totalDeliveryFeePaise,
        totalAmountPaise: p.totalPaidPaise,
        createdAt: p.createdAt,
        items: allItems,
        childOrders: p.childOrders,
        deliveryTier: p.deliveryTier,
        deliveryAddress: p.deliveryAddress,
        deliveryEtaMinutes: p.deliveryEtaMinutes,
        paymentStatus: p.paymentStatus,
        paymentMethod: p.paymentMethod
      };
    });

    const allOrders = [...mappedParentOrders, ...legacyOrders].sort((a: any, b: any) => {
      const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return diff !== 0 ? diff : String(b.id).localeCompare(String(a.id));
    });

    const rawLimit = c.req.query('limit');
    const rawOffset = c.req.query('offset');
    const total = allOrders.length;

    if (rawLimit !== undefined) {
      const limit = Math.min(100, Math.max(1, Number.parseInt(rawLimit, 10) || 20));
      const offset = Math.max(0, Number.parseInt(rawOffset || '0', 10) || 0);
      const orders = allOrders.slice(offset, offset + limit);
      return c.json({
        orders,
        total,
        limit,
        offset,
        hasMore: offset + orders.length < total
      });
    }

    return c.json({
      orders: allOrders,
      total,
      hasMore: false
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch orders', message: err.message }, 500);
  }
});

// MERCHANT: Dashboard Metrics
app.get('/api/merchant/dashboard', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  if (user.role !== 'MERCHANT' && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
    return c.json({ error: 'Forbidden: Merchant role required' }, 403);
  }

  try {
    const store = await prisma.store.findFirst({
      where: { ownerId: user.id },
      include: {
        products: true,
        orders: {
          take: 10,
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!store) {
      return c.json({ error: 'Store not found for this merchant' }, 404);
    }

    const totalProducts = store.products.length;
    const totalOrders = store.orders.length;
    const totalRevenuePaise = store.orders.reduce((sum, o) => sum + (o.totalAmountPaise || 0), 0);

    return c.json({
      store: {
        id: store.id,
        name: store.name,
        category: store.category,
        isVerified: store.isVerified,
        isOpen: store.isOpen
      },
      metrics: {
        totalProducts,
        totalOrders,
        totalRevenuePaise
      },
      recentOrders: store.orders
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to load merchant dashboard', message: err.message }, 500);
  }
});

// R2 OBJECT STORAGE: Direct Put & Get
app.post('/api/upload', authMiddleware, async (c) => {
  try {
    const body = await c.req.parseBody();
    const file = body['file'];

    if (!file || typeof file === 'string') {
      return c.json({ error: 'Valid file is required' }, 400);
    }

    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);

    // Validate size (5MB)
    if (bytes.length > 5 * 1024 * 1024) {
      return c.json({ error: 'File size exceeds 5MB limit' }, 400);
    }

    const user = c.get('user')!;
    const isKyc = c.req.query('isKyc') === 'true';
    const ext = file.name.split('.').pop() || 'jpg';
    let key: string;

    if (isKyc) {
      const tenantId = user.storeId || user.userId;
      key = `kyc/${tenantId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    } else {
      key = `public/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    }

    await c.env.MEDIA_BUCKET.put(key, bytes, {
      httpMetadata: {
        contentType: file.type || 'application/octet-stream'
      },
      customMetadata: {
        ownerId: user.userId,
        storeId: user.storeId || ''
      }
    });

    const url = `/media/${key}`;
    return c.json({ url, key, size: bytes.length, isPrivate: isKyc });
  } catch (err: any) {
    return c.json({ error: 'Upload failed', message: err.message }, 500);
  }
});

// ==========================================
// CATALOGUE & ENVIRONMENT MANAGEMENT
// ==========================================

// Helper: Get active environment in Worker
async function getWorkerActiveEnvironment(prisma: any): Promise<'DEMO' | 'LIVE'> {
  try {
    const latest = await prisma.catalogueAuditLog.findFirst({
      where: { action: 'SWITCH_ENV' },
      orderBy: { createdAt: 'desc' }
    });
    if (latest && latest.environment === 'LIVE') return 'LIVE';
    return 'DEMO';
  } catch {
    return 'DEMO';
  }
}

// ADMIN: Get Catalogue Environment Status
app.get('/api/admin/catalogue-environments/status', authMiddleware, async (c) => {
  const user = c.get('user')!;
  if (user.role !== 'ADMIN') return c.json({ error: 'Admin access required' }, 403);
  const prisma = c.get('prisma');

  try {
    const activeEnvironment = await getWorkerActiveEnvironment(prisma);
    const [demoProducts, demoOffers, demoStores, liveProducts, liveOffers, liveStores, lastSwitch] = await Promise.all([
      prisma.catalogueProduct.count({ where: { environment: 'DEMO' } }),
      prisma.product.count({ where: { environment: 'DEMO' } }),
      prisma.store.count({ where: { products: { some: { environment: 'DEMO' } } } }),
      prisma.catalogueProduct.count({ where: { environment: 'LIVE' } }),
      prisma.product.count({ where: { environment: 'LIVE' } }),
      prisma.store.count({ where: { isVerified: true, products: { some: { environment: 'LIVE' } } } }),
      prisma.catalogueAuditLog.findFirst({ where: { action: 'SWITCH_ENV' }, orderBy: { createdAt: 'desc' } })
    ]);

    return c.json({
      activeEnvironment,
      demo: {
        totalProducts: demoProducts,
        activeOffers: demoOffers,
        participatingStores: demoStores,
        isPopulated: demoProducts >= 500,
        status: 'READY'
      },
      live: {
        totalProducts: liveProducts,
        activeOffers: liveOffers,
        verifiedStores: liveStores,
        isPopulated: liveProducts > 0,
        status: liveProducts > 0 ? 'OPERATIONAL' : 'AWAITING_VERIFIED_MERCHANTS'
      },
      lastSwitchedAt: lastSwitch?.createdAt || null,
      lastSwitchedBy: lastSwitch?.actorEmail || 'System'
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch status', message: err.message }, 500);
  }
});

// ADMIN: Get Filterable Catalogue Products
app.get('/api/admin/catalogue-environments/products', authMiddleware, async (c) => {
  const user = c.get('user')!;
  if (user.role !== 'ADMIN') return c.json({ error: 'Admin access required' }, 403);
  const prisma = c.get('prisma');

  const environment = c.req.query('environment') || 'DEMO';
  const department = c.req.query('department');
  const search = c.req.query('search');
  const page = Math.max(1, parseInt(c.req.query('page') || '1', 10));
  const limit = Math.min(100, Math.max(1, parseInt(c.req.query('limit') || '50', 10)));
  const skip = (page - 1) * limit;

  const where: any = { environment };
  if (department && department !== 'all') where.department = department;
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { brand: { contains: search } },
      { sku: { contains: search } }
    ];
  }

  try {
    const [products, total] = await Promise.all([
      prisma.catalogueProduct.findMany({
        where,
        orderBy: [{ department: 'asc' }, { name: 'asc' }],
        skip,
        take: limit,
        include: { _count: { select: { offers: true } } }
      }),
      prisma.catalogueProduct.count({ where })
    ]);

    return c.json({
      environment,
      products,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch catalogue products', message: err.message }, 500);
  }
});

// ADMIN: Switch Active Environment
app.post('/api/admin/catalogue-environments/switch', authMiddleware, async (c) => {
  const user = c.get('user')!;
  if (user.role !== 'ADMIN') return c.json({ error: 'Admin access required' }, 403);
  const prisma = c.get('prisma');

  const body = await c.req.json().catch(() => ({}));
  const { targetEnvironment, confirmText, reason } = body;

  if (targetEnvironment !== 'DEMO' && targetEnvironment !== 'LIVE') {
    return c.json({ error: 'Invalid targetEnvironment' }, 400);
  }

  if (targetEnvironment === 'LIVE' && confirmText !== 'SWITCH_TO_LIVE') {
    return c.json({ error: 'Confirmation string "SWITCH_TO_LIVE" required' }, 400);
  }

  const currentEnv = await getWorkerActiveEnvironment(prisma);
  await prisma.catalogueAuditLog.create({
    data: {
      actorId: user.userId,
      actorEmail: user.email,
      action: 'SWITCH_ENV',
      entityType: 'ENVIRONMENT',
      entityId: targetEnvironment,
      environment: targetEnvironment,
      detailsJson: JSON.stringify({ previousEnvironment: currentEnv, reason })
    }
  });

  return c.json({ success: true, activeEnvironment: targetEnvironment });
});

// ADMIN: Catalogue Analytics
app.get('/api/admin/catalogue-environments/analytics', authMiddleware, async (c) => {
  const user = c.get('user')!;
  if (user.role !== 'ADMIN') return c.json({ error: 'Admin access required' }, 403);
  const prisma = c.get('prisma');
  const environment = c.req.query('environment') || 'DEMO';

  try {
    const products = await prisma.catalogueProduct.findMany({
      where: { environment },
      select: { categoryName: true, imageUrl: true }
    });
    const categoryDistribution: Record<string, number> = {};
    let customPhotographs = 0;
    let brandedPlaceholders = 0;

    for (const p of products) {
      categoryDistribution[p.categoryName] = (categoryDistribution[p.categoryName] || 0) + 1;
      if (p.imageUrl.includes('/placeholders/') || p.imageUrl.includes('placeholder.svg')) {
        brandedPlaceholders++;
      } else {
        customPhotographs++;
      }
    }

    return c.json({
      environment,
      totalProducts: products.length,
      mediaCoverage: {
        customPhotographs,
        brandedPlaceholders,
        photographCoveragePercentage: products.length > 0 ? Math.round((customPhotographs / products.length) * 100) : 0
      },
      categoryDistribution
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch analytics', message: err.message }, 500);
  }
});

// ADMIN: Catalogue Audit Logs
app.get('/api/admin/catalogue-environments/audit-logs', authMiddleware, async (c) => {
  const user = c.get('user')!;
  if (user.role !== 'ADMIN') return c.json({ error: 'Admin access required' }, 403);
  const prisma = c.get('prisma');
  const limit = Math.min(100, Math.max(1, parseInt(c.req.query('limit') || '50', 10)));

  try {
    const logs = await prisma.catalogueAuditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit
    });
    return c.json({ logs });
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch audit logs', message: err.message }, 500);
  }
});

// MERCHANT: Search Catalogue
app.get('/api/merchant/catalogue/search', authMiddleware, async (c) => {
  const user = c.get('user')!;
  if (user.role !== 'MERCHANT') return c.json({ error: 'Merchant access required' }, 403);
  const prisma = c.get('prisma');

  const q = (c.req.query('q') || '').trim();
  const department = c.req.query('department');
  const activeEnv = await getWorkerActiveEnvironment(prisma);

  const where: any = { environment: activeEnv, status: 'ACTIVE' };
  if (department && department !== 'all') where.department = department;
  if (q) {
    where.OR = [
      { name: { contains: q } },
      { brand: { contains: q } },
      { sku: { contains: q } }
    ];
  }

  try {
    const products = await prisma.catalogueProduct.findMany({
      where,
      orderBy: [{ department: 'asc' }, { name: 'asc' }],
      take: 30
    });
    return c.json({ environment: activeEnv, products });
  } catch (err: any) {
    return c.json({ error: 'Failed to search catalogue', message: err.message }, 500);
  }
});

// ==========================================
// 5. HYPERLOCAL SERVICES MARKETPLACE ENGINE
// ==========================================

export function calculateDistanceKm(
  coord1: { latitude: number; longitude: number },
  coord2: { latitude: number; longitude: number }
): number {
  const toRad = (degree: number) => (degree * Math.PI) / 180;
  const lat1 = coord1.latitude;
  const lon1 = coord1.longitude;
  const lat2 = coord2.latitude;
  const lon2 = coord2.longitude;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = 6371.0 * c;
  return Math.round(distance * 100) / 100;
}

// 5.1 List Active Service Categories
app.get('/api/services/categories', async (c) => {
  const prisma = c.get('prisma');
  try {
    const categories = await prisma.serviceCategory.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: 'asc' },
      include: {
        _count: {
          select: { services: { where: { isActive: true } } }
        }
      }
    });
    return c.json({ categories });
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch service categories', message: err.message }, 500);
  }
});

// 5.2 Search & Discover Service Providers
app.get('/api/services/providers', async (c) => {
  const prisma = c.get('prisma');
  const q = (c.req.query('q') || '').trim().toLowerCase();
  const categorySlug = c.req.query('category');
  const fulfillmentType = c.req.query('fulfillment');
  const lat = parseFloat(c.req.query('lat') || '');
  const lng = parseFloat(c.req.query('lng') || '');

  const hasCoords = !isNaN(lat) && !isNaN(lng);
  const customerCoord = hasCoords ? { latitude: lat, longitude: lng } : null;

  const whereClause: any = {
    isOpen: true,
    verificationStatus: 'VERIFIED'
  };

  if (categorySlug && categorySlug !== 'all') {
    whereClause.categorySlug = categorySlug;
  }
  if (fulfillmentType === 'SHOP_VISIT') {
    whereClause.hasShopVisit = true;
  } else if (fulfillmentType === 'HOME_VISIT') {
    whereClause.hasHomeVisit = true;
  }

  try {
    const providers = await prisma.serviceProvider.findMany({
      where: whereClause,
      include: {
        services: {
          where: { isActive: true },
          take: 6
        },
        staff: {
          where: { isActive: true }
        },
        reviews: {
          select: { rating: true }
        }
      }
    });

    const evaluated = providers.map((provider: any) => {
      let distanceKm: number | undefined = undefined;
      let isHomeVisitServiceable = provider.hasHomeVisit;
      let isShopVisitServiceable = provider.hasShopVisit;

      if (customerCoord && provider.shopLatitude && provider.shopLongitude) {
        distanceKm = calculateDistanceKm(
          { latitude: provider.shopLatitude, longitude: provider.shopLongitude },
          customerCoord
        );
        if (provider.hasHomeVisit) {
          isHomeVisitServiceable = distanceKm <= provider.homeVisitRadiusKm;
        }
      }

      const matchesQuery = !q ||
        provider.businessName.toLowerCase().includes(q) ||
        (provider.description && provider.description.toLowerCase().includes(q)) ||
        provider.services.some((s: any) => s.title.toLowerCase().includes(q) || (s.description && s.description.toLowerCase().includes(q)));

      return {
        id: provider.id,
        businessName: provider.businessName,
        slug: provider.slug,
        description: provider.description,
        profileImageUrl: provider.profileImageUrl,
        categorySlug: provider.categorySlug,
        rating: provider.rating,
        reviewCount: provider.reviewCount || provider.reviews.length,
        hasShopVisit: provider.hasShopVisit,
        shopAddressLine: provider.shopAddressLine,
        shopCity: provider.shopCity,
        shopPincode: provider.shopPincode,
        hasHomeVisit: provider.hasHomeVisit,
        homeVisitRadiusKm: provider.homeVisitRadiusKm,
        homeVisitFeePaise: provider.homeVisitFeePaise,
        distanceKm,
        isHomeVisitServiceable,
        isShopVisitServiceable,
        servicesCount: provider.services.length,
        featuredServices: provider.services,
        matchesQuery
      };
    });

    const filtered = evaluated.filter((p: any) => p.matchesQuery);
    if (hasCoords) {
      filtered.sort((a: any, b: any) => (a.distanceKm || 999) - (b.distanceKm || 999));
    } else {
      filtered.sort((a: any, b: any) => b.rating - a.rating);
    }

    return c.json({ total: filtered.length, providers: filtered });
  } catch (err: any) {
    return c.json({ error: 'Failed to discover service providers', message: err.message }, 500);
  }
});

// 5.3 Provider Profile & Listings
app.get('/api/services/providers/:id', async (c) => {
  const prisma = c.get('prisma');
  const id = c.req.param('id');
  const lat = parseFloat(c.req.query('lat') || '');
  const lng = parseFloat(c.req.query('lng') || '');

  try {
    const provider = await prisma.serviceProvider.findFirst({
      where: {
        OR: [{ id }, { slug: id }]
      },
      include: {
        services: {
          where: { isActive: true },
          include: { category: true }
        },
        staff: {
          where: { isActive: true }
        },
        reviews: {
          include: {
            customer: { select: { id: true, name: true } }
          },
          orderBy: { createdAt: 'desc' },
          take: 10
        }
      }
    });

    if (!provider) {
      return c.json({ error: 'Service provider not found' }, 404);
    }

    let distanceKm: number | undefined = undefined;
    let isHomeVisitServiceable = provider.hasHomeVisit;

    if (!isNaN(lat) && !isNaN(lng) && provider.shopLatitude && provider.shopLongitude) {
      distanceKm = calculateDistanceKm(
        { latitude: provider.shopLatitude, longitude: provider.shopLongitude },
        { latitude: lat, longitude: lng }
      );
      isHomeVisitServiceable = distanceKm <= provider.homeVisitRadiusKm;
    }

    return c.json({
      provider: {
        ...provider,
        distanceKm,
        isHomeVisitServiceable
      }
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch provider profile', message: err.message }, 500);
  }
});

// 5.4 Appointment Slots
app.get('/api/services/slots', async (c) => {
  const prisma = c.get('prisma');
  const providerId = c.req.query('providerId');
  const date = c.req.query('date');

  if (!providerId || !date) {
    return c.json({ error: 'providerId and date (YYYY-MM-DD) are required' }, 400);
  }

  const standardSlots = [
    '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '01:00 PM',
    '02:30 PM', '03:30 PM', '04:30 PM', '05:30 PM', '06:30 PM'
  ];

  try {
    const booked = await prisma.serviceBooking.findMany({
      where: {
        providerId,
        bookingDate: date,
        status: { notIn: ['CANCELLED', 'REJECTED'] }
      },
      select: { timeSlot: true }
    });

    const bookedSet = new Set(booked.map((b: any) => b.timeSlot));
    const slots = standardSlots.map((timeSlot) => ({
      timeSlot,
      date,
      isAvailable: !bookedSet.has(timeSlot)
    }));

    return c.json({ date, slots });
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch available slots', message: err.message }, 500);
  }
});

// 5.5 Create Service Booking
app.post('/api/services/bookings', authMiddleware, async (c) => {
  const user = c.get('user')!;
  const prisma = c.get('prisma');
  const userId = user.userId || user.id;

  try {
    const body = await c.req.json();
    const {
      providerId,
      serviceId,
      fulfillmentType,
      bookingDate,
      timeSlot,
      customerAddressLine,
      customerLocality,
      customerCity = 'Indore',
      customerPincode,
      customerLat,
      customerLng,
      instructions,
      staffId
    } = body;

    if (!providerId || !serviceId || !fulfillmentType || !bookingDate || !timeSlot) {
      return c.json({ error: 'providerId, serviceId, fulfillmentType, bookingDate, and timeSlot are required' }, 400);
    }

    const provider = await prisma.serviceProvider.findUnique({
      where: { id: providerId }
    });
    if (!provider || !provider.isOpen || provider.verificationStatus !== 'VERIFIED') {
      return c.json({ error: 'Provider is currently not accepting bookings' }, 400);
    }

    const service = await prisma.serviceListing.findFirst({
      where: { id: serviceId, providerId, isActive: true }
    });
    if (!service) {
      return c.json({ error: 'Service listing not found or inactive' }, 404);
    }

    if (fulfillmentType === 'SHOP_VISIT' && !service.allowsShopVisit) {
      return c.json({ error: 'This service does not support shop visits' }, 400);
    }
    if (fulfillmentType === 'HOME_VISIT' && (!service.allowsHomeVisit || !provider.hasHomeVisit)) {
      return c.json({ error: 'This service does not support home visits' }, 400);
    }

    const serviceFeePaise = service.pricePaise;
    const travelFeePaise = fulfillmentType === 'HOME_VISIT' ? provider.homeVisitFeePaise : 0;
    const totalAmountPaise = serviceFeePaise + travelFeePaise;
    const commissionPaise = Math.round((totalAmountPaise * provider.commissionRatePct) / 100);
    const providerPayablePaise = totalAmountPaise - commissionPaise;
    const platformRevenuePaise = commissionPaise;

    const bookingNumber = `BKG-IND-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    const newBooking = await prisma.serviceBooking.create({
      data: {
        bookingNumber,
        customerId: userId,
        providerId,
        serviceId,
        staffId: staffId || null,
        fulfillmentType,
        bookingDate,
        timeSlot,
        status: 'CONFIRMED',
        customerAddressLine,
        customerLocality,
        customerCity,
        customerPincode,
        customerLat: customerLat !== undefined ? parseFloat(customerLat) : null,
        customerLng: customerLng !== undefined ? parseFloat(customerLng) : null,
        instructions,
        serviceFeePaise,
        travelFeePaise,
        totalAmountPaise,
        commissionPaise,
        providerPayablePaise,
        platformRevenuePaise,
        paymentStatus: 'PENDING'
      },
      include: {
        provider: true,
        service: true,
        staff: true
      }
    });

    await prisma.bookingStatusEvent.create({
      data: {
        bookingId: newBooking.id,
        status: 'CONFIRMED',
        actorId: userId,
        actorRole: 'CUSTOMER',
        note: `Appointment confirmed for ${bookingDate} at ${timeSlot} (${fulfillmentType.replace(/_/g, ' ')})`
      }
    });

    await prisma.providerEarning.create({
      data: {
        providerId,
        bookingId: newBooking.id,
        amountPaise: totalAmountPaise,
        commissionPaise,
        netEarningPaise: providerPayablePaise,
        payoutStatus: 'PENDING',
        reference: bookingNumber
      }
    });

    return c.json({ message: 'Service appointment successfully booked', booking: newBooking }, 201);
  } catch (err: any) {
    return c.json({ error: 'Booking creation failed', message: err.message }, 400);
  }
});

// 5.6 Customer Bookings History
app.get('/api/services/bookings', authMiddleware, async (c) => {
  const user = c.get('user')!;
  const prisma = c.get('prisma');
  const userId = user.userId || user.id;

  try {
    const bookings = await prisma.serviceBooking.findMany({
      where: { customerId: userId },
      include: {
        provider: true,
        service: true,
        staff: true,
        review: true,
        events: { orderBy: { createdAt: 'desc' } }
      },
      orderBy: { createdAt: 'desc' }
    });
    return c.json({ bookings });
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch customer bookings', message: err.message }, 500);
  }
});

// 5.7 Cancel Booking
app.post('/api/services/bookings/:id/cancel', authMiddleware, async (c) => {
  const user = c.get('user')!;
  const prisma = c.get('prisma');
  const userId = user.userId || user.id;
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => ({}));

  try {
    const booking = await prisma.serviceBooking.findFirst({
      where: { id, customerId: userId }
    });

    if (!booking) {
      return c.json({ error: 'Booking not found' }, 404);
    }
    if (['COMPLETED', 'CANCELLED', 'REJECTED'].includes(booking.status)) {
      return c.json({ error: `Cannot cancel booking in status: ${booking.status}` }, 400);
    }

    const updated = await prisma.serviceBooking.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        cancellationReason: body.reason || 'Cancelled by customer'
      }
    });

    await prisma.bookingStatusEvent.create({
      data: {
        bookingId: id,
        status: 'CANCELLED',
        actorId: userId,
        actorRole: 'CUSTOMER',
        note: body.reason || 'Cancelled by customer'
      }
    });

    return c.json({ message: 'Booking successfully cancelled', booking: updated });
  } catch (err: any) {
    return c.json({ error: 'Failed to cancel booking', message: err.message }, 500);
  }
});

// 5.8 Reschedule Booking
app.post('/api/services/bookings/:id/reschedule', authMiddleware, async (c) => {
  const user = c.get('user')!;
  const prisma = c.get('prisma');
  const userId = user.userId || user.id;
  const id = c.req.param('id');
  const body = await c.req.json();
  const targetDate = body.bookingDate || body.newDate;
  const targetSlot = body.timeSlot || body.newTimeSlot;

  if (!targetDate || !targetSlot) {
    return c.json({ error: 'bookingDate and timeSlot are required' }, 400);
  }

  try {
    const booking = await prisma.serviceBooking.findFirst({
      where: { id, customerId: userId }
    });
    if (!booking || ['COMPLETED', 'CANCELLED'].includes(booking.status)) {
      return c.json({ error: 'Cannot reschedule this booking' }, 400);
    }

    const updated = await prisma.serviceBooking.update({
      where: { id },
      data: {
        bookingDate: targetDate,
        timeSlot: targetSlot
      }
    });

    await prisma.bookingStatusEvent.create({
      data: {
        bookingId: id,
        status: booking.status,
        actorId: userId,
        actorRole: 'CUSTOMER',
        note: `Rescheduled to ${targetDate} at ${targetSlot}`
      }
    });

    return c.json({ message: 'Booking successfully rescheduled', booking: updated });
  } catch (err: any) {
    return c.json({ error: 'Failed to reschedule booking', message: err.message }, 500);
  }
});

// 5.9 Review Service
app.post('/api/services/bookings/:id/review', authMiddleware, async (c) => {
  const user = c.get('user')!;
  const prisma = c.get('prisma');
  const userId = user.userId || user.id;
  const id = c.req.param('id');
  const body = await c.req.json();
  const { rating, comment } = body;

  if (!rating || rating < 1 || rating > 5) {
    return c.json({ error: 'Valid rating between 1 and 5 required' }, 400);
  }

  try {
    const booking = await prisma.serviceBooking.findFirst({
      where: { id, customerId: userId }
    });
    if (!booking || booking.status !== 'COMPLETED') {
      return c.json({ error: 'Reviews can only be submitted for completed services' }, 400);
    }

    const review = await prisma.serviceReview.create({
      data: {
        bookingId: id,
        providerId: booking.providerId,
        customerId: userId,
        rating: Math.round(rating),
        comment: comment ? String(comment).trim() : null
      }
    });

    const allReviews = await prisma.serviceReview.findMany({
      where: { providerId: booking.providerId },
      select: { rating: true }
    });
    const avg = allReviews.reduce((sum: number, r: any) => sum + r.rating, 0) / allReviews.length;
    await prisma.serviceProvider.update({
      where: { id: booking.providerId },
      data: {
        rating: Math.round(avg * 10) / 10,
        reviewCount: allReviews.length
      }
    });

    return c.json({ message: 'Review recorded', review }, 201);
  } catch (err: any) {
    return c.json({ error: 'Failed to submit review', message: err.message }, 400);
  }
});

// 5.10 Service Partner Console Data
app.get('/api/services/provider/console', authMiddleware, async (c) => {
  const user = c.get('user')!;
  const prisma = c.get('prisma');
  const userId = user.userId || user.id;

  if (user.role !== 'MERCHANT' && user.role !== 'PROVIDER' && user.role !== 'ADMIN') {
    return c.json({ error: 'Access denied: Partner console is restricted to registered service providers' }, 403);
  }

  try {
    const provider = await prisma.serviceProvider.findFirst({
      where: {
        OR: [
          { ownerId: userId },
          { ownerId: user.id },
          ...(user.email ? [{ contactEmail: user.email }] : [])
        ]
      },
      include: {
        services: true,
        staff: true,
        bookings: {
          include: {
            customer: { select: { id: true, name: true, phone: true } },
            service: true,
            staff: true
          },
          orderBy: { createdAt: 'desc' },
          take: 50
        },
        earnings: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!provider) {
      return c.json({ error: 'No service provider profile registered for this account' }, 404);
    }

    const completedBookings = provider.bookings.filter((b: any) => b.status === 'COMPLETED');
    const totalRevenuePaise = completedBookings.reduce((sum: number, b: any) => sum + b.totalAmountPaise, 0);
    const totalNetEarningsPaise = completedBookings.reduce((sum: number, b: any) => sum + b.providerPayablePaise, 0);
    const pendingBookingsCount = provider.bookings.filter((b: any) =>
      ['PENDING_CONFIRMATION', 'CONFIRMED', 'IN_PROGRESS', 'PROVIDER_ASSIGNED'].includes(b.status)
    ).length;

    return c.json({
      provider,
      metrics: {
        totalBookings: provider.bookings.length,
        completedBookings: completedBookings.length,
        pendingBookings: pendingBookingsCount,
        totalRevenuePaise,
        totalNetEarningsPaise
      }
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to fetch provider console data', message: err.message }, 500);
  }
});

// 5.11 Provider Update Booking Status
app.post('/api/services/provider/bookings/:id/status', authMiddleware, async (c) => {
  const user = c.get('user')!;
  const prisma = c.get('prisma');
  const userId = user.userId || user.id;
  const id = c.req.param('id');
  const body = await c.req.json();
  const { status, note, staffId } = body;

  try {
    const provider = await prisma.serviceProvider.findFirst({
      where: {
        OR: [
          { ownerId: userId },
          { ownerId: user.id },
          ...(user.email ? [{ contactEmail: user.email }] : [])
        ]
      }
    });

    if (!provider) {
      return c.json({ error: 'Unauthorized: Only registered providers can update bookings' }, 403);
    }

    const booking = await prisma.serviceBooking.findFirst({
      where: { id, providerId: provider.id }
    });

    if (!booking) {
      return c.json({ error: 'Booking not found' }, 404);
    }

    const updated = await prisma.serviceBooking.update({
      where: { id },
      data: {
        status,
        ...(staffId !== undefined ? { staffId } : {})
      }
    });

    await prisma.bookingStatusEvent.create({
      data: {
        bookingId: id,
        status,
        actorId: userId,
        actorRole: 'PROVIDER',
        note: note || `Status updated to ${status.replace(/_/g, ' ')}`
      }
    });

    if (status === 'COMPLETED') {
      await prisma.providerEarning.updateMany({
        where: { bookingId: id },
        data: { payoutStatus: 'PROCESSED' }
      });
    }

    return c.json({ message: 'Booking status updated successfully', booking: updated });
  } catch (err: any) {
    return c.json({ error: 'Failed to update booking status', message: err.message }, 500);
  }
});

// 5.12 Provider Create Service Listing
app.post('/api/services/provider/services', authMiddleware, async (c) => {
  const user = c.get('user')!;
  const prisma = c.get('prisma');
  const userId = user.userId || user.id;
  const body = await c.req.json();

  try {
    const provider = await prisma.serviceProvider.findFirst({
      where: {
        OR: [
          { ownerId: userId },
          { ownerId: user.id },
          ...(user.email ? [{ contactEmail: user.email }] : [])
        ]
      }
    });

    if (!provider) {
      return c.json({ error: 'Provider profile required' }, 403);
    }

    const { title, categoryId, description, pricePaise, mrpPaise, durationMinutes, allowsShopVisit, allowsHomeVisit } = body;

    const service = await prisma.serviceListing.create({
      data: {
        providerId: provider.id,
        categoryId,
        title,
        description,
        pricePaise: parseInt(pricePaise, 10),
        mrpPaise: mrpPaise ? parseInt(mrpPaise, 10) : null,
        durationMinutes: parseInt(durationMinutes, 10) || 45,
        allowsShopVisit: allowsShopVisit !== false,
        allowsHomeVisit: allowsHomeVisit !== false
      }
    });

    return c.json({ message: 'Service created successfully', service }, 201);
  } catch (err: any) {
    return c.json({ error: 'Failed to create service', message: err.message }, 500);
  }
});

// 5.13 Admin Service Management
app.get('/api/services/admin/providers', authMiddleware, async (c) => {
  const user = c.get('user')!;
  if (user.role !== 'ADMIN') return c.json({ error: 'Admin permission required' }, 403);
  const prisma = c.get('prisma');

  try {
    const providers = await prisma.serviceProvider.findMany({
      include: {
        owner: { select: { id: true, name: true, email: true, phone: true } },
        _count: {
          select: { services: true, bookings: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    return c.json({ providers });
  } catch (err: any) {
    return c.json({ error: 'Failed to load providers', message: err.message }, 500);
  }
});

app.post('/api/services/admin/providers/:id/verify', authMiddleware, async (c) => {
  const user = c.get('user')!;
  if (user.role !== 'ADMIN') return c.json({ error: 'Admin permission required' }, 403);
  const prisma = c.get('prisma');
  const id = c.req.param('id');
  const body = await c.req.json();
  const { status } = body;

  try {
    const updated = await prisma.serviceProvider.update({
      where: { id },
      data: {
        verificationStatus: status,
        isVerified: status === 'VERIFIED'
      }
    });
    return c.json({ message: `Provider status updated to ${status}`, provider: updated });
  } catch (err: any) {
    return c.json({ error: 'Failed to update provider status', message: err.message }, 500);
  }
});

app.get('/api/services/admin/bookings', authMiddleware, async (c) => {
  const user = c.get('user')!;
  if (user.role !== 'ADMIN') return c.json({ error: 'Admin permission required' }, 403);
  const prisma = c.get('prisma');

  try {
    const bookings = await prisma.serviceBooking.findMany({
      include: {
        customer: { select: { id: true, name: true, email: true, phone: true } },
        provider: { select: { id: true, businessName: true, contactPhone: true } },
        service: { select: { id: true, title: true, pricePaise: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: 100
    });

    const totalGmvPaise = bookings.reduce((sum: number, b: any) => sum + b.totalAmountPaise, 0);
    const totalPlatformRevenuePaise = bookings.reduce((sum: number, b: any) => sum + b.platformRevenuePaise, 0);

    return c.json({
      bookings,
      stats: {
        totalBookings: bookings.length,
        totalGmvPaise,
        totalPlatformRevenuePaise
      }
    });
  } catch (err: any) {
    return c.json({ error: 'Failed to load bookings', message: err.message }, 500);
  }
});

// Helper: Strict R2 Object Key Sanitization to Prevent Directory Traversal in Cloudflare Workers
export function sanitizeR2Key(prefix: string, rawSubPath: string): string | null {
  try {
    const decoded = decodeURIComponent(rawSubPath);
    if (
      decoded.includes('..') ||
      decoded.includes('\\') ||
      decoded.startsWith('/') ||
      !/^[a-zA-Z0-9_\-\.\/]+$/.test(decoded)
    ) {
      return null;
    }
    const cleanPath = decoded.replace(/\/+/g, '/').replace(/^\//, '');
    const strippedPath = cleanPath.startsWith(`${prefix}/`) ? cleanPath.slice(prefix.length + 1) : cleanPath;
    return `${prefix}/${strippedPath}`;
  } catch {
    return null;
  }
}

// Serve Public Images from R2
app.get('/media/public/*', async (c) => {
  const rawSubPath = c.req.path.replace('/media/public/', '');
  const objectKey = sanitizeR2Key('public', rawSubPath);
  if (!objectKey) {
    return c.text('Bad Request: Invalid object key or directory traversal detected', 400);
  }

  const object = await c.env.MEDIA_BUCKET.get(objectKey);
  if (!object) {
    return c.text('Asset Not Found', 404);
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  headers.set('Cache-Control', 'public, max-age=86400');

  return new Response(object.body, { headers });
});

// Serve Private KYC from R2 (Strict Tenant Isolated Access)
app.get('/media/kyc/*', authMiddleware, async (c) => {
  const user = c.get('user')!;
  // Check authorization: only ADMIN, MERCHANT, or WHOLESALER role allowed
  if (user.role !== 'ADMIN' && user.role !== 'MERCHANT' && user.role !== 'WHOLESALER') {
    return c.text('Forbidden: Unauthorized KYC Access', 403);
  }

  const rawSubPath = c.req.path.replace('/media/kyc/', '');
  const objectKey = sanitizeR2Key('kyc', rawSubPath);
  if (!objectKey) {
    return c.text('Bad Request: Invalid object key or directory traversal detected', 400);
  }

  const object = await c.env.MEDIA_BUCKET.get(objectKey);
  if (!object) {
    return c.text('KYC Document Not Found', 404);
  }

  // Tenant Isolation: Non-admin merchants can ONLY access their own KYC documents
  if (user.role !== 'ADMIN') {
    const keyWithoutPrefix = objectKey.slice('kyc/'.length);
    const pathTenantId = keyWithoutPrefix.includes('/') ? keyWithoutPrefix.split('/')[0] : null;
    const metaOwnerId = object.customMetadata?.ownerId;
    const metaStoreId = object.customMetadata?.storeId;

    const matchesPath = pathTenantId && ((user.storeId && pathTenantId === user.storeId) || (user.userId && pathTenantId === user.userId));
    const matchesMeta = (metaOwnerId && metaOwnerId === user.userId) || (metaStoreId && user.storeId && metaStoreId === user.storeId);

    if (!matchesPath && !matchesMeta) {
      return c.text('Forbidden: Access to another tenant\'s KYC documents is denied', 403);
    }
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('Cache-Control', 'private, no-cache');

  return new Response(object.body, { headers });
});

// Serve Private Medical Prescriptions from R2 (Strict Authenticated Access)
app.get('/media/prescriptions/*', authMiddleware, async (c) => {
  const user = c.get('user')!;
  if (user.role !== 'ADMIN' && user.role !== 'PHARMACIST' && user.role !== 'CUSTOMER') {
    return c.text('Forbidden: Unauthorized Medical Document Access', 403);
  }

  const rawSubPath = c.req.path.replace('/media/prescriptions/', '');
  const objectKey = sanitizeR2Key('prescriptions', rawSubPath);
  if (!objectKey) {
    return c.text('Bad Request: Invalid document key or directory traversal detected', 400);
  }

  const object = await c.env.MEDIA_BUCKET.get(objectKey);
  if (!object) {
    return c.text('Prescription Document Not Found', 404);
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('Cache-Control', 'private, no-cache, no-store');

  return new Response(object.body, { headers });
});

// Mount Wholesale Marketplace & App Download Centre & Delivery Partner Routers
app.route('/api/wholesale', wholesaleRouter);
app.route('/api/apps', publicAppsRouter);
app.route('/api/admin/app-releases', adminAppReleasesRouter);
app.route('/api/delivery-partner', deliveryPartnerRouter);
app.route('/api/merchant', merchantRouter);
app.route('/api/verticals', verticalsRouter);
app.route('/api/admin/imagery', imageryRouter);
app.route('/api/admin/console', adminConsoleRouter);
app.route('/api/v1/smart-lists', smartListsRouter);
app.route('/api/v1/healthcare', healthcareRouter);

// Upload alias for Android multipart image upload
app.post('/api/upload/image', authMiddleware, async (c) => {
  try {
    const body = await c.req.parseBody();
    const file: any = body['image'] || body['file'];

    if (!file || typeof file === 'string') {
      return c.json({ success: false, error: 'Valid image file is required' }, 400);
    }

    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);

    if (bytes.length > 10 * 1024 * 1024) {
      return c.json({ success: false, error: 'File size exceeds 10MB limit' }, 400);
    }

    const user = c.get('user')!;
    const ext = file.name ? file.name.split('.').pop() || 'jpg' : 'jpg';
    const key = `products/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    if (c.env.MEDIA_BUCKET) {
      await c.env.MEDIA_BUCKET.put(key, bytes, {
        httpMetadata: { contentType: file.type || 'image/jpeg' },
        customMetadata: { ownerId: user.id }
      });
    }

    const url = `/media/${key}`;
    return c.json({
      success: true,
      url,
      filename: file.name || key,
      size: bytes.length,
      provider: 'r2'
    });
  } catch (err: any) {
    return c.json({ success: false, error: 'Upload failed', message: err.message }, 500);
  }
});

// ADMIN: Demo-only reset endpoint (strictly blocked in production)
app.post('/api/admin/demo/reset', authMiddleware, async (c) => {
  const user = c.get('user')!;
  if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
    return c.json({ error: 'Forbidden: Admin role required' }, 403);
  }
  if (!isDemoEnvironmentEnabled(c.env)) {
    return c.json({ error: 'Demo reset is strictly disabled in production', code: 'DEMO_RESET_FORBIDDEN' }, 403);
  }
  const prisma = c.get('prisma');
  try {
    const deletedLedger = await prisma.riderEarningLedger.deleteMany({
      where: { id: { startsWith: 'demo21-' } }
    });
    const deletedTasks = await prisma.deliveryTask.deleteMany({
      where: { id: { startsWith: 'demo21-' } }
    });
    const deletedOrders = await prisma.parentOrder.deleteMany({
      where: { id: { startsWith: 'demo21-' } }
    });
    const deletedCartItems = await prisma.cartItem.deleteMany({
      where: { productId: { startsWith: 'demo21-' } }
    });
    const resetProducts = await prisma.product.updateMany({
      where: { id: { startsWith: 'demo21-' }, environment: 'DEMO' },
      data: { stock: 50, isAvailable: true }
    });
    return c.json({
      success: true,
      environment: c.env.ENVIRONMENT || 'staging',
      deletedLedger: deletedLedger.count,
      deletedTasks: deletedTasks.count,
      deletedOrders: deletedOrders.count,
      deletedCartItems: deletedCartItems.count,
      resetProducts: resetProducts.count
    });
  } catch (err: any) {
    return c.json({ error: 'Demo reset failed' }, 500);
  }
});

app.route('/api/admin', adminApiRouter);

// Minimal non-PII error observability
app.onError((err, c) => {
  console.error(JSON.stringify({
    event: 'worker_exception',
    method: c.req.method,
    path: c.req.path,
    errorName: err?.name || 'Error'
  }));
  return c.json({ error: 'Internal server error' }, 500);
});

export default app;
