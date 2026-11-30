import { Hono } from 'hono';
import jwt from 'jsonwebtoken';
import type { Bindings, Variables } from '../worker';
import { getSecret } from '../worker';
import { GeospatialEngine } from '../core/geospatial';

export const smartListsRouter = new Hono<{ Bindings: Bindings; Variables: Variables }>();

const INDORE_DEFAULT_LAT = 22.7196;
const INDORE_DEFAULT_LNG = 75.8577;
const MIN_MOV_PAISE = 19900; // ₹199
const FREE_DELIVERY_PAISE = 29900; // ₹299
const DELIVERY_FEE_PAISE = 2500; // ₹25

const HINDI_SYNONYMS: Record<string, string> = {
  aata: 'atta',
  gehu: 'wheat atta',
  chawal: 'rice',
  basmati: 'basmati rice',
  toor: 'toor dal',
  arhar: 'toor dal',
  moong: 'moong dal',
  chana: 'chana dal',
  masoor: 'masoor dal',
  tel: 'oil',
  ghee: 'ghee',
  chini: 'sugar',
  shakkar: 'sugar',
  namak: 'salt',
  chai: 'tea',
  patti: 'tea',
  doodh: 'milk',
  dahi: 'curd',
  makkhan: 'butter',
  sabun: 'soap',
  poha: 'poha',
  besan: 'besan',
  sooji: 'sooji',
  rava: 'sooji',
  haldi: 'turmeric',
  mirch: 'chilli powder',
  jeera: 'cumin',
};

const KNOWN_BRANDS = [
  'aashirvaad', 'fortune', 'tata', 'amul', 'sanchi', 'surf excel', 'vim', 'india gate',
  'daawat', 'madhur', 'everest', 'mdh', 'catch', 'brooke bond', 'nescafe', 'maggi',
  'britannia', 'parle', 'haldiram', 'dettol', 'lizol', 'himalaya', 'dabur', 'patanjali',
  'saffola', 'kissan', 'quaker', 'kellogg',
];

async function requireCustomer(c: any) {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  try {
    const token = authHeader.split(' ')[1];
    const payload: any = jwt.verify(token, getSecret(c.env));
    const userId = payload.userId || payload.id;
    return await c.env.DB.prepare(`SELECT id, email, name, role FROM User WHERE id = ?`).bind(userId).first();
  } catch {
    return null;
  }
}

async function requireOwnedList(c: any, listId: string, userId: string) {
  const list = await c.env.DB.prepare(`SELECT * FROM SmartGroceryList WHERE id = ?`).bind(listId).first();
  if (!list) return { status: 404 as const, list: null };
  if (list.userId !== userId) return { status: 403 as const, list: null };
  return { status: 200 as const, list };
}

