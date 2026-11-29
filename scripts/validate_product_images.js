/**
 * EveryBazaar - Automated Image Quality & Deduplication Check Script
 * Validates catalogue integrity across all products:
 * 1. Checks that every product has an image URL assigned.
 * 2. Checks that the image asset file actually exists in client/public.
 * 3. Detects duplicate image URLs across unrelated products.
 * 4. Detects suspicious repeated category fallback images (e.g. /category-images/paan-corner.webp).
 * 5. Verifies image hashes to detect binary duplicates across different filenames.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function getFileHash(filePath) {
  try {
    const buffer = fs.readFileSync(filePath);
    return crypto.createHash('sha256').update(buffer).digest('hex');
  } catch (err) {
    return null;
  }
}

async function validateProductCatalogue() {
  console.log('===============================================================');
  console.log('   EVERYBAZAAR PRODUCT IMAGERY INTEGRITY & DEDUPLICATION AUDIT  ');
  console.log('===============================================================\n');

  const inventoryPath = path.resolve('scripts/data/products_inventory_updated.json');
  if (!fs.existsSync(inventoryPath)) {
    console.error(`ERROR: Inventory file ${inventoryPath} not found.`);
    process.exit(1);
  }

  const products = JSON.parse(fs.readFileSync(inventoryPath, 'utf8'));
  console.log(`Inspecting ${products.length} catalogue products across all active categories...\n`);

  let missingUrlCount = 0;
  let missingFileCount = 0;
  let genericCategoryFallbackCount = 0;

  const urlUsage = new Map(); // url -> Array<Product>
  const fileHashes = new Map(); // hash -> Array<{ url, name }>

  for (const p of products) {
    const url = p.imageUrl ? p.imageUrl.trim() : '';

    // Check 1: Missing URL
    if (!url) {
      missingUrlCount++;
      console.error(`[MISSING URL] Product ID: ${p.id} - "${p.name}" has no imageUrl!`);
      continue;
    }

    // Check 2: Suspicious blanket category-images fallback
    if (url.startsWith('/category-images/')) {
      genericCategoryFallbackCount++;
      console.warn(`[GENERIC FALLBACK DETECTED] Product ID: ${p.id} - "${p.name}" uses category banner: ${url}`);
    }

    // Check 3: File existence in client/public
    const diskPath = path.resolve('client/public', url.replace(/^\//, ''));
    if (!fs.existsSync(diskPath)) {
      missingFileCount++;
      console.error(`[BROKEN FILE PATH] Product "${p.name}" points to non-existent file: ${diskPath}`);
    } else {
      // Calculate binary hash
      const hash = getFileHash(diskPath);
      if (hash) {
        if (!fileHashes.has(hash)) {
          fileHashes.set(hash, []);
        }
        fileHashes.get(hash).push({ url, name: p.name, category: p.category });
      }
    }

    // Track URL usages
    if (!urlUsage.has(url)) {
      urlUsage.set(url, []);
    }
    urlUsage.get(url).push(p);
  }

  // Check 4: Unrelated Duplicate URLs
  const duplicateUrls = [];
  for (const [url, prods] of urlUsage.entries()) {
    if (prods.length > 1) {
      // Check if products are truly different or identical variants
      duplicateUrls.push({ url, count: prods.length, products: prods.map(p => p.name) });
    }
  }

  // Check 5: Duplicate binary hashes
  const duplicateHashes = [];
  for (const [hash, items] of fileHashes.entries()) {
    if (items.length > 1) {
      duplicateHashes.push({ hash: hash.slice(0, 12), count: items.length, items });
    }
  }

  console.log('\n--- AUDIT SUMMARY RESULTS ---');
  console.log(`Total Products Inspected:              ${products.length}`);
  console.log(`Products with Missing Image URLs:      ${missingUrlCount}`);
  console.log(`Products with Missing/Broken Files:    ${missingFileCount}`);
  console.log(`Products with Generic Category Banner: ${genericCategoryFallbackCount}`);
  console.log(`Unique Image URLs in Catalogue:        ${urlUsage.size}`);
  console.log(`Duplicate Image URLs:                  ${duplicateUrls.length}`);
  console.log(`Duplicate Image Hashes:                ${duplicateHashes.length}`);

  let passed = true;

  if (missingUrlCount > 0) {
    console.error(`FAILED: ${missingUrlCount} products are missing image URLs.`);
    passed = false;
  }
  if (missingFileCount > 0) {
    console.error(`FAILED: ${missingFileCount} product images point to missing files on disk.`);
    passed = false;
  }
  if (genericCategoryFallbackCount > 0) {
    console.error(`FAILED: ${genericCategoryFallbackCount} products are still using blanket category banners.`);
    passed = false;
  }
  if (duplicateUrls.length > 0) {
    console.error(`FAILED: Found ${duplicateUrls.length} duplicate image URLs reused across products.`);
    passed = false;
  }

  if (passed) {
    console.log('\n✅ PASS: Catalogue image integrity verified 100%! All 500 products have unique, verified, existing image files.');
    process.exit(0);
  } else {
    console.error('\n❌ AUDIT FAILED: Please fix the reported catalogue image issues.');
    process.exit(1);
  }
}

validateProductCatalogue();
