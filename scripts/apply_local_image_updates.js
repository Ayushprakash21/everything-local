const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const sql = fs.readFileSync(path.resolve('d1-migrations/update_product_images.sql'), 'utf8');
  const lines = sql.split('\n').filter(l => l.startsWith('UPDATE'));
  console.log(`Applying ${lines.length} updates to local dev.db...`);

  let count = 0;
  for (const line of lines) {
    const m = line.match(/SET "imageUrl" = '([^']+)' WHERE "id" = '([^']+)'/);
    if (m) {
      const [_, imgUrl, id] = m;
      try {
        await prisma.product.update({
          where: { id },
          data: { imageUrl: imgUrl }
        });
        count++;
      } catch (err) {
        // Product might not exist in dev.db if not seeded yet
      }
    }
  }

  console.log(`Successfully updated ${count} products in dev.db.`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
