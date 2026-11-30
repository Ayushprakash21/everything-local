-- Migration 0009: AI Smart Grocery List tables (Indore Hyperlocal)
CREATE TABLE IF NOT EXISTS SmartGroceryList (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT 'Monthly Grocery List',
  status TEXT NOT NULL DEFAULT 'DRAFT',
  monthlyBudgetPaise INTEGER NOT NULL DEFAULT 800000,
  strategy TEXT NOT NULL DEFAULT 'LOWEST_COST',
  selectedAllocationJson TEXT,
  totalEstimatedPaise INTEGER NOT NULL DEFAULT 0,
  estimatedSavingsPaise INTEGER NOT NULL DEFAULT 0,
  lastIdempotencyKey TEXT,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sgl_userId ON SmartGroceryList(userId);

CREATE TABLE IF NOT EXISTS SmartGroceryUpload (
  id TEXT PRIMARY KEY,
  listId TEXT NOT NULL,
  userId TEXT NOT NULL,
  r2Key TEXT NOT NULL,
  fileName TEXT NOT NULL,
  mimeType TEXT NOT NULL,
  sizeBytes INTEGER NOT NULL DEFAULT 0,
  pageCount INTEGER NOT NULL DEFAULT 1,
  qualityStatus TEXT NOT NULL DEFAULT 'OK',
  ocrStatus TEXT NOT NULL DEFAULT 'PENDING',
  rawOcrText TEXT,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sgu_listId ON SmartGroceryUpload(listId);

CREATE TABLE IF NOT EXISTS SmartGroceryItem (
  id TEXT PRIMARY KEY,
  listId TEXT NOT NULL,
  rawText TEXT NOT NULL,
  productName TEXT NOT NULL,
  brand TEXT,
  quantity REAL NOT NULL DEFAULT 1,
  unit TEXT NOT NULL DEFAULT 'pack',
  normalizedQty REAL NOT NULL DEFAULT 1,
  normalizedUnit TEXT NOT NULL DEFAULT 'pcs',
  packSize TEXT,
  category TEXT,
  variant TEXT,
  writtenPricePaise INTEGER,
  specialInstructions TEXT,
  ocrConfidence REAL NOT NULL DEFAULT 0.9,
  matchConfidence REAL NOT NULL DEFAULT 0.0,
  isAmbiguous BOOLEAN NOT NULL DEFAULT 0,
  isEssential BOOLEAN NOT NULL DEFAULT 1,
  isApproved BOOLEAN NOT NULL DEFAULT 1,
  matchedProductId TEXT,
  matchedStoreId TEXT,
  selectedProductId TEXT,
  selectedStoreId TEXT,
  substitutionStatus TEXT NOT NULL DEFAULT 'NONE',
  sortOrder INTEGER NOT NULL DEFAULT 0,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sgi_listId ON SmartGroceryItem(listId);

CREATE TABLE IF NOT EXISTS SmartGroceryAuditLog (
  id TEXT PRIMARY KEY,
  listId TEXT NOT NULL,
  userId TEXT NOT NULL,
  action TEXT NOT NULL,
  details TEXT,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