async function logAudit(db: any, listId: string, userId: string, action: string, details: string) {
  await db.prepare(`
    INSERT INTO SmartGroceryAuditLog (id, listId, userId, action, details)
    VALUES (?, ?, ?, ?, ?)
  `).bind(`sga-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, listId, userId, action, details).run().catch(() => {});
}

export function normalizeUnit(qty: number, rawUnit: string): { normalizedQty: number; normalizedUnit: string } {
  const u = (rawUnit || 'pack').toLowerCase().trim();
  if (u === 'kg' || u === 'kgs' || u === 'kilo' || u === 'kilogram') return { normalizedQty: qty * 1000, normalizedUnit: 'g' };
  if (u === 'g' || u === 'gm' || u === 'gms' || u === 'gram' || u === 'grams') return { normalizedQty: qty, normalizedUnit: 'g' };
  if (u === 'l' || u === 'ltr' || u === 'litre' || u === 'litres' || u === 'liter') return { normalizedQty: qty * 1000, normalizedUnit: 'ml' };
  if (u === 'ml') return { normalizedQty: qty, normalizedUnit: 'ml' };
  if (u === 'dozen' || u === 'doz' || u === 'dz') return { normalizedQty: qty * 12, normalizedUnit: 'pcs' };
  return { normalizedQty: qty, normalizedUnit: 'pcs' };
}

function parseLineToStructuredItem(rawLine: string): {
  productName: string;
  brand: string | null;
  quantity: number;
  unit: string;
  normalizedQty: number;
  normalizedUnit: string;
  packSize: string;
  writtenPricePaise: number | null;
  ocrConfidence: number;
  isAmbiguous: boolean;
  specialInstructions: string | null;
} {
  let clean = rawLine.replace(/^[\d.\-*•)\s]+/, '').trim();
  let writtenPricePaise: number | null = null;
  const priceMatch = clean.match(/(?:₹|rs\.?)\s*(\d+(?:\.\d{1,2})?)/i);
  if (priceMatch) {
    writtenPricePaise = Math.round(parseFloat(priceMatch[1]) * 100);
    clean = clean.replace(priceMatch[0], '').trim();
  }

  // Extract quantity + unit e.g. "10 kg", "5 litre", "2 packs", "500g"
  let quantity = 1;
  let unit = 'pack';
  const qtyMatch = clean.match(/(\d+(?:\.\d+)?)\s*(kg|kgs|kilo|g|gm|gms|l|ltr|litre|litres|liter|ml|dozen|doz|packs?|pcs|pieces|bottles?|jars?|boxes?)\b/i);
  if (qtyMatch) {
    quantity = parseFloat(qtyMatch[1]);
    unit = qtyMatch[2].toLowerCase().replace(/s$/, '');
    clean = clean.replace(qtyMatch[0], '').replace(/[-–:]+$/, '').trim();
  } else {
    const trailingNum = clean.match(/[-–:]\s*(\d+(?:\.\d+)?)$/);
    if (trailingNum) {
      quantity = parseFloat(trailingNum[1]);
      clean = clean.slice(0, trailingNum.index).trim();
    }
  }

  // Detect illegible / unclear entries (question marks, very short tokens, gibberish)
  const hasQuestion = /\?{2,}|illegible|unclear|\[\?\]/i.test(rawLine);
  const words = clean.toLowerCase().split(/\s+/).filter(Boolean);
  const mappedWords = words.map((w) => HINDI_SYNONYMS[w] || w);
  let productName = mappedWords.join(' ').replace(/[-–:]+/g, ' ').replace(/\s+/g, ' ').trim();

  let brand: string | null = null;
  for (const b of KNOWN_BRANDS) {
    if (productName.toLowerCase().includes(b)) {
      brand = b.replace(/\b\w/g, (c) => c.toUpperCase());
      break;
    }
  }

  const isAmbiguous = hasQuestion || productName.length < 3 || /^[^a-z]+$/i.test(productName);
  const ocrConfidence = hasQuestion ? 0.35 : isAmbiguous ? 0.55 : 0.94;
  const displayName = productName
    ? productName.replace(/\b\w/g, (c) => c.toUpperCase())
    : rawLine.trim();
  const norm = normalizeUnit(quantity, unit);

  return {
    productName: displayName,
    brand,
    quantity,
    unit,
    normalizedQty: norm.normalizedQty,
    normalizedUnit: norm.normalizedUnit,
    packSize: `${quantity} ${unit}`,
    writtenPricePaise,
    ocrConfidence,
    isAmbiguous,
    specialInstructions: isAmbiguous ? 'Please confirm illegible or partial entry' : null,
  };
}

async function runGeminiOcrIfConfigured(env: any, bytes: Uint8Array, mimeType: string): Promise<string | null> {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) return null;
  let binary = '';
  const chunk = 8192;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  const b64 = btoa(binary);

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(15000),
          body: JSON.stringify({
            contents: [{
              parts: [
                {
                  text: 'Transcribe this Indian grocery list (English, Hindi, or mixed). Output one item per line in the format: "Product Name - Quantity Unit". If a word is illegible, mark it with "[?]". Do not invent items.'
                },
                { inline_data: { mime_type: mimeType, data: b64 } }
              ]
            }]
          })
        }
      );
      if (resp.ok) {
        const data: any = await resp.json();
        return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
      }
      if (resp.status < 500) return null;
    } catch (err) {
      if (attempt === 1) {
        console.warn('Gemini OCR failed after retry:', err);
        return null;
      }
    }
  }
  return null;
}

// GET /api/v1/smart-lists/autocomplete — Live catalogue suggestions (never invents products)
smartListsRouter.get('/autocomplete', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const q = String(c.req.query('q') || '').trim().toLowerCase();
  if (q.length < 2) return c.json({ suggestions: [] });

  const like = `%${q}%`;
  const res = await c.env.DB.prepare(`
    SELECT p.id as productId, p.name, p.brand, p.packageSize, p.pricePaise, p.stock, p.imageUrl,
           s.id as storeId, s.name as storeName
    FROM Product p
    JOIN Store s ON p.storeId = s.id
    WHERE p.isAvailable = 1 AND p.stock > 0 AND s.isOpen = 1 AND LOWER(s.city) = 'indore'
      AND (LOWER(p.name) LIKE ? OR LOWER(COALESCE(p.brand, '')) LIKE ?)
    ORDER BY p.pricePaise ASC
    LIMIT 12
  `).bind(like, like).all();

  return c.json({ suggestions: res.results || [] });
});

// GET/PUT/DELETE /api/v1/smart-lists/preferences — Customer-approved Preferences Memory
smartListsRouter.get('/preferences', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const row: any = await c.env.DB.prepare(`SELECT * FROM SmartGroceryPreference WHERE userId = ?`).bind(user.id).first();
  if (!row) {
    return c.json({
      preferences: {
        preferredBrands: [],
        preferredSizes: {},
        regularQuantities: {},
        preferredMerchants: [],
        vegOnly: false,
        suggestionsEnabled: true,
      },
    });
  }
  return c.json({
    preferences: {
      preferredBrands: JSON.parse(row.preferredBrandsJson || '[]'),
      preferredSizes: JSON.parse(row.preferredSizesJson || '{}'),
      regularQuantities: JSON.parse(row.regularQuantitiesJson || '{}'),
      preferredMerchants: JSON.parse(row.preferredMerchantsJson || '[]'),
      vegOnly: Boolean(row.vegOnly),
      suggestionsEnabled: Boolean(row.suggestionsEnabled),
      updatedAt: row.updatedAt,
    },
  });
});

smartListsRouter.put('/preferences', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const body = await c.req.json().catch(() => ({}));
  const preferredBrands = JSON.stringify(Array.isArray(body.preferredBrands) ? body.preferredBrands.slice(0, 20) : []);
  const preferredSizes = JSON.stringify(body.preferredSizes && typeof body.preferredSizes === 'object' ? body.preferredSizes : {});
  const regularQuantities = JSON.stringify(body.regularQuantities && typeof body.regularQuantities === 'object' ? body.regularQuantities : {});
  const preferredMerchants = JSON.stringify(Array.isArray(body.preferredMerchants) ? body.preferredMerchants.slice(0, 15) : []);
  const vegOnly = body.vegOnly ? 1 : 0;
  const suggestionsEnabled = body.suggestionsEnabled === false ? 0 : 1;

  await c.env.DB.prepare(`
    INSERT INTO SmartGroceryPreference (userId, preferredBrandsJson, preferredSizesJson, regularQuantitiesJson, preferredMerchantsJson, vegOnly, suggestionsEnabled, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(userId) DO UPDATE SET
      preferredBrandsJson = excluded.preferredBrandsJson,
      preferredSizesJson = excluded.preferredSizesJson,
      regularQuantitiesJson = excluded.regularQuantitiesJson,
      preferredMerchantsJson = excluded.preferredMerchantsJson,
      vegOnly = excluded.vegOnly,
      suggestionsEnabled = excluded.suggestionsEnabled,
      updatedAt = CURRENT_TIMESTAMP
  `).bind(user.id, preferredBrands, preferredSizes, regularQuantities, preferredMerchants, vegOnly, suggestionsEnabled).run();

  return c.json({ success: true });
});

smartListsRouter.delete('/preferences', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  await c.env.DB.prepare(`DELETE FROM SmartGroceryPreference WHERE userId = ?`).bind(user.id).run();
  return c.json({ success: true });
});

// GET /api/v1/smart-lists — List saved lists + Budget Guardian + Reorder Suggestions
smartListsRouter.get('/', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);

  const db = c.env.DB;
  const [listsRes, spendRes, historyRes, pastItemsRes] = await Promise.all([
    db.prepare(`SELECT * FROM SmartGroceryList WHERE userId = ? ORDER BY updatedAt DESC LIMIT 25`).bind(user.id).all(),
    db.prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN strftime('%Y-%m', createdAt) = strftime('%Y-%m', 'now') THEN totalAmountPaise ELSE 0 END), 0) as currentMonthPaise,
        COALESCE(SUM(CASE WHEN strftime('%Y-%m', createdAt) = strftime('%Y-%m', 'now', '-1 month') THEN totalAmountPaise ELSE 0 END), 0) as prevMonthPaise
      FROM "Order"
      WHERE customerId = ? AND status != 'CANCELLED'
    `).bind(user.id).first(),
    db.prepare(`
      SELECT strftime('%Y-%m', createdAt) as month, COALESCE(SUM(totalAmountPaise), 0) as totalPaise
      FROM "Order"
      WHERE customerId = ? AND status != 'CANCELLED'
      GROUP BY strftime('%Y-%m', createdAt)
      ORDER BY month DESC
      LIMIT 4
    `).bind(user.id).all(),
    db.prepare(`
      SELECT sgi.productName, sgi.brand, sgi.quantity, sgi.unit, sgi.packSize, sgi.writtenPricePaise,
             sgi.selectedProductId, p.pricePaise as livePricePaise, p.packageSize as livePackSize, p.name as liveName
      FROM SmartGroceryItem sgi
      JOIN SmartGroceryList sgl ON sgi.listId = sgl.id
      LEFT JOIN Product p ON sgi.selectedProductId = p.id
      WHERE sgl.userId = ? AND sgi.isApproved = 1
      ORDER BY sgi.updatedAt DESC
      LIMIT 25
    `).bind(user.id).all(),
  ]);

  const lists = (listsRes.results || []) as any[];
  const pastItems = (pastItemsRes.results || []) as any[];
  const increases: any[] = [];
  const decreases: any[] = [];
  const seenReplenish = new Set<string>();
  const replenishmentRecommendations: any[] = [];
  const preferredBrandsSet = new Set<string>();

  for (const row of pastItems) {
    if (row.brand) preferredBrandsSet.add(String(row.brand));
    const repKey = String(row.productName || '').toLowerCase();
    if (repKey && !seenReplenish.has(repKey) && replenishmentRecommendations.length < 6) {
      seenReplenish.add(repKey);
      replenishmentRecommendations.push({
        productName: row.productName,
        brand: row.brand || null,
        quantity: row.quantity || 1,
        unit: row.unit || 'pack',
      });
    }
    // Only report price movement when comparing equivalent packSize & product
    if (
      row.writtenPricePaise &&
      row.livePricePaise &&
      row.packSize &&
      row.livePackSize &&
      String(row.packSize).toLowerCase() === String(row.livePackSize).toLowerCase()
    ) {
      const diff = Number(row.livePricePaise) - Number(row.writtenPricePaise);
      if (diff > 0) {
        increases.push({ productName: row.liveName || row.productName, deltaPaise: diff, packSize: row.livePackSize });
      } else if (diff < 0) {
        decreases.push({ productName: row.liveName || row.productName, deltaPaise: Math.abs(diff), packSize: row.livePackSize });
      }
    }
  }

  const prefRow: any = await db.prepare(`SELECT suggestionsEnabled FROM SmartGroceryPreference WHERE userId = ?`).bind(user.id).first();
  const suggestionsEnabled = prefRow ? Boolean(prefRow.suggestionsEnabled) : true;

  const reorderSuggestions: Array<{ type: string; message: string; sourceListId?: string }> = [];
  if (suggestionsEnabled) {
    if (lists.length > 0) {
      reorderSuggestions.push({
        type: 'MONTHLY_READY',
        message: 'Your monthly grocery list is ready.',
        sourceListId: lists[0].id,
      });
      reorderSuggestions.push({
        type: 'REORDER_PREVIOUS',
        message: `Reorder your previous shopping list (${lists[0].title}).`,
        sourceListId: lists[0].id,
      });
    }
    if (replenishmentRecommendations.length > 0) {
      reorderSuggestions.push({
        type: 'FREQUENT_ITEMS',
        message: `Based on your purchase history, you may want to restock ${replenishmentRecommendations
          .slice(0, 3)
          .map((r) => r.productName)
          .join(', ')}.`,
      });
    }
    if (increases.length > 0 || decreases.length > 0) {
      reorderSuggestions.push({
        type: 'PRICE_MOVEMENT',
        message: 'Some items from your previous list have changed in price.',
      });
    }
  }

  return c.json({
    lists,
    reorderSuggestions,
    budgetGuardian: {
      currentMonthSpendPaise: Number(spendRes?.currentMonthPaise || 0),
      previousMonthSpendPaise: Number(spendRes?.prevMonthPaise || 0),
      monthlyHistory: (historyRes.results || []).reverse(),
      priceMovements: { increases, decreases },
      replenishmentRecommendations,
      preferences: {
        preferredStrategy: lists[0]?.strategy || 'LOWEST_COST',
        monthlyBudgetPaise: lists[0]?.monthlyBudgetPaise || 800000,
        preferredBrands: Array.from(preferredBrandsSet).slice(0, 6),
      },
    },
  });
});

