-- ============================================================================
-- PROPOSED D1 BASELINE SCRIPT (FOR REVIEW ONLY — DO NOT EXECUTE WITHOUT APPROVAL)
-- Target: everything-local-db (39a50b18-37a7-42f5-92eb-0983caeaf914)
-- Prerequisite: Run `npx wrangler d1 export everything-local-db --remote --output=backups/pre-baseline.sql`
-- Purpose: Record already-applied DDL migrations (0003-0013) and already-present seeds
--          in `d1_migrations` so `wrangler d1 migrations list/apply` does not re-run DDL.
-- ============================================================================

INSERT OR IGNORE INTO d1_migrations (name) VALUES
  ('0003_catalogue_and_environments.sql'),
  ('0004_wholesale_and_app_releases.sql'),
  ('0005_multi_vertical_marketplace.sql'),
  ('0006_seed_multi_vertical_categories_and_stores.sql'),
  ('0007_product_image_assets.sql'),
  ('0008_admin_console_rbac.sql'),
  ('0009_smart_grocery_list.sql'),
  ('0010_food_categories.sql'),
  ('0011_smart_grocery_memory.sql'),
  ('0012_healthcare_doctors.sql'),
  ('0013_healthcare_ecosystem_upgrade.sql'),
  ('seed_1000_categories_ensure.sql'),
  ('seed_1000_products_part1.sql'),
  ('seed_1000_products_part2.sql'),
  ('seed_1000_products_part3.sql'),
  ('seed_1000_products_part4.sql'),
  ('update_product_images.sql');

-- Note: `seed_500_catalogue.sql` and `seed_demo_500_products.sql` are intentionally omitted
-- because `CatalogueProduct` currently has 0 rows in production D1.
