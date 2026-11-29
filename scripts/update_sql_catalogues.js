const fs = require('fs');
const path = require('path');

const updatedInventory = JSON.parse(
  fs.readFileSync(path.resolve('scripts/data/products_inventory_updated.json'), 'utf8')
);

// Map by product ID
const productMap = new Map();
for (const p of updatedInventory) {
  productMap.set(p.id, p);
}

// 1. Update d1-migrations/seed_demo_500_products.sql
const seedFile = path.resolve('d1-migrations/seed_demo_500_products.sql');
const content = fs.readFileSync(seedFile, 'utf8');
const lines = content.split('\n');
const newLines = [];
let updatedCount = 0;

for (const line of lines) {
  if (!line.startsWith('INSERT OR IGNORE INTO "Product"')) {
    newLines.push(line);
    continue;
  }

  // Extract ID
  const idMatch = line.match(/VALUES \('([^']+)'/);
  if (idMatch && productMap.has(idMatch[1])) {
    const p = productMap.get(idMatch[1]);
    // Replace the old imageUrl with the new one
    // Old pattern: ,'(/[^']+\.webp)','EB-
    const replaced = line.replace(/,'\/[^']+\.webp','(EB-[^']+)'/, `,'${p.imageUrl}','$1'`);
    newLines.push(replaced);
    updatedCount++;
  } else {
    newLines.push(line);
  }
}

fs.writeFileSync(seedFile, newLines.join('\n'), 'utf8');
console.log(`Updated ${updatedCount} product image URLs in ${seedFile}`);

// 2. Generate standalone SQL UPDATE migration for local DB and D1
const updateStatements = [];
updateStatements.push('-- EveryBazaar: Product-Specific Image Mapping Remediation');
updateStatements.push('-- Replaces duplicate category images with unique realistic product packshots');

for (const p of updatedInventory) {
  const safeImg = p.imageUrl.replace(/'/g, "''");
  const safeId = p.id.replace(/'/g, "''");
  updateStatements.push(`UPDATE "Product" SET "imageUrl" = '${safeImg}' WHERE "id" = '${safeId}';`);
}

const updateSqlPath = path.resolve('d1-migrations/update_product_images.sql');
fs.writeFileSync(updateSqlPath, updateStatements.join('\n'), 'utf8');
console.log(`Generated ${updateStatements.length - 2} UPDATE statements in ${updateSqlPath}`);
