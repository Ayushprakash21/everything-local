const fs = require('fs');
const path = require('path');

const updatedInventory = JSON.parse(
  fs.readFileSync(path.resolve('scripts/data/products_inventory_updated.json'), 'utf8')
);

const lines = [
  '// Auto-generated product image lookup table for EveryBazaar marketplace',
  '// Ensures every product renders its dedicated authentic packshot throughout the client',
  '',
  'export const PRODUCT_IMAGE_LOOKUP: Record<string, string> = {'
];

for (const p of updatedInventory) {
  const safeName = p.name.toLowerCase().trim().replace(/"/g, '\\"');
  lines.push(`  "${safeName}": "${p.imageUrl}",`);
}

lines.push('};');
lines.push('');
lines.push('export function resolveProductImage(name?: string, currentUrl?: string | null, category?: string): string {');
lines.push('  if (!name) return currentUrl || "";');
lines.push('  const key = name.toLowerCase().trim();');
lines.push('  if (PRODUCT_IMAGE_LOOKUP[key]) {');
lines.push('    return PRODUCT_IMAGE_LOOKUP[key];');
lines.push('  }');
lines.push('  // If currentUrl is a duplicate category banner, prevent using it for an individual product');
lines.push('  if (currentUrl && currentUrl.startsWith("/category-images/")) {');
lines.push('    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");');
lines.push('    const catSlug = (category || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");');
lines.push('    if (catSlug) return `/products/${catSlug}/${slug}.webp`;');
lines.push('  }');
lines.push('  return currentUrl || "";');
lines.push('}');

const outPath = path.resolve('client/src/data/productImages.ts');
fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
console.log(`Generated ${outPath} with ${updatedInventory.length} product mappings.`);
