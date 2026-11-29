const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const inventoryPath = path.resolve('scripts/data/products_inventory_updated.json');
const products = JSON.parse(fs.readFileSync(inventoryPath, 'utf8'));

const CANONICAL_STAPLES = {
  'aashirvaad shudh chakki atta': '/product-images/groceries/aashirvaad-chakki-atta.webp',
  'aashirvaad shudh chakki atta 5kg': '/product-images/groceries/aashirvaad-chakki-atta.webp',
  'india gate basmati rice': '/product-images/groceries/india-gate-basmati-rice.webp',
  'india gate classic basmati rice': '/product-images/groceries/india-gate-basmati-rice.webp',
  'india gate basmati rice feast rozzana 1kg': '/product-images/groceries/india-gate-basmati-rice.webp',
  'fortune sunlite refined sunflower oil': '/product-images/groceries/fortune-sunflower-oil.webp',
  'fortune sunlite refined sunflower oil 1l': '/product-images/groceries/fortune-sunflower-oil.webp',
  'fortune kachi ghani pure mustard oil': '/product-images/groceries/mustard-oil.webp',
  'fortune kachi ghani pure mustard oil 1l': '/product-images/groceries/mustard-oil.webp',
  'unpolished toor (arhar) dal': '/product-images/groceries/toor-dal.webp',
  'tata sampann unpolished toor dal 1kg': '/product-images/groceries/toor-dal.webp',
  'unpolished moong dal yellow': '/product-images/groceries/moong-dal.webp',
  'organic shudh moong dal dhuli 1kg': '/product-images/groceries/moong-dal.webp',
  'chana dal premium': '/product-images/groceries/chana-dal.webp',
  'premium unpolished chana dal 1kg': '/product-images/groceries/chana-dal.webp',
  'kashmiri red rajma': '/product-images/groceries/rajma.webp',
  'indori thick poha (flattened rice)': '/product-images/groceries/indori-poha.webp',
  'ujjaini special thick poha 1kg': '/product-images/groceries/indori-poha.webp',
  'madhur pure & hygienic sugar': '/product-images/groceries/madhur-sugar.webp',
  'madhur pure & hygienic sugar 1kg': '/product-images/groceries/madhur-sugar.webp',
  'refined white sugar': '/product-images/groceries/refined-white-sugar.webp',
  'tata salt vacuum evaporated 1kg': '/product-images/groceries/tata-salt.webp',
  'tata salt vacuum evaporated': '/product-images/groceries/tata-salt.webp'
};

for (const p of products) {
  const k = p.name.toLowerCase().trim();
  if (CANONICAL_STAPLES[k]) {
    p.imageUrl = CANONICAL_STAPLES[k];
  }
}

fs.writeFileSync(inventoryPath, JSON.stringify(products, null, 2));
console.log('Aligned canonical staples in inventory');

// Also update SQLite dev.db
const db = new sqlite3.Database('prisma/dev.db');
db.serialize(() => {
  for (const [name, img] of Object.entries(CANONICAL_STAPLES)) {
    db.run('UPDATE Product SET imageUrl = ? WHERE LOWER(TRIM(name)) = ?', [img, name]);
  }
  db.close(() => {
    console.log('Updated canonical staples in dev.db');
  });
});