// POST /api/v1/smart-lists/:id/duplicate — Server-side duplicate for cross-device sync
smartListsRouter.post('/:id/duplicate', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const id = c.req.param('id');
  const owned = await requireOwnedList(c, id, user.id);
  if (!owned.list) return c.json({ error: 'Forbidden or not found' }, owned.status);

  const newId = `sgl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const newTitle = `${owned.list.title} (Copy)`.slice(0, 80);
  await c.env.DB.prepare(`
    INSERT INTO SmartGroceryList (id, userId, title, status, monthlyBudgetPaise)
    VALUES (?, ?, ?, 'EXTRACTED', ?)
  `).bind(newId, user.id, newTitle, owned.list.monthlyBudgetPaise || 800000).run();

  const srcItems = await c.env.DB.prepare(`SELECT * FROM SmartGroceryItem WHERE listId = ? ORDER BY sortOrder ASC`).bind(id).all();
  for (const it of (srcItems.results || []) as any[]) {
    const itemId = `sgi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    await c.env.DB.prepare(`
      INSERT INTO SmartGroceryItem (
        id, listId, rawText, productName, brand, quantity, unit, normalizedQty, normalizedUnit,
        packSize, isEssential, isApproved, sortOrder
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `).bind(
      itemId, newId, it.rawText, it.productName, it.brand, it.quantity, it.unit,
      it.normalizedQty, it.normalizedUnit, it.packSize, it.isEssential, it.sortOrder
    ).run();
  }
  await logAudit(c.env.DB, newId, user.id, 'DUPLICATE_LIST', `Duplicated from ${id}`);
  const created = await c.env.DB.prepare(`SELECT * FROM SmartGroceryList WHERE id = ?`).bind(newId).first();
  return c.json({ list: created }, 201);
});

