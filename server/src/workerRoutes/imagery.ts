import { Hono } from 'hono';
import jwt from 'jsonwebtoken';
import type { Bindings, Variables } from '../worker';
import { getSecret } from '../worker';

export const imageryRouter = new Hono<{ Bindings: Bindings; Variables: Variables }>();

async function requireAdmin(c: any) {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  try {
    const token = authHeader.split(' ')[1];
    const secret = getSecret(c.env);
    const payload: any = jwt.verify(token, secret);
    const prisma = c.get('prisma');
    const userId = payload.userId || payload.id;
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== 'ADMIN') return null;
    return user;
  } catch {
    return null;
  }
}

// GET /api/admin/imagery/products
imageryRouter.get('/products', async (c) => {
  const db = c.env.DB;
  const search = (c.req.query('search') || '').trim().toLowerCase();
  const category = (c.req.query('category') || 'all').trim();
  const limit = Math.min(Number(c.req.query('limit') || 200), 1500);

  const [productsRes, assetsRes, catTotalsRes] = await Promise.all([
    db.prepare(`
      SELECT p.id, p.name, p.category, p.brand, p.packageSize, p.pricePaise, p.mrpPaise,
             p.stock, p.isAvailable, p.imageUrl, p.environment,
             s.id as storeId, s.name as storeName, s.category as storeCategory
      FROM Product p
      LEFT JOIN Store s ON p.storeId = s.id
      ORDER BY p.createdAt DESC
      LIMIT ?
    `).bind(limit).all(),
    db.prepare(`
      SELECT COUNT(*) as totalAssets,
             COUNT(DISTINCT sha256) as uniqueHashes,
             COALESCE(SUM(sizeBytes), 0) as totalBytes
      FROM ProductImageAsset
      WHERE status = 'ACTIVE'
    `).first(),
    db.prepare(`
      SELECT categoryName, COUNT(*) as count, COALESCE(SUM(sizeBytes), 0) as sizeBytes
      FROM ProductImageAsset
      WHERE status = 'ACTIVE'
      GROUP BY categoryName
      ORDER BY count DESC
    `).all(),
  ]);

  const allCounts = await db.prepare(`
    SELECT COUNT(*) as totalProducts,
           SUM(CASE WHEN imageUrl IS NOT NULL AND TRIM(imageUrl) != '' THEN 1 ELSE 0 END) as coveredProducts
    FROM Product
  `).first();

  const totalProducts = Number(allCounts?.totalProducts || 0);
  const coveredProducts = Number(allCounts?.coveredProducts || 0);
  const missingCount = Math.max(0, totalProducts - coveredProducts);
  const totalAssets = Number(assetsRes?.totalAssets || 0);
  const uniqueHashes = Number(assetsRes?.uniqueHashes || 0);

  const rows = (productsRes.results || [])
    .filter((r: any) => {
      if (category !== 'all' && r.category !== category) return false;
      if (search) {
        const hay = `${r.name || ''} ${r.brand || ''} ${r.category || ''}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    })
    .map((r: any) => {
      const hasImage = Boolean(r.imageUrl && String(r.imageUrl).trim() !== '');
      const isR2 = hasImage && (String(r.imageUrl).includes('/media/public/') || String(r.imageUrl).startsWith('/products/'));
      return {
        id: r.id,
        name: r.name,
        category: r.category,
        brand: r.brand,
        packageSize: r.packageSize,
        pricePaise: r.pricePaise,
        mrpPaise: r.mrpPaise,
        stock: r.stock,
        isAvailable: Boolean(r.isAvailable),
        imageUrl: r.imageUrl,
        hasImage,
        imageSource: !hasImage ? 'MISSING' : isR2 ? 'AI_STUDIO' : 'MERCHANT_UPLOAD',
        isVerifiedRealistic: hasImage,
        environment: r.environment,
        store: {
          id: r.storeId || '',
          name: r.storeName || 'EveryBazaar Store',
          category: r.storeCategory || r.category,
        },
      };
    });

  return c.json({
    metrics: {
      totalProducts,
      coveredProducts,
      coveragePct: totalProducts > 0 ? Math.round((coveredProducts / totalProducts) * 100) : 0,
      aiStudioCount: totalAssets,
      merchantUploadedCount: Math.max(0, coveredProducts - totalAssets),
      missingCount,
      totalAssets,
      uniqueAssets: uniqueHashes,
      duplicateCount: Math.max(0, totalAssets - uniqueHashes),
      totalStorageBytes: Number(assetsRes?.totalBytes || 0),
      categoryBreakdown: catTotalsRes.results || [],
    },
    products: rows,
  });
});

// PATCH /api/admin/imagery/products/:id
imageryRouter.patch('/products/:id', async (c) => {
  const admin = await requireAdmin(c);
  if (!admin) return c.json({ error: 'Admin access required' }, 403);

  const id = c.req.param('id');
  const body = await c.req.json();
  const imageUrl = String(body.imageUrl || '').trim();
  if (!imageUrl) return c.json({ error: 'imageUrl is required' }, 400);

  await c.env.DB.prepare(`UPDATE Product SET imageUrl = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?`)
    .bind(imageUrl, id)
    .run();

  await c.env.DB.prepare(`UPDATE ProductImageAsset SET imageUrl = ?, updatedAt = CURRENT_TIMESTAMP WHERE productId = ?`)
    .bind(imageUrl, id)
    .run();

  return c.json({ success: true, message: 'Product imagery updated', id, imageUrl });
});

// PUT /api/admin/imagery/r2-object — fast direct R2 put for admin bulk import
imageryRouter.put('/r2-object', async (c) => {
  const admin = await requireAdmin(c);
  if (!admin) return c.json({ error: 'Admin access required' }, 403);

  const r2Key = (c.req.query('key') || '').trim();
  if (!r2Key.startsWith('public/demo-products/') || r2Key.includes('..')) {
    return c.json({ error: 'Invalid r2Key' }, 400);
  }
  const bytes = new Uint8Array(await c.req.arrayBuffer());
  if (bytes.length === 0 || bytes.length > 5 * 1024 * 1024) {
    return c.json({ error: 'Invalid file size' }, 400);
  }
  await c.env.MEDIA_BUCKET.put(r2Key, bytes, {
    httpMetadata: { contentType: 'image/webp' },
  });
  return c.json({ success: true, r2Key, sizeBytes: bytes.length });
});

// POST /api/admin/imagery/upload
imageryRouter.post('/upload', async (c) => {
  const admin = await requireAdmin(c);
  if (!admin) return c.json({ error: 'Admin access required' }, 403);

  const formData = await c.req.formData();
  const file = formData.get('file');
  const categorySlug = String(formData.get('categorySlug') || 'general').replace(/[^a-z0-9-]/gi, '-').toLowerCase();
  const categoryName = String(formData.get('categoryName') || categorySlug);
  const productId = String(formData.get('productId') || '').trim();
  const productName = String(formData.get('productName') || 'Uploaded Asset').trim();

  if (!file || typeof file === 'string') {
    return c.json({ error: 'Valid image file is required' }, 400);
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  if (bytes.length > 5 * 1024 * 1024) {
    return c.json({ error: 'Image must be under 5MB' }, 400);
  }

  const ext = (file.name?.split('.').pop() || 'webp').toLowerCase();
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const r2Key = `public/demo-products/${categorySlug}/${safeName}`;

  if (c.env.MEDIA_BUCKET) {
    await c.env.MEDIA_BUCKET.put(r2Key, bytes, {
      httpMetadata: { contentType: file.type || 'image/webp' },
      customMetadata: { uploadedBy: admin.id, categorySlug },
    });
  }

  const imageUrl = `https://everything-local-api.everything-local.workers.dev/media/${r2Key}`;
  const hashBuf = await crypto.subtle.digest('SHA-256', bytes);
  const sha256 = Array.from(new Uint8Array(hashBuf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  const assetId = `asset-upload-${Date.now()}`;

  await c.env.DB.prepare(`
    INSERT INTO ProductImageAsset (id, productId, productName, categoryId, categoryName, imageUrl, r2Key, attribution, license, width, height, sizeBytes, format, sha256, status, isDemo)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'Admin Upload', 'Merchant / Admin Owned', 800, 800, ?, ?, ?, 'ACTIVE', 0)
  `).bind(assetId, productId || assetId, productName, `cat-${categorySlug}`, categoryName, imageUrl, r2Key, bytes.length, ext, sha256).run();

  if (productId) {
    await c.env.DB.prepare(`UPDATE Product SET imageUrl = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?`)
      .bind(imageUrl, productId)
      .run();
  }

  return c.json({ success: true, assetId, imageUrl, r2Key, sizeBytes: bytes.length, sha256 }, 201);
});

// DELETE /api/admin/imagery/unused
imageryRouter.delete('/unused', async (c) => {
  const admin = await requireAdmin(c);
  if (!admin) return c.json({ error: 'Admin access required' }, 403);

  const unused = await c.env.DB.prepare(`
    SELECT a.id, a.r2Key
    FROM ProductImageAsset a
    LEFT JOIN Product p ON a.productId = p.id OR a.imageUrl = p.imageUrl
    WHERE p.id IS NULL AND a.isDemo = 1
  `).all();

  const items = unused.results || [];
  for (const item of items as any[]) {
    if (c.env.MEDIA_BUCKET && item.r2Key) {
      await c.env.MEDIA_BUCKET.delete(item.r2Key).catch(() => {});
    }
    await c.env.DB.prepare(`DELETE FROM ProductImageAsset WHERE id = ?`).bind(item.id).run();
  }

  return c.json({ success: true, deletedCount: items.length });
});

// GET /api/admin/imagery/audit
imageryRouter.get('/audit', async (c) => {
  const db = c.env.DB;
  const [dupAssets, missingProds, brokenAssets, catTotals, summary] = await Promise.all([
    db.prepare(`
      SELECT sha256, COUNT(*) as occurrences, GROUP_CONCAT(productName) as products
      FROM ProductImageAsset
      GROUP BY sha256
      HAVING COUNT(*) > 1
    `).all(),
    db.prepare(`
      SELECT id, name, category FROM Product
      WHERE imageUrl IS NULL OR TRIM(imageUrl) = ''
      LIMIT 50
    `).all(),
    db.prepare(`
      SELECT id, productId, productName, imageUrl FROM ProductImageAsset
      WHERE imageUrl IS NULL OR TRIM(imageUrl) = '' OR (imageUrl NOT LIKE 'https://%' AND imageUrl NOT LIKE '/%')
      LIMIT 50
    `).all(),
    db.prepare(`
      SELECT categoryName, COUNT(*) as count, COALESCE(SUM(sizeBytes), 0) as sizeBytes
      FROM ProductImageAsset
      WHERE status = 'ACTIVE'
      GROUP BY categoryName
      ORDER BY count DESC
    `).all(),
    db.prepare(`
      SELECT COUNT(*) as totalAssets,
             COUNT(DISTINCT sha256) as uniqueAssets,
             COALESCE(SUM(sizeBytes), 0) as totalBytes
      FROM ProductImageAsset
      WHERE status = 'ACTIVE'
    `).first(),
  ]);

  return c.json({
    totalAssets: Number(summary?.totalAssets || 0),
    uniqueAssets: Number(summary?.uniqueAssets || 0),
    duplicateGroups: dupAssets.results || [],
    missingProducts: missingProds.results || [],
    brokenAssets: brokenAssets.results || [],
    categoryTotals: catTotals.results || [],
    totalStorageBytes: Number(summary?.totalBytes || 0),
  });
});
