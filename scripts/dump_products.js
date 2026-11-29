const fs = require('fs');
const path = require('path');

const content = fs.readFileSync(path.resolve('d1-migrations/seed_demo_500_products.sql'), 'utf8');
const lines = content.split('\n').filter(l => l.startsWith('INSERT'));
const products = [];

for (const line of lines) {
  const start = line.indexOf('VALUES (');
  const valuesStr = line.slice(start + 8, line.lastIndexOf(');'));
  const tokens = [];
  let current = '';
  let inQuote = false;
  
  for (let i = 0; i < valuesStr.length; i++) {
    const c = valuesStr[i];
    if (c === "'" && valuesStr[i+1] === "'") {
      current += "'";
      i++;
    } else if (c === "'") {
      inQuote = !inQuote;
    } else if (c === ',' && !inQuote) {
      tokens.push(current);
      current = '';
    } else {
      current += c;
    }
  }
  tokens.push(current);
  
  products.push({
    id: tokens[0],
    storeId: tokens[1],
    name: tokens[2],
    description: tokens[3],
    category: tokens[4],
    categoryId: tokens[5],
    subcategoryId: tokens[6],
    mrpPaise: parseInt(tokens[7], 10),
    pricePaise: parseInt(tokens[8], 10),
    stock: parseInt(tokens[9], 10),
    imageUrl: tokens[12],
    sku: tokens[13],
    brand: tokens[14],
    packageSize: tokens[15]
  });
}

console.log('Total products successfully parsed:', products.length);
fs.mkdirSync(path.resolve('scripts/data'), { recursive: true });
fs.writeFileSync(path.resolve('scripts/data/products_inventory.json'), JSON.stringify(products, null, 2));

// Summary of categories and duplicate imageUrls
const categorySummary = {};
const imageCounts = {};

for (const p of products) {
  categorySummary[p.category] = (categorySummary[p.category] || 0) + 1;
  imageCounts[p.imageUrl] = (imageCounts[p.imageUrl] || 0) + 1;
}

console.log('Categories:', categorySummary);
const duplicates = Object.entries(imageCounts).filter(([_, count]) => count > 1);
console.log('Total unique imageUrls:', Object.keys(imageCounts).length);
console.log('Total duplicate imageUrls (used more than once):', duplicates.length);
console.log('Duplicate counts:', duplicates.sort((a,b) => b[1] - a[1]));
