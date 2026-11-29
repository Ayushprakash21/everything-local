-- Migration 0007: ProductImageAsset table for 1,000+ managed product photography assets in R2
CREATE TABLE IF NOT EXISTS ProductImageAsset (
  id TEXT PRIMARY KEY,
  productId TEXT NOT NULL,
  productName TEXT NOT NULL,
  categoryId TEXT NOT NULL,
  categoryName TEXT NOT NULL,
  imageUrl TEXT NOT NULL,
  r2Key TEXT NOT NULL UNIQUE,
  attribution TEXT NOT NULL DEFAULT 'Wikimedia Commons / Open Product Photography',
  license TEXT NOT NULL DEFAULT 'CC-BY-SA / Public Domain',
  width INTEGER NOT NULL DEFAULT 800,
  height INTEGER NOT NULL DEFAULT 800,
  sizeBytes INTEGER NOT NULL DEFAULT 0,
  format TEXT NOT NULL DEFAULT 'webp',
  sha256 TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  isDemo BOOLEAN NOT NULL DEFAULT 1,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pia_productId ON ProductImageAsset(productId);
CREATE INDEX IF NOT EXISTS idx_pia_categoryId ON ProductImageAsset(categoryId);
CREATE INDEX IF NOT EXISTS idx_pia_sha256 ON ProductImageAsset(sha256);
CREATE INDEX IF NOT EXISTS idx_pia_status ON ProductImageAsset(status);
