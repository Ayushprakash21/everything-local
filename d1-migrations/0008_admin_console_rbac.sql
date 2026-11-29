-- Migration 0008: Admin Console RBAC, Settings, Coupons & Audit Log
CREATE TABLE IF NOT EXISTS AdminSetting (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  description TEXT,
  updatedBy TEXT,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO AdminSetting (key, value, description) VALUES
  ('indore_service_radius_km', '12', 'Maximum hyperlocal delivery radius in Indore (km)'),
  ('free_delivery_threshold_paise', '29900', 'Minimum cart value for free retail delivery (paise)'),
  ('default_commission_pct', '3.5', 'Default platform commission percentage'),
  ('demo_mode_enabled', 'true', 'Whether demo catalogue & demo restaurants are visible');

CREATE TABLE IF NOT EXISTS AdminCoupon (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  discountType TEXT NOT NULL DEFAULT 'PERCENT',
  discountValue INTEGER NOT NULL,
  minOrderPaise INTEGER NOT NULL DEFAULT 19900,
  isActive BOOLEAN NOT NULL DEFAULT 1,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO AdminCoupon (id, code, title, discountType, discountValue, minOrderPaise, isActive) VALUES
  ('cpn-indore-welcome', 'INDORE50', 'Flat ₹50 off on first Indore order', 'FLAT', 5000, 29900, 1),
  ('cpn-malwa-fresh', 'FRESH10', '10% off on Fresh Produce & Dairy', 'PERCENT', 10, 19900, 1);

CREATE TABLE IF NOT EXISTS AdminAuditLog (
  id TEXT PRIMARY KEY,
  actorId TEXT NOT NULL,
  actorEmail TEXT,
  actorRole TEXT,
  action TEXT NOT NULL,
  targetType TEXT NOT NULL,
  targetId TEXT,
  details TEXT,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
