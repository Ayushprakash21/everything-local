const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

async function main() {
  const updatedInventory = JSON.parse(
    fs.readFileSync(path.resolve('scripts/data/products_inventory_updated.json'), 'utf8')
  );

  console.log('Building name-to-image lookup table from 500 products catalogue...');
  const nameToImage = new Map();
  for (const p of updatedInventory) {
    nameToImage.set(p.name.toLowerCase().trim(), p.imageUrl);
  }

  // 1. Update existing products in dev.db
  const existingProducts = await prisma.product.findMany();
  console.log(`Found ${existingProducts.length} existing products in dev.db.`);

  let updatedCount = 0;
  for (const ep of existingProducts) {
    const epName = ep.name.toLowerCase().trim();
    let matchedImg = nameToImage.get(epName);

    if (!matchedImg) {
      // Try partial match
      for (const [name, img] of nameToImage.entries()) {
        if (epName.includes(name) || name.includes(epName)) {
          matchedImg = img;
          break;
        }
      }
    }

    if (matchedImg && ep.imageUrl !== matchedImg) {
      await prisma.product.update({
        where: { id: ep.id },
        data: { imageUrl: matchedImg }
      });
      updatedCount++;
    }
  }
  console.log(`Updated ${updatedCount} existing products in dev.db with specific images.`);

  // 2. Also ensure all 500 demo products exist in dev.db so dev environment has full catalogue
  console.log('Upserting 500 demo products into dev.db...');
  let createdCount = 0;

  // Find or create default store
  let defaultStore = await prisma.store.findFirst();
  if (!defaultStore) {
    const defaultUser = await prisma.user.findFirst();
    if (defaultUser) {
      defaultStore = await prisma.store.create({
        data: {
          id: '08c1eb6c-a2b4-4e2a-8ed8-229c905064ad',
          ownerId: defaultUser.id,
          name: 'Agarwal Super Mart',
          description: 'Premier grocery and daily essentials store in Indore',
          address: '56 Dukan, New Palasia, Indore',
          city: 'Indore',
          state: 'Madhya Pradesh',
          pincode: '452001',
          latitude: 22.7244,
          longitude: 75.8839,
          isOpen: true,
          category: 'Grocery'
        }
      });
    }
  }

  if (defaultStore) {
    for (const p of updatedInventory) {
      const existing = await prisma.product.findUnique({ where: { id: p.id } });
      if (!existing) {
        // verify storeId exists
        let targetStoreId = p.storeId;
        const storeExists = await prisma.store.findUnique({ where: { id: targetStoreId } });
        if (!storeExists) {
          targetStoreId = defaultStore.id;
        }

        await prisma.product.create({
          data: {
            id: p.id,
            storeId: targetStoreId,
            name: p.name,
            description: p.description || `${p.name} - Everyday quality product.`,
            category: p.category,
            mrpPaise: p.mrpPaise,
            pricePaise: p.pricePaise,
            stock: p.stock || 50,
            isAvailable: true,
            minOrderQty: 1,
            imageUrl: p.imageUrl,
            sku: p.sku,
            brand: p.brand,
            packageSize: p.packageSize,
            environment: 'DEMO'
          }
        });
        createdCount++;
      } else if (existing.imageUrl !== p.imageUrl) {
        await prisma.product.update({
          where: { id: p.id },
          data: { imageUrl: p.imageUrl }
        });
        updatedCount++;
      }
    }
  }

  console.log(`Successfully created ${createdCount} new demo products in dev.db.`);
  console.log(`Total products now in dev.db: ${await prisma.product.count()}`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
