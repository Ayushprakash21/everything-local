-- Smart Grocery List Remembering, Preferences Memory & Reorder History

CREATE TABLE IF NOT EXISTS SmartGroceryPreference (
  userId TEXT PRIMARY KEY,
  preferredBrandsJson TEXT NOT NULL DEFAULT '[]',
  preferredSizesJson TEXT NOT NULL DEFAULT '{}',
  regularQuantitiesJson TEXT NOT NULL DEFAULT '{}',
  preferredMerchantsJson TEXT NOT NULL DEFAULT '[]',
  vegOnly INTEGER NOT NULL DEFAULT 0,
  suggestionsEnabled INTEGER NOT NULL DEFAULT 1,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE SmartGroceryList ADD COLUMN lastPurchasedAt DATETIME;