// POST /api/v1/smart-lists — Create a Smart Grocery List
smartListsRouter.post('/', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);

  const body = await c.req.json().catch(() => ({}));
  const id = `sgl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const title = String(body.title || 'Monthly Grocery List').trim().slice(0, 80);
  const monthlyBudgetPaise = Math.max(100000, Number(body.monthlyBudgetPaise || 800000));

  await c.env.DB.prepare(`
    INSERT INTO SmartGroceryList (id, userId, title, status, monthlyBudgetPaise)
    VALUES (?, ?, ?, 'DRAFT', ?)
  `).bind(id, user.id, title, monthlyBudgetPaise).run();

  await logAudit(c.env.DB, id, user.id, 'CREATE_LIST', title);
  const list = await c.env.DB.prepare(`SELECT * FROM SmartGroceryList WHERE id = ?`).bind(id).first();
  return c.json({ list }, 201);
});

// GET /api/v1/smart-lists/:id
smartListsRouter.get('/:id', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);

  const id = c.req.param('id');
  const owned = await requireOwnedList(c, id, user.id);
  if (!owned.list) return c.json({ error: owned.status === 404 ? 'List not found' : 'Forbidden' }, owned.status);

  const [uploads, items, logs] = await Promise.all([
    c.env.DB.prepare(`SELECT id, listId, fileName, mimeType, sizeBytes, pageCount, qualityStatus, ocrStatus, createdAt FROM SmartGroceryUpload WHERE listId = ? ORDER BY createdAt DESC`).bind(id).all(),
    c.env.DB.prepare(`SELECT * FROM SmartGroceryItem WHERE listId = ? ORDER BY sortOrder ASC, createdAt ASC`).bind(id).all(),
    c.env.DB.prepare(`SELECT * FROM SmartGroceryAuditLog WHERE listId = ? ORDER BY createdAt DESC LIMIT 20`).bind(id).all(),
  ]);

  return c.json({
    list: owned.list,
    uploads: uploads.results || [],
    items: items.results || [],
    auditLogs: logs.results || [],
  });
});

// PATCH /api/v1/smart-lists/:id
smartListsRouter.patch('/:id', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const id = c.req.param('id');
  const owned = await requireOwnedList(c, id, user.id);
  if (!owned.list) return c.json({ error: 'Forbidden or not found' }, owned.status);

  const body = await c.req.json();
  const title = body.title ? String(body.title).trim().slice(0, 80) : owned.list.title;
  const budget = body.monthlyBudgetPaise ? Number(body.monthlyBudgetPaise) : owned.list.monthlyBudgetPaise;
  await c.env.DB.prepare(`UPDATE SmartGroceryList SET title = ?, monthlyBudgetPaise = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?`)
    .bind(title, budget, id).run();
  return c.json({ success: true, title, monthlyBudgetPaise: budget });
});

// DELETE /api/v1/smart-lists/:id
smartListsRouter.delete('/:id', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const id = c.req.param('id');
  const owned = await requireOwnedList(c, id, user.id);
  if (!owned.list) return c.json({ error: 'Forbidden or not found' }, owned.status);

  const uploads = await c.env.DB.prepare(`SELECT r2Key FROM SmartGroceryUpload WHERE listId = ?`).bind(id).all();
  for (const u of (uploads.results || []) as any[]) {
    if (c.env.MEDIA_BUCKET && u.r2Key) {
      await c.env.MEDIA_BUCKET.delete(u.r2Key).catch(() => {});
    }
  }
  await c.env.DB.prepare(`DELETE FROM SmartGroceryItem WHERE listId = ?`).bind(id).run();
  await c.env.DB.prepare(`DELETE FROM SmartGroceryUpload WHERE listId = ?`).bind(id).run();
  await c.env.DB.prepare(`DELETE FROM SmartGroceryList WHERE id = ?`).bind(id).run();
  return c.json({ success: true });
});

// POST /api/v1/smart-lists/:id/uploads — Authenticated private R2 upload
smartListsRouter.post('/:id/uploads', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const id = c.req.param('id');
  const owned = await requireOwnedList(c, id, user.id);
  if (!owned.list) return c.json({ error: 'Forbidden or not found' }, owned.status);

  const formData = await c.req.formData();
  const file = formData.get('file');
  if (!file || typeof file === 'string') {
    return c.json({ error: 'Valid JPG, PNG, or PDF file is required' }, 400);
  }
  const allowedMimes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'application/pdf']);
  if (!allowedMimes.has(file.type)) {
    return c.json({ error: `Unsupported file type (${file.type}). Allowed: JPG, JPEG, PNG, PDF.` }, 400);
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.length > 10 * 1024 * 1024) {
    return c.json({ error: 'File exceeds 10 MB limit. Please compress or crop and retry.' }, 400);
  }
  if (bytes.length < 512) {
    return c.json({ error: 'Uploaded file appears empty or corrupted.' }, 400);
  }

  const ext = file.type === 'application/pdf' ? 'pdf' : file.type === 'image/png' ? 'png' : 'jpg';
  const uploadId = `sgu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const r2Key = `private/smart-lists/${user.id}/${id}/${uploadId}.${ext}`;

  if (c.env.MEDIA_BUCKET) {
    await c.env.MEDIA_BUCKET.put(r2Key, bytes, {
      httpMetadata: { contentType: file.type },
      customMetadata: { userId: user.id, listId: id },
    });
  }

  const pageCount = Number(formData.get('pageCount') || 1);
  const qualityStatus = bytes.length < 8000 && ext !== 'pdf' ? 'LOW_RESOLUTION' : 'OK';

  await c.env.DB.prepare(`
    INSERT INTO SmartGroceryUpload (id, listId, userId, r2Key, fileName, mimeType, sizeBytes, pageCount, qualityStatus, ocrStatus)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'UPLOADED')
  `).bind(uploadId, id, user.id, r2Key, file.name || `list.${ext}`, file.type, bytes.length, pageCount, qualityStatus).run();

  await logAudit(c.env.DB, id, user.id, 'UPLOAD_DOCUMENT', `${file.name} (${bytes.length} bytes)`);
  return c.json({
    upload: { id: uploadId, listId: id, fileName: file.name, mimeType: file.type, sizeBytes: bytes.length, qualityStatus },
  }, 201);
});

// GET /api/v1/smart-lists/:id/uploads/:uploadId/file — Authenticated private retrieval
smartListsRouter.get('/:id/uploads/:uploadId/file', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const id = c.req.param('id');
  const uploadId = c.req.param('uploadId');
  const owned = await requireOwnedList(c, id, user.id);
  if (!owned.list) return c.json({ error: 'Forbidden' }, owned.status);

  const up = await c.env.DB.prepare(`SELECT * FROM SmartGroceryUpload WHERE id = ? AND listId = ?`).bind(uploadId, id).first();
  if (!up) return c.json({ error: 'Upload not found' }, 404);
  const obj = await c.env.MEDIA_BUCKET?.get(up.r2Key);
  if (!obj) return c.json({ error: 'File missing in storage' }, 404);

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set('Cache-Control', 'private, max-age=3600');
  return new Response(obj.body, { headers });
});

// DELETE /api/v1/smart-lists/:id/uploads/:uploadId — Delete individual uploaded file
smartListsRouter.delete('/:id/uploads/:uploadId', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const id = c.req.param('id');
  const uploadId = c.req.param('uploadId');
  const owned = await requireOwnedList(c, id, user.id);
  if (!owned.list) return c.json({ error: 'Forbidden' }, owned.status);

  const up = await c.env.DB.prepare(`SELECT r2Key FROM SmartGroceryUpload WHERE id = ? AND listId = ?`).bind(uploadId, id).first();
  if (!up) return c.json({ error: 'Upload not found' }, 404);
  if (c.env.MEDIA_BUCKET && up.r2Key) {
    await c.env.MEDIA_BUCKET.delete(up.r2Key).catch(() => {});
  }
  await c.env.DB.prepare(`DELETE FROM SmartGroceryUpload WHERE id = ? AND listId = ?`).bind(uploadId, id).run();
  await logAudit(c.env.DB, id, user.id, 'DELETE_UPLOAD', uploadId);
  return c.json({ success: true });
});

