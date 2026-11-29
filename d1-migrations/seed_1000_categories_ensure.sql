-- Ensure Fashion subcategories exist in ProductCategory for 1,000-product demo allocation
INSERT OR IGNORE INTO ProductCategory (id, name, slug, description, imageUrl, displayOrder, isActive, isHomepageVisible, department, parentId, createdAt, updatedAt)
VALUES
  ('cat-fashion-men', 'Men''s Fashion', 'fashion-men', 'Men''s kurtas, shirts, denim, footwear & accessories', '/category-images/fashion-clothing.webp', 101, 1, 1, 'FASHION', 'mv-cat-fashion', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-fashion-women', 'Women''s Fashion', 'fashion-women', 'Women''s kurtis, sarees, dresses, jewellery & handbags', '/category-images/fashion-clothing.webp', 102, 1, 1, 'FASHION', 'mv-cat-fashion', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-fashion-kids-baby', 'Kids & Baby Clothing', 'fashion-kids-baby', 'Kids wear, baby rompers, ethnic & school essentials', '/category-images/fashion-clothing.webp', 103, 1, 1, 'FASHION', 'mv-cat-fashion', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
