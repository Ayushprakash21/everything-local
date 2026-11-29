-- Migration 0005: Multi-Vertical Marketplace Expansion (Indore Hyperlocal)
-- Additive-only migration: preserves all existing categories, stores, products, and orders.

-- 1. Extend Store for multi-vertical merchant types and operational metadata
ALTER TABLE "Store" ADD COLUMN "merchantType" TEXT NOT NULL DEFAULT 'KIRANA';
ALTER TABLE "Store" ADD COLUMN "openingTime" TEXT DEFAULT '08:00';
ALTER TABLE "Store" ADD COLUMN "closingTime" TEXT DEFAULT '22:00';
ALTER TABLE "Store" ADD COLUMN "prepTimeMinutes" INTEGER DEFAULT 15;
ALTER TABLE "Store" ADD COLUMN "isVegOnly" BOOLEAN DEFAULT 0;
ALTER TABLE "Store" ADD COLUMN "supportsJain" BOOLEAN DEFAULT 0;
ALTER TABLE "Store" ADD COLUMN "supportsSubscriptions" BOOLEAN DEFAULT 0;
ALTER TABLE "Store" ADD COLUMN "supportsPreOrder" BOOLEAN DEFAULT 0;

-- 2. Extend Product for vertical-specific attributes, dietary flags, and prep time
ALTER TABLE "Product" ADD COLUMN "attributesJson" TEXT;
ALTER TABLE "Product" ADD COLUMN "isVeg" BOOLEAN;
ALTER TABLE "Product" ADD COLUMN "isJain" BOOLEAN DEFAULT 0;
ALTER TABLE "Product" ADD COLUMN "prepTimeMinutes" INTEGER;

-- 3. ProductVariant table (Fashion size/colour, Sweets weight, Electronics specs)
CREATE TABLE IF NOT EXISTS "ProductVariant" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "productId" TEXT NOT NULL,
  "sku" TEXT,
  "label" TEXT NOT NULL,
  "attributesJson" TEXT,
  "mrpPaise" INTEGER NOT NULL,
  "pricePaise" INTEGER NOT NULL,
  "stock" INTEGER NOT NULL DEFAULT 0,
  "isAvailable" BOOLEAN NOT NULL DEFAULT 1,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProductVariant_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "ProductVariant_productId_idx" ON "ProductVariant"("productId");

-- 4. Dedicated Food Delivery / Restaurant Vertical Tables
CREATE TABLE IF NOT EXISTS "RestaurantProfile" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "storeId" TEXT NOT NULL UNIQUE,
  "cuisineTypes" TEXT NOT NULL DEFAULT 'North Indian, Indori',
  "avgPrepMinutes" INTEGER NOT NULL DEFAULT 25,
  "openingTime" TEXT NOT NULL DEFAULT '10:00',
  "closingTime" TEXT NOT NULL DEFAULT '23:00',
  "isPureVeg" BOOLEAN NOT NULL DEFAULT 0,
  "supportsJain" BOOLEAN NOT NULL DEFAULT 0,
  "rating" REAL NOT NULL DEFAULT 4.5,
  "coverImageUrl" TEXT,
  "minOrderPaise" INTEGER NOT NULL DEFAULT 14900,
  "isOpen" BOOLEAN NOT NULL DEFAULT 1,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RestaurantProfile_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "RestaurantMenuItem" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "restaurantId" TEXT NOT NULL,
  "categoryName" TEXT NOT NULL DEFAULT 'Recommended',
  "name" TEXT NOT NULL,
  "description" TEXT,
  "pricePaise" INTEGER NOT NULL,
  "isVeg" BOOLEAN NOT NULL DEFAULT 1,
  "isJain" BOOLEAN NOT NULL DEFAULT 0,
  "prepMinutes" INTEGER NOT NULL DEFAULT 20,
  "variantsJson" TEXT,
  "addonsJson" TEXT,
  "imageUrl" TEXT,
  "isAvailable" BOOLEAN NOT NULL DEFAULT 1,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RestaurantMenuItem_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "RestaurantProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "RestaurantMenuItem_restaurantId_idx" ON "RestaurantMenuItem"("restaurantId");

CREATE TABLE IF NOT EXISTS "FoodOrder" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "orderNumber" TEXT NOT NULL UNIQUE,
  "customerId" TEXT NOT NULL,
  "restaurantId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PLACED',
  "itemsJson" TEXT NOT NULL,
  "subtotalPaise" INTEGER NOT NULL,
  "deliveryFeePaise" INTEGER NOT NULL DEFAULT 2500,
  "totalPaidPaise" INTEGER NOT NULL,
  "deliveryAddress" TEXT NOT NULL,
  "scheduledFor" TEXT,
  "paymentMethod" TEXT NOT NULL DEFAULT 'UPI',
  "paymentStatus" TEXT NOT NULL DEFAULT 'PENDING',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FoodOrder_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "FoodOrder_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "RestaurantProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "FoodOrder_customerId_idx" ON "FoodOrder"("customerId");
CREATE INDEX IF NOT EXISTS "FoodOrder_restaurantId_idx" ON "FoodOrder"("restaurantId");

-- 5. Dedicated Local Dairy Subscription Table
CREATE TABLE IF NOT EXISTS "DairySubscription" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "customerId" TEXT NOT NULL,
  "storeId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "productName" TEXT NOT NULL,
  "unitLabel" TEXT NOT NULL DEFAULT '1 Litre',
  "quantityPerDelivery" INTEGER NOT NULL DEFAULT 1,
  "pricePerUnitPaise" INTEGER NOT NULL,
  "frequency" TEXT NOT NULL DEFAULT 'DAILY',
  "slot" TEXT NOT NULL DEFAULT 'MORNING',
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "deliveryAddress" TEXT NOT NULL,
  "nextDeliveryDate" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DairySubscription_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "DairySubscription_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "DairySubscription_customerId_idx" ON "DairySubscription"("customerId");
CREATE INDEX IF NOT EXISTS "DairySubscription_storeId_idx" ON "DairySubscription"("storeId");

-- 6. OrderTypeDeliveryRule for Admin delivery configuration by vertical
CREATE TABLE IF NOT EXISTS "OrderTypeDeliveryRule" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "orderType" TEXT NOT NULL UNIQUE,
  "displayName" TEXT NOT NULL,
  "baseFeePaise" INTEGER NOT NULL DEFAULT 2500,
  "freeDeliveryAbovePaise" INTEGER NOT NULL DEFAULT 29900,
  "maxRadiusKm" REAL NOT NULL DEFAULT 3.0,
  "estimatedMinutes" INTEGER NOT NULL DEFAULT 30,
  "isActive" BOOLEAN NOT NULL DEFAULT 1,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO "OrderTypeDeliveryRule" ("id", "orderType", "displayName", "baseFeePaise", "freeDeliveryAbovePaise", "maxRadiusKm", "estimatedMinutes", "isActive") VALUES
  ('otdr-retail', 'RETAIL', 'Retail & Kirana Delivery', 2500, 29900, 3.0, 25, 1),
  ('otdr-food', 'FOOD', 'Restaurant Food Delivery', 3000, 39900, 5.0, 35, 1),
  ('otdr-dairy', 'DAIRY', 'Morning/Evening Dairy Slot', 0, 0, 3.5, 20, 1),
  ('otdr-sweets', 'SWEETS', 'Mithai & Festival Box Delivery', 2500, 49900, 4.0, 30, 1),
  ('otdr-electronics', 'ELECTRONICS', 'Electronics & Hardware Express', 3500, 99900, 5.0, 45, 1);