// POST /api/v1/smart-lists/:id/process — OCR + Structured Extraction
smartListsRouter.post('/:id/process', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const id = c.req.param('id');
  const owned = await requireOwnedList(c, id, user.id);
  if (!owned.list) return c.json({ error: 'Forbidden or not found' }, owned.status);

  const body = await c.req.json().catch(() => ({}));
  let rawText = String(body.rawText || '').trim();
  const uploadId = body.uploadId ? String(body.uploadId) : null;

  // If no rawText provided, check uploaded file in R2 and run Gemini Vision OCR if configured
  if (!rawText && uploadId) {
    const up = await c.env.DB.prepare(`SELECT * FROM SmartGroceryUpload WHERE id = ? AND listId = ?`).bind(uploadId, id).first();
    if (up && c.env.MEDIA_BUCKET) {
      const obj = await c.env.MEDIA_BUCKET.get(up.r2Key);
      if (obj) {
        const bytes = new Uint8Array(await obj.arrayBuffer());
        const aiText = await runGeminiOcrIfConfigured(c.env, bytes, up.mimeType);
        if (aiText) rawText = aiText;
      }
      await c.env.DB.prepare(`UPDATE SmartGroceryUpload SET ocrStatus = ?, rawOcrText = ? WHERE id = ?`)
        .bind(rawText ? 'COMPLETED' : 'NEEDS_TEXT_CONFIRMATION', rawText || null, uploadId).run();
    }
  }

  if (!rawText) {
    return c.json({
      error: 'No readable OCR text found. Please enter or confirm list items manually, or upload a clearer photo.',
      requiresManualEntry: true,
    }, 422);
  }

  const lines = rawText.split(/\r?\n|;/).map((l) => l.trim()).filter((l) => l.length > 0);
  // Deduplicate identical normalized product lines while counting duplicates
  const seenKeys = new Set<string>();
  const insertedItems: any[] = [];
  let duplicatesRemoved = 0;

  await c.env.DB.prepare(`DELETE FROM SmartGroceryItem WHERE listId = ?`).bind(id).run();

  let orderIdx = 0;
  for (const line of lines) {
    const parsed = parseLineToStructuredItem(line);
    const dedupKey = `${parsed.productName.toLowerCase()}|${parsed.normalizedUnit}`;
    if (seenKeys.has(dedupKey)) {
      duplicatesRemoved += 1;
      continue;
    }
    seenKeys.add(dedupKey);
    orderIdx += 1;
    const itemId = `sgi-${Date.now()}-${orderIdx}-${Math.random().toString(36).slice(2, 5)}`;

    await c.env.DB.prepare(`
      INSERT INTO SmartGroceryItem (
        id, listId, rawText, productName, brand, quantity, unit, normalizedQty, normalizedUnit,
        packSize, writtenPricePaise, specialInstructions, ocrConfidence, isAmbiguous, sortOrder
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      itemId, id, line, parsed.productName, parsed.brand, parsed.quantity, parsed.unit,
      parsed.normalizedQty, parsed.normalizedUnit, parsed.packSize, parsed.writtenPricePaise,
      parsed.specialInstructions, parsed.ocrConfidence, parsed.isAmbiguous ? 1 : 0, orderIdx
    ).run();

    insertedItems.push({ id: itemId, listId: id, rawText: line, ...parsed });
  }

  await c.env.DB.prepare(`UPDATE SmartGroceryList SET status = 'EXTRACTED', updatedAt = CURRENT_TIMESTAMP WHERE id = ?`).bind(id).run();
  await logAudit(c.env.DB, id, user.id, 'EXTRACT_ITEMS', `${insertedItems.length} items extracted (${duplicatesRemoved} duplicates merged)`);
  return c.json({
    items: insertedItems,
    duplicatesRemoved,
    structuredSchema: {
      items: insertedItems.map((it) => ({
        product_name: it.productName,
        brand: it.brand ?? null,
        quantity: it.quantity,
        unit: it.unit,
        confidence: it.ocrConfidence,
        needs_confirmation: Boolean(it.isAmbiguous),
      })),
    },
  });
});

// GET /api/v1/smart-lists/:id/extraction
smartListsRouter.get('/:id/extraction', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const id = c.req.param('id');
  const owned = await requireOwnedList(c, id, user.id);
  if (!owned.list) return c.json({ error: 'Forbidden' }, owned.status);
  const items = await c.env.DB.prepare(`SELECT * FROM SmartGroceryItem WHERE listId = ? ORDER BY sortOrder ASC`).bind(id).all();
  return c.json({ list: owned.list, items: items.results || [] });
});

// POST /api/v1/smart-lists/:id/items — Add item manually
smartListsRouter.post('/:id/items', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const id = c.req.param('id');
  const owned = await requireOwnedList(c, id, user.id);
  if (!owned.list) return c.json({ error: 'Forbidden' }, owned.status);

  const body = await c.req.json();
  const productName = String(body.productName || '').trim();
  if (!productName) return c.json({ error: 'productName is required' }, 400);
  const quantity = Number(body.quantity || 1);
  const unit = String(body.unit || 'pack');
  const norm = normalizeUnit(quantity, unit);
  const itemId = `sgi-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;

  await c.env.DB.prepare(`
    INSERT INTO SmartGroceryItem (id, listId, rawText, productName, brand, quantity, unit, normalizedQty, normalizedUnit, packSize, ocrConfidence, isAmbiguous, isEssential)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1.0, 0, ?)
  `).bind(itemId, id, productName, productName, body.brand || null, quantity, unit, norm.normalizedQty, norm.normalizedUnit, `${quantity} ${unit}`, body.isEssential === false ? 0 : 1).run();

  const item = await c.env.DB.prepare(`SELECT * FROM SmartGroceryItem WHERE id = ?`).bind(itemId).first();
  return c.json({ item }, 201);
});

// PATCH /api/v1/smart-lists/:id/items/:itemId
smartListsRouter.patch('/:id/items/:itemId', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const id = c.req.param('id');
  const itemId = c.req.param('itemId');
  const owned = await requireOwnedList(c, id, user.id);
  if (!owned.list) return c.json({ error: 'Forbidden' }, owned.status);

  const existing = await c.env.DB.prepare(`SELECT * FROM SmartGroceryItem WHERE id = ? AND listId = ?`).bind(itemId, id).first();
  if (!existing) return c.json({ error: 'Item not found' }, 404);

  const body = await c.req.json();
  const productName = body.productName !== undefined ? String(body.productName).trim() : existing.productName;
  const brand = body.brand !== undefined ? body.brand : existing.brand;
  const quantity = body.quantity !== undefined ? Number(body.quantity) : existing.quantity;
  const unit = body.unit !== undefined ? String(body.unit) : existing.unit;
  const norm = normalizeUnit(quantity, unit);
  const isAmbiguous = body.isAmbiguous !== undefined ? (body.isAmbiguous ? 1 : 0) : existing.isAmbiguous;
  const isEssential = body.isEssential !== undefined ? (body.isEssential ? 1 : 0) : existing.isEssential;
  const isApproved = body.isApproved !== undefined ? (body.isApproved ? 1 : 0) : existing.isApproved;
  const selectedProductId = body.selectedProductId !== undefined ? body.selectedProductId : existing.selectedProductId;
  const selectedStoreId = body.selectedStoreId !== undefined ? body.selectedStoreId : existing.selectedStoreId;
  const substitutionStatus = body.substitutionStatus !== undefined ? body.substitutionStatus : existing.substitutionStatus;

  await c.env.DB.prepare(`
    UPDATE SmartGroceryItem
    SET productName = ?, brand = ?, quantity = ?, unit = ?, normalizedQty = ?, normalizedUnit = ?,
        packSize = ?, isAmbiguous = ?, isEssential = ?, isApproved = ?,
        selectedProductId = ?, selectedStoreId = ?, substitutionStatus = ?, updatedAt = CURRENT_TIMESTAMP
    WHERE id = ?
  `).bind(
    productName, brand, quantity, unit, norm.normalizedQty, norm.normalizedUnit,
    `${quantity} ${unit}`, isAmbiguous, isEssential, isApproved,
    selectedProductId, selectedStoreId, substitutionStatus, itemId
  ).run();

  const updated = await c.env.DB.prepare(`SELECT * FROM SmartGroceryItem WHERE id = ?`).bind(itemId).first();
  return c.json({ item: updated });
});

// DELETE /api/v1/smart-lists/:id/items/:itemId
smartListsRouter.delete('/:id/items/:itemId', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const id = c.req.param('id');
  const itemId = c.req.param('itemId');
  const owned = await requireOwnedList(c, id, user.id);
  if (!owned.list) return c.json({ error: 'Forbidden' }, owned.status);
  await c.env.DB.prepare(`DELETE FROM SmartGroceryItem WHERE id = ? AND listId = ?`).bind(itemId, id).run();
  return c.json({ success: true });
});

// Helper: Fetch eligible Indore products & scores for matching & comparison
async function findLiveMatchesForItems(db: any, items: any[], lat: number, lng: number) {
  const storesRes = await db.prepare(`SELECT * FROM Store WHERE LOWER(city) = 'indore' AND isOpen = 1`).all();
  const eligibleStores = (storesRes.results || []).filter((s: any) => {
    const dist = GeospatialEngine.calculateDistanceKm(
      { latitude: s.latitude || INDORE_DEFAULT_LAT, longitude: s.longitude || INDORE_DEFAULT_LNG },
      { latitude: lat, longitude: lng }
    );
    const radius = Number(s.serviceRadiusKm || 3);
    s._distanceKm = Number(dist.toFixed(2));
    return dist <= radius; // Respect configured Indore store serviceability radius
  });
  const storeMap = new Map(eligibleStores.map((s: any) => [s.id, s]));

  const prodRes = await db.prepare(`
    SELECT id, storeId, name, brand, category, packageSize, pricePaise, mrpPaise, stock, isAvailable, imageUrl, updatedAt
    FROM Product
    WHERE isAvailable = 1
    LIMIT 1200
  `).all();
  const allProducts = (prodRes.results || []).filter((p: any) => storeMap.has(p.storeId));

  const results = items.map((item: any) => {
    const terms = String(item.productName || '').toLowerCase().split(/\s+/).filter((t: string) => t.length > 2);
    const prefBrand = (item.brand || '').toLowerCase();
    const itemNorm = normalizeUnit(Number(item.quantity || 1), String(item.unit || 'pack'));

    const scored = allProducts.map((p: any) => {
      const pName = String(p.name || '').toLowerCase();
      const pBrand = String(p.brand || '').toLowerCase();
      let termHits = 0;
      for (const t of terms) {
        if (pName.includes(t)) termHits += 1;
      }
      const isExactBrand = Boolean(prefBrand && (pBrand.includes(prefBrand) || pName.includes(prefBrand)));
      if (termHits === 0 && !isExactBrand) return null;

      const store: any = storeMap.get(p.storeId);
      const packMatch = String(p.packageSize || p.name).match(/(\d+(?:\.\d+)?)\s*(kg|g|gm|l|ltr|ml|dozen|pcs|pack|box|boxes)/i);
      let prodNormQty = 1;
      let prodNormUnit = 'pack';
      if (packMatch) {
        const pn = normalizeUnit(parseFloat(packMatch[1]), packMatch[2]);
        prodNormQty = pn.normalizedQty;
        prodNormUnit = pn.normalizedUnit;
      }
      const isExactPackSize = Math.abs(prodNormQty - itemNorm.normalizedQty) < 0.01 && prodNormUnit === itemNorm.normalizedUnit;
      const isEquivalentUnit = prodNormUnit === itemNorm.normalizedUnit;
      const isExactPhrase = pName.includes(String(item.productName || '').toLowerCase());

      // Priority scoring: 1. Exact brand+product, 2. Variant/phrase, 3. Exact pack size, 4. Equivalent unit
      let score = termHits * 3;
      if (isExactBrand) score += 8;
      if (isExactPhrase) score += 4;
      if (isExactPackSize) score += 5;
      else if (isEquivalentUnit) score += 2;

      const unitPricePaisePer100 = prodNormQty > 0 ? Math.round((p.pricePaise / prodNormQty) * 100) : p.pricePaise;
      const discountPct = p.mrpPaise > p.pricePaise ? Math.round(((p.mrpPaise - p.pricePaise) / p.mrpPaise) * 100) : 0;

      const reasonParts: string[] = [];
      if (isExactBrand) reasonParts.push('Exact brand');
      if (termHits > 0) reasonParts.push('Product match');
      if (isExactPackSize) reasonParts.push('Exact pack size');
      else if (isEquivalentUnit) reasonParts.push('Equivalent unit');

      const updatedMs = p.updatedAt ? Date.parse(p.updatedAt) : 0;
      const isStalePrice = !updatedMs || Date.now() - updatedMs > 7 * 24 * 60 * 60 * 1000;
      const distKm = Number(store?._distanceKm ?? 1.5);
      const etaMinutes = distKm <= 1.2 ? 15 : distKm <= 2.5 ? 25 : 35;

      return {
        productId: p.id,
        storeId: p.storeId,
        storeName: store?.name || 'Indore Store',
        locality: store?.addressLine || 'Indore',
        productName: p.name,
        brand: p.brand || 'Local',
        variant: p.packageSize || 'Standard',
        packageSize: p.packageSize || 'Standard',
        imageUrl: p.imageUrl,
        pricePaise: p.pricePaise,
        mrpPaise: p.mrpPaise,
        discountPct,
        unitPricePaisePer100,
        stock: p.stock,
        stockStatus: p.stock > 0 ? 'IN_STOCK' : 'OUT_OF_STOCK',
        storeOperatingStatus: store?.isOpen ? 'OPEN' : 'CLOSED',
        deliveryEligible: true,
        inStock: p.stock > 0,
        distanceKm: distKm,
        etaMinutes,
        deliveryEta: `${etaMinutes - 5}–${etaMinutes} min`,
        verifiedAt: p.updatedAt || new Date().toISOString(),
        isStalePrice,
        matchScore: score,
        matchReason: reasonParts.join(' + ') || 'Catalogue candidate',
        isExactBrand,
        isExactPackSize,
      };
    }).filter(Boolean) as any[];

    scored.sort((a, b) => {
      if (b.inStock !== a.inStock) return Number(b.inStock) - Number(a.inStock);
      if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
      return a.pricePaise - b.pricePaise;
    });

    const inStockQuotes = scored.filter((s) => s.inStock);
    // Never silently replace a requested brand with another brand as bestMatch
    const brandFiltered = prefBrand ? inStockQuotes.filter((s) => s.isExactBrand) : inStockQuotes;
    const bestExact = brandFiltered[0] || null;
    const alternatives = bestExact
      ? inStockQuotes.filter((s) => s.productId !== bestExact.productId).slice(0, 4)
      : inStockQuotes.slice(0, 4);

    const matchConfidence = bestExact ? Math.min(0.99, 0.50 + bestExact.matchScore * 0.04) : 0;
    const confidenceTier = matchConfidence >= 0.85 ? 'HIGH' : matchConfidence >= 0.65 ? 'MEDIUM' : 'LOW';
    const matchReason = bestExact
      ? bestExact.matchReason
      : prefBrand && inStockQuotes.length > 0
      ? `Requested brand "${item.brand}" unavailable — customer approval required for alternatives`
      : scored.length > 0
      ? 'Out of stock in eligible Indore stores'
      : 'No matching catalogue product found';
    const availability = bestExact ? 'IN_STOCK' : scored.length > 0 ? 'OUT_OF_STOCK' : 'NOT_FOUND';

    return {
      item,
      matchConfidence,
      confidenceTier,
      matchReason,
      availability,
      bestMatch: bestExact,
      merchantQuotes: brandFiltered.slice(0, 6),
      alternatives,
    };
  });

  return { results, storeMap };
}

// POST /api/v1/smart-lists/:id/match-products & /compare-prices
smartListsRouter.post('/:id/match-products', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const id = c.req.param('id');
  const owned = await requireOwnedList(c, id, user.id);
  if (!owned.list) return c.json({ error: 'Forbidden' }, owned.status);

  const body = await c.req.json().catch(() => ({}));
  const lat = Number(body.lat || INDORE_DEFAULT_LAT);
  const lng = Number(body.lng || INDORE_DEFAULT_LNG);
  const itemsRes = await c.env.DB.prepare(`SELECT * FROM SmartGroceryItem WHERE listId = ? ORDER BY sortOrder ASC`).bind(id).all();
  const { results } = await findLiveMatchesForItems(c.env.DB, itemsRes.results || [], lat, lng);

  for (const r of results) {
    await c.env.DB.prepare(`
      UPDATE SmartGroceryItem
      SET matchConfidence = ?, matchedProductId = ?, matchedStoreId = ?,
          selectedProductId = COALESCE(selectedProductId, ?),
          selectedStoreId = COALESCE(selectedStoreId, ?),
          updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(
      r.matchConfidence,
      r.bestMatch?.productId || null,
      r.bestMatch?.storeId || null,
      r.bestMatch?.productId || null,
      r.bestMatch?.storeId || null,
      r.item.id
    ).run();
  }

  return c.json({ matches: results });
});

smartListsRouter.post('/:id/compare-prices', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const id = c.req.param('id');
  const owned = await requireOwnedList(c, id, user.id);
  if (!owned.list) return c.json({ error: 'Forbidden' }, owned.status);

  const body = await c.req.json().catch(() => ({}));
  const lat = Number(body.lat || INDORE_DEFAULT_LAT);
  const lng = Number(body.lng || INDORE_DEFAULT_LNG);
  const itemsRes = await c.env.DB.prepare(`SELECT * FROM SmartGroceryItem WHERE listId = ? ORDER BY sortOrder ASC`).bind(id).all();
  const { results } = await findLiveMatchesForItems(c.env.DB, itemsRes.results || [], lat, lng);

  return c.json({ comparisons: results, verifiedAt: new Date().toISOString(), city: 'Indore' });
});

// Deterministic Basket Optimisation across 3 Strategies + Single-Store Baseline
function buildAllocation(
  name: string,
  description: string,
  picks: { item: any; quote: any }[],
  unmatchedCount: number
) {
  const byStore = new Map<string, { storeId: string; storeName: string; items: any[]; subtotalPaise: number }>();
  for (const p of picks) {
    const sid = p.quote.storeId;
    if (!byStore.has(sid)) {
      byStore.set(sid, { storeId: sid, storeName: p.quote.storeName, items: [], subtotalPaise: 0 });
    }
    const bucket = byStore.get(sid)!;
    const qty = Math.max(1, Math.round(p.item.quantity || 1));
    const lineTotal = p.quote.pricePaise * qty;
    bucket.items.push({ ...p.quote, listItemId: p.item.id, requestedQty: qty, lineTotalPaise: lineTotal });
    bucket.subtotalPaise += lineTotal;
  }

  const allocations = Array.from(byStore.values()).map((b) => {
    const deliveryFeePaise = b.subtotalPaise >= FREE_DELIVERY_PAISE ? 0 : DELIVERY_FEE_PAISE;
    const meetsMinOrder = b.subtotalPaise >= MIN_MOV_PAISE;
    return {
      ...b,
      deliveryFeePaise,
      meetsMinOrder,
      shortfallPaise: Math.max(0, MIN_MOV_PAISE - b.subtotalPaise),
    };
  });

  const subtotalPaise = allocations.reduce((s, a) => s + a.subtotalPaise, 0);
  const deliveryFeesPaise = allocations.reduce((s, a) => s + a.deliveryFeePaise, 0);
  const totalPayablePaise = subtotalPaise + deliveryFeesPaise;

  return {
    strategy: name,
    description,
    matchedCount: picks.length,
    unmatchedCount,
    merchantCount: allocations.length,
    subtotalPaise,
    deliveryFeesPaise,
    totalPayablePaise,
    allocations,
  };
}

// POST /api/v1/smart-lists/:id/optimise
smartListsRouter.post('/:id/optimise', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const id = c.req.param('id');
  const owned = await requireOwnedList(c, id, user.id);
  if (!owned.list) return c.json({ error: 'Forbidden' }, owned.status);

  const body = await c.req.json().catch(() => ({}));
  const requestedStrategy = String(body.strategy || 'LOWEST_COST').toUpperCase();
  const lat = Number(body.lat || INDORE_DEFAULT_LAT);
  const lng = Number(body.lng || INDORE_DEFAULT_LNG);

  const itemsRes = await c.env.DB.prepare(`SELECT * FROM SmartGroceryItem WHERE listId = ? AND isApproved = 1 ORDER BY sortOrder ASC`).bind(id).all();
  const items = itemsRes.results || [];
  const { results } = await findLiveMatchesForItems(c.env.DB, items, lat, lng);

  const matchable = results.filter((r) => {
    const reqQty = Math.max(1, Math.round(r.item.quantity || 1));
    return r.merchantQuotes.some((q: any) => q.stock >= reqQty);
  });
  const unmatchedCount = results.length - matchable.length;
  const unfulfilledEssentialCount = results.filter(
    (r) => Boolean(r.item.isEssential) && !matchable.includes(r)
  ).length;

  // Helper: pick quotes with sufficient stock
  const quotesWithStock = (r: any) => {
    const reqQty = Math.max(1, Math.round(r.item.quantity || 1));
    return r.merchantQuotes.filter((q: any) => q.stock >= reqQty);
  };

  // MODE B: FEWER_STORES (greedy set-cover by store frequency to minimize split deliveries)
  const storeFreq = new Map<string, number>();
  for (const r of matchable) {
    for (const q of quotesWithStock(r)) {
      storeFreq.set(q.storeId, (storeFreq.get(q.storeId) || 0) + 1);
    }
  }
  const rankedStores = Array.from(storeFreq.entries()).sort((a, b) => b[1] - a[1]).map((e) => e[0]);
  const primaryStoreId = rankedStores[0];
  const fewerStorePicks = matchable.map((r) => {
    const valid = quotesWithStock(r);
    const pick =
      valid.find((q: any) => q.storeId === primaryStoreId) ||
      valid.find((q: any) => rankedStores.includes(q.storeId)) ||
      valid[0];
    return { item: r.item, quote: pick };
  });
  const modeB = buildAllocation(
    'FEWER_STORES',
    'Greedy store-consolidation minimizes split deliveries and ₹25 delivery fees.',
    fewerStorePicks,
    unmatchedCount
  );

  // MODE A: LOWEST_COST (delivery-aware complete-basket optimisation)
  // Start with cheapest per item, then iteratively consolidate small-store items into existing stores
  // whenever eliminating a ₹25 delivery fee reduces totalPayablePaise.
  let lowestPicks = matchable.map((r) => {
    const cheapest = [...quotesWithStock(r)].sort((a: any, b: any) => a.pricePaise - b.pricePaise)[0];
    return { item: r.item, quote: cheapest };
  });
  let bestModeA = buildAllocation(
    'LOWEST_COST',
    'Compares complete store allocations including ₹25 delivery fees to minimize total payable.',
    lowestPicks,
    unmatchedCount
  );

  // Compare against consolidating into fewer stores if totalPayablePaise is strictly lower
  if (modeB.totalPayablePaise < bestModeA.totalPayablePaise) {
    bestModeA = {
      ...modeB,
      strategy: 'LOWEST_COST',
      description: 'Consolidated into fewer stores because avoiding extra ₹25 delivery fees yields the lowest total payable.',
    };
  } else if (bestModeA.allocations.length > 1) {
    // Try absorbing each secondary store's items into the primary store
    for (const alloc of bestModeA.allocations) {
      if (alloc.storeId === primaryStoreId) continue;
      const candidatePicks = lowestPicks.map((p) => {
        if (p.quote.storeId !== alloc.storeId) return p;
        const r = matchable.find((m) => m.item.id === p.item.id);
        const alt = r ? quotesWithStock(r).find((q: any) => q.storeId === primaryStoreId) : null;
        return alt ? { item: p.item, quote: alt } : p;
      });
      const candidateAlloc = buildAllocation(
        'LOWEST_COST',
        'Delivery-aware consolidation minimized total payable across Indore stores.',
        candidatePicks,
        unmatchedCount
      );
      if (candidateAlloc.totalPayablePaise < bestModeA.totalPayablePaise) {
        bestModeA = candidateAlloc;
        lowestPicks = candidatePicks;
      }
    }
  }
  const modeA = bestModeA;

  // MODE C: PREFERRED_BRANDS
  const brandPicks = matchable.map((r) => {
    const valid = quotesWithStock(r);
    const exact = valid.find((q: any) => q.isExactBrand) || valid[0];
    return { item: r.item, quote: exact };
  });
  const modeC = buildAllocation(
    'PREFERRED_BRANDS',
    'Prioritizes your requested Indian brands without silent swaps.',
    brandPicks,
    unmatchedCount
  );

  // Single-store baseline
  const singleStorePicks = matchable
    .filter((r) => quotesWithStock(r).some((q: any) => q.storeId === primaryStoreId))
    .map((r) => ({
      item: r.item,
      quote: quotesWithStock(r).find((q: any) => q.storeId === primaryStoreId)!,
    }));
  const singleStoreBaseline = buildAllocation(
    'SINGLE_STORE',
    'Single-store baseline comparison',
    singleStorePicks,
    results.length - singleStorePicks.length
  );

  const strategies: Record<string, any> = {
    LOWEST_COST: modeA,
    FEWER_STORES: modeB,
    PREFERRED_BRANDS: modeC,
    SINGLE_STORE: singleStoreBaseline,
  };
  const chosen = strategies[requestedStrategy] || modeA;
  const baselineMrpTotal = chosen.allocations.reduce(
    (s: number, a: any) => s + a.items.reduce((isum: number, it: any) => isum + Math.max(it.mrpPaise || it.pricePaise, it.pricePaise) * it.requestedQty, 0),
    0
  );
  const estimatedSavingsPaise = Math.max(0, baselineMrpTotal - chosen.subtotalPaise);

  await c.env.DB.prepare(`
    UPDATE SmartGroceryList
    SET status = 'OPTIMISED', strategy = ?, selectedAllocationJson = ?, totalEstimatedPaise = ?, estimatedSavingsPaise = ?, updatedAt = CURRENT_TIMESTAMP
    WHERE id = ?
  `).bind(chosen.strategy, JSON.stringify(chosen), chosen.totalPayablePaise, estimatedSavingsPaise, id).run();

  return c.json({
    recommended: chosen,
    estimatedSavingsPaise,
    unfulfilledEssentialCount,
    strategies,
    comparisons: results,
  });
});

// POST /api/v1/smart-lists/:id/approve — Revalidate live prices & stock before approval
smartListsRouter.post('/:id/approve', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const id = c.req.param('id');
  const owned = await requireOwnedList(c, id, user.id);
  if (!owned.list) return c.json({ error: 'Forbidden' }, owned.status);

  const itemsRes = await c.env.DB.prepare(
    `SELECT id, selectedProductId, quantity FROM SmartGroceryItem WHERE listId = ? AND isApproved = 1 AND selectedProductId IS NOT NULL`
  ).bind(id).all();

  const outOfStockItems: Array<{ itemId: string; productId: string }> = [];
  for (const row of (itemsRes.results || []) as any[]) {
    const prod: any = await c.env.DB.prepare(
      `SELECT p.id, p.stock, p.isAvailable, s.isOpen FROM Product p JOIN Store s ON p.storeId = s.id WHERE p.id = ?`
    ).bind(row.selectedProductId).first();
    if (!prod || !prod.isAvailable || !prod.isOpen || prod.stock < Math.max(1, Math.round(row.quantity || 1))) {
      outOfStockItems.push({ itemId: row.id, productId: row.selectedProductId });
    }
  }

  const revalidatedAt = new Date().toISOString();
  await c.env.DB.prepare(`UPDATE SmartGroceryList SET status = 'APPROVED', updatedAt = CURRENT_TIMESTAMP WHERE id = ?`).bind(id).run();
  await logAudit(c.env.DB, id, user.id, 'APPROVE_BASKET', `Revalidated at ${revalidatedAt} (${outOfStockItems.length} unavailable)`);
  return c.json({ success: true, status: 'APPROVED', revalidatedAt, outOfStockItems });
});

// POST /api/v1/smart-lists/:id/add-to-cart — Idempotent integration with existing multi-store Cart
smartListsRouter.post('/:id/add-to-cart', async (c) => {
  const user = await requireCustomer(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const prisma = c.get('prisma');
  const id = c.req.param('id');
  const owned = await requireOwnedList(c, id, user.id);
  if (!owned.list) return c.json({ error: 'Forbidden' }, owned.status);

  const body = await c.req.json().catch(() => ({}));
  const idempotencyKey = String(body.idempotencyKey || '');
  if (idempotencyKey && owned.list.lastIdempotencyKey === idempotencyKey) {
    return c.json({ success: true, deduplicated: true, message: 'Already added to cart' });
  }

  const lines: { productId: string; quantity: number }[] = Array.isArray(body.items) ? body.items : [];
  if (lines.length === 0) {
    return c.json({ error: 'No approved items provided' }, 400);
  }

  let cart = await prisma.cart.findFirst({ where: { userId: user.id } });
  if (!cart) {
    cart = await prisma.cart.create({ data: { userId: user.id } });
  }

  const added: any[] = [];
  const unavailable: any[] = [];

  for (const line of lines) {
    const prod = await prisma.product.findUnique({ where: { id: line.productId } });
    if (!prod || !prod.isAvailable || prod.stock <= 0) {
      unavailable.push({ productId: line.productId, reason: 'Out of stock' });
      continue;
    }
    const qtyToAdd = Math.min(Math.max(1, Math.round(line.quantity || 1)), prod.stock);
    const existingItem = await prisma.cartItem.findFirst({
      where: { cartId: cart.id, productId: prod.id },
    });
    if (existingItem) {
      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: existingItem.quantity + qtyToAdd, unitPricePaise: prod.pricePaise },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId: prod.id,
          quantity: qtyToAdd,
          unitPricePaise: prod.pricePaise,
        },
      });
    }
    added.push({ productId: prod.id, name: prod.name, quantity: qtyToAdd, pricePaise: prod.pricePaise });
  }

  await c.env.DB.prepare(`
    UPDATE SmartGroceryList
    SET status = 'ADDED_TO_CART', lastIdempotencyKey = ?, updatedAt = CURRENT_TIMESTAMP
    WHERE id = ?
  `).bind(idempotencyKey || null, id).run();

  await logAudit(c.env.DB, id, user.id, 'ADD_TO_CART', `Added ${added.length} items, ${unavailable.length} unavailable`);

  return c.json({ success: true, addedCount: added.length, added, unavailable });
});
