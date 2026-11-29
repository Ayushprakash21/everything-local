const fs = require('fs');

const sql = `
-- ============================================================================
-- EVERYBAZAAR OFFICIAL DEMO ACCOUNTS & COMPREHENSIVE SAMPLE DATA PROVISIONING
-- Idempotent, Non-destructive, Clean Isolation
-- ============================================================================

-- 1. USERS PROVISIONING
INSERT INTO User (id, name, email, phone, passwordHash, role, createdAt, updatedAt)
VALUES
(
  'usr-demo-customer',
  'Ayush Prakash (Demo Customer)',
  'demo.customer@everybazaar.in',
  '9800000001',
  '$2b$10$tmDpdbTAd77Lit/PpD.kQ.SU3KJc1nNZKW99rdIqIfcD/MuYNYitK', -- EveryBazaar@Cust2026
  'CUSTOMER',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
),
(
  'usr-demo-seller',
  'Ramesh Sharma (Demo Seller)',
  'demo.seller@everybazaar.in',
  '9800000002',
  '$2b$10$8advp78BX9G3UC4uCnfRD.XSy7DCZsu0OGj.2Shbg4VsQ35O9G6.2', -- EveryBazaar@Seller2026
  'MERCHANT',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
),
(
  'usr-demo-rider',
  'Vikram Singh (Demo Rider)',
  'demo.rider@everybazaar.in',
  '9876543210',
  '$2b$10$bRRTOm8e5VyXJps2KWHfA.z5LjgmpSCoU1mqCwYNenjN7VzokxOwa', -- EveryBazaar@Rider2026
  'RIDER',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
),
(
  'usr-demo-wholesaler',
  'Rajesh Agrawal (Demo Wholesaler)',
  'demo.wholesaler@everybazaar.in',
  '9800000004',
  '$2b$10$Zax3SYcvkYm82epnxp4Y6uf/9b0K0R9z7ebT/.yetl7QW2CWIEVRO', -- EveryBazaar@Wholesale2026
  'WHOLESALER',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
)
ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  email = excluded.email,
  phone = excluded.phone,
  passwordHash = excluded.passwordHash,
  role = excluded.role,
  updatedAt = CURRENT_TIMESTAMP;

-- Also update existing demo user usr-whs-malwa with known demo password
UPDATE User SET
  email = 'wholesaler@everybazaar.in',
  passwordHash = '$2b$10$Zax3SYcvkYm82epnxp4Y6uf/9b0K0R9z7ebT/.yetl7QW2CWIEVRO',
  updatedAt = CURRENT_TIMESTAMP
WHERE id = 'usr-whs-malwa';

-- Also update existing seller sharma.kirana
UPDATE User SET
  email = 'sharma.kirana@everybazaar.in',
  passwordHash = '$2b$10$8advp78BX9G3UC4uCnfRD.XSy7DCZsu0OGj.2Shbg4VsQ35O9G6.2',
  updatedAt = CURRENT_TIMESTAMP
WHERE id = '31b5fa0d-7fee-4534-8ad0-f4f91e954d51';

-- 2. CUSTOMER SAVED ADDRESSES
INSERT INTO CustomerAddress (id, userId, label, addressLine, landmark, city, pincode, latitude, longitude, isDefault, createdAt)
VALUES
(
  'addr-demo-1',
  'usr-demo-customer',
  'Home',
  'Flat 402, Shanti Heights, 12 Palasia Square',
  'Near Palasia Police Station',
  'Indore',
  '452001',
  22.7244,
  75.8839,
  1,
  CURRENT_TIMESTAMP
),
(
  'addr-demo-2',
  'usr-demo-customer',
  'Work Office',
  'Suite 305, Brilliant Titanium, Scheme 78, Part II, Vijay Nagar',
  'Opposite Hotel Marriott',
  'Indore',
  '452010',
  22.7533,
  75.8937,
  0,
  CURRENT_TIMESTAMP
)
ON CONFLICT(id) DO UPDATE SET
  addressLine = excluded.addressLine,
  pincode = excluded.pincode;

-- 3. DEMO SELLER STORE
INSERT INTO Store (
  id, ownerId, name, slug, description, category, addressLine, city, pincode,
  latitude, longitude, serviceRadiusKm, isOpen, isVerified, commissionRatePct, createdAt, updatedAt
) VALUES (
  'store-demo-seller',
  'usr-demo-seller',
  'Sharma Kirana Store (Demo)',
  'sharma-kirana-store-demo',
  'Trusted neighbourhood grocery & daily essentials store serving Palasia and Central Indore with 30-minute hyper-local delivery.',
  'grocery',
  '14/2 Greater Kailash Road, Old Palasia',
  'Indore',
  '452001',
  22.7248,
  75.8845,
  3.5,
  1,
  1,
  3.5,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
)
ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  isOpen = 1,
  isVerified = 1,
  updatedAt = CURRENT_TIMESTAMP;

-- 4. DEMO STORE INVENTORY (15 Popular Everyday Products)
INSERT INTO Product (
  id, storeId, name, description, category, mrpPaise, pricePaise, stock,
  isAvailable, imageUrl, brand, packageSize, environment, createdAt, updatedAt
) VALUES
('prod-demo-1', 'store-demo-seller', 'Aashirvaad Shudh Chakki Atta 10kg', '100% whole wheat grain atta with 0% maida for soft rotis.', 'grocery', 44500, 38500, 45, 1, 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600', 'Aashirvaad', '10 kg', 'DEMO', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod-demo-2', 'store-demo-seller', 'Fortune Sunlite Refined Sunflower Oil 1L', 'Light and healthy edible cooking oil enriched with vitamins A and D.', 'grocery', 19000, 16500, 60, 1, 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=600', 'Fortune', '1 Litre Pouch', 'DEMO', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod-demo-3', 'store-demo-seller', 'India Gate Super Basmati Rice 5kg', 'Aged premium long-grain aromatic basmati rice for festive biryanis.', 'grocery', 67500, 59900, 25, 1, 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600', 'India Gate', '5 kg Bag', 'DEMO', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod-demo-4', 'store-demo-seller', 'Tata Tea Premium Desh Ki Chai', 'Rich blend of delicate tea leaves with strong Assam tea granules.', 'beverages', 24000, 19900, 50, 1, 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=600', 'Tata Tea', '500g', 'DEMO', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod-demo-5', 'store-demo-seller', 'Tata Salt Vaccum Evaporated Iodized Salt', 'Desh ka namak with guaranteed iodine content.', 'grocery', 2800, 2500, 120, 1, 'https://images.unsplash.com/photo-1518110925495-5fe2fda0442c?w=600', 'Tata', '1 kg', 'DEMO', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod-demo-6', 'store-demo-seller', 'Amul Salted Table Butter', 'Pure pasteurized creamy butter made from fresh cow and buffalo milk.', 'dairy', 5800, 5600, 35, 1, 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=600', 'Amul', '100g', 'DEMO', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod-demo-7', 'store-demo-seller', 'Amul Pure Cow Ghee Tin', 'Traditional golden cow ghee with rich granular aroma.', 'dairy', 67500, 62000, 18, 1, 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=600', 'Amul', '1 Litre Tin', 'DEMO', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod-demo-8', 'store-demo-seller', 'Tata Sampann Unpolished Toor Dal', 'Natural high-protein toor arhar dal without artificial polishing.', 'grocery', 19500, 16800, 40, 1, 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600', 'Tata Sampann', '1 kg', 'DEMO', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod-demo-9', 'store-demo-seller', 'Maggi 2-Minute Masala Noodles Pack of 4', 'Classic Indian masala instant noodles with signature tastemaker.', 'grocery', 6000, 5400, 60, 1, 'https://images.unsplash.com/photo-1612927601601-6638404737ce?w=600', 'Nestle', '280g (4x70g)', 'DEMO', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod-demo-10', 'store-demo-seller', 'Brooke Bond Red Label Strong CTC Tea', 'High-quality Assam tea blend for energetic everyday chai.', 'beverages', 34000, 29900, 32, 1, 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=600', 'Brooke Bond', '500g', 'DEMO', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod-demo-11', 'store-demo-seller', 'Surf Excel Quick Wash Detergent Powder', 'Superior stain-removal laundry powder with active oxygen bubbles.', 'household', 23000, 19500, 28, 1, 'https://images.unsplash.com/photo-1583947215259-38e31be8751f?w=600', 'Surf Excel', '1 kg', 'DEMO', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod-demo-12', 'store-demo-seller', 'Vim Dishwash Gel Lemon Anti-Germs', 'Thick concentrated grease-clearing lemon dishwash gel.', 'household', 15500, 12900, 40, 1, 'https://images.unsplash.com/photo-1585421514738-01798e348b17?w=600', 'Vim', '500ml Bottle', 'DEMO', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod-demo-13', 'store-demo-seller', 'Dettol Original Germ Protection Bathing Soap', 'Antibacterial body soap with 99.9% germ protection.', 'personal_care', 16500, 14200, 50, 1, 'https://images.unsplash.com/photo-1600857544200-b2f666a9a2ec?w=600', 'Dettol', 'Pack of 3 (125g each)', 'DEMO', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod-demo-14', 'store-demo-seller', 'Colgate Total Advanced Health Toothpaste', '12-hour antibacterial whole-mouth protection fluoride paste.', 'personal_care', 12500, 10800, 45, 1, 'https://images.unsplash.com/photo-1559591937-e10f13501a33?w=600', 'Colgate', '150g', 'DEMO', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod-demo-15', 'store-demo-seller', 'Madhur Pure & Hygienic Refined Sugar', 'Untouched by hand, sulphur-free sparkling white refined sugar.', 'grocery', 6500, 5800, 80, 1, 'https://images.unsplash.com/photo-1581441363689-1f3c3c414635?w=600', 'Madhur', '1 kg', 'DEMO', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  pricePaise = excluded.pricePaise,
  stock = excluded.stock,
  isAvailable = excluded.isAvailable;

-- Also copy products to existing store 0cf94b4f-6cc4-4f2d-a05e-0f7ed8fa3b0f (Sharma Kirana Palasia) so logging in as either works!
INSERT OR IGNORE INTO Product (
  id, storeId, name, description, category, mrpPaise, pricePaise, stock,
  isAvailable, imageUrl, brand, packageSize, environment, createdAt, updatedAt
)
SELECT 'prod-sk-' || substr(id, 11), '0cf94b4f-6cc4-4f2d-a05e-0f7ed8fa3b0f', name, description, category, mrpPaise, pricePaise, stock, isAvailable, imageUrl, brand, packageSize, environment, createdAt, updatedAt
FROM Product WHERE storeId = 'store-demo-seller';

-- 5. DEMO CUSTOMER & SELLER ORDERS
INSERT INTO "Order" (
  id, orderNumber, customerId, storeId, status, fulfillmentMode,
  itemSubtotalPaise, deliveryFeePaise, taxPaise, discountPaise, totalAmountPaise,
  commissionPaise, merchantPayablePaise, platformRevenuePaise, createdAt, updatedAt
) VALUES
(
  'ord-demo-101',
  'EB-ORD-DEMO-101',
  'usr-demo-customer',
  'store-demo-seller',
  'DELIVERED',
  'MERCHANT_DELIVERY',
  145000,
  0,
  0,
  0,
  145000,
  5075,
  139925,
  5075,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
),
(
  'ord-demo-102',
  'EB-ORD-DEMO-102',
  'usr-demo-customer',
  'store-demo-seller',
  'PLACED',
  'PICKUP',
  62000,
  0,
  0,
  0,
  62000,
  2170,
  59830,
  2170,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
),
(
  'ord-demo-103',
  'EB-ORD-DEMO-103',
  'usr-demo-customer',
  'store-demo-seller',
  'ACCEPTED',
  'MERCHANT_DELIVERY',
  85000,
  3500,
  0,
  0,
  88500,
  2975,
  82025,
  6475,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
)
ON CONFLICT(id) DO UPDATE SET
  status = excluded.status,
  totalAmountPaise = excluded.totalAmountPaise;

-- Order Items
INSERT INTO OrderItem (id, orderId, productId, productName, quantity, unitPricePaise, totalPricePaise)
VALUES
('oi-demo-101-1', 'ord-demo-101', 'prod-demo-1', 'Aashirvaad Shudh Chakki Atta 10kg', 2, 38500, 77000),
('oi-demo-101-2', 'ord-demo-101', 'prod-demo-7', 'Amul Pure Cow Ghee Tin', 1, 62000, 62000),
('oi-demo-101-3', 'ord-demo-101', 'prod-demo-5', 'Tata Salt Vaccum Evaporated Iodized Salt', 2, 2500, 5000),
('oi-demo-102-1', 'ord-demo-102', 'prod-demo-7', 'Amul Pure Cow Ghee Tin', 1, 62000, 62000),
('oi-demo-103-1', 'ord-demo-103', 'prod-demo-2', 'Fortune Sunlite Refined Sunflower Oil 1L', 2, 16500, 33000),
('oi-demo-103-2', 'ord-demo-103', 'prod-demo-4', 'Tata Tea Premium Desh Ki Chai', 2, 19900, 39800),
('oi-demo-103-3', 'ord-demo-103', 'prod-demo-9', 'Maggi 2-Minute Masala Noodles Pack of 4', 2, 5400, 10800)
ON CONFLICT(id) DO UPDATE SET
  quantity = excluded.quantity;

-- 6. DEMO DELIVERY PARTNER PROFILE & ONBOARDING
INSERT INTO RiderProfile (
  id, userId, riderCode, vehicleType, vehicleNumber, drivingLicenceNumber, panNumber, bankAccountNumber, bankIfsc,
  emergencyContactName, emergencyContactPhone, isVerified, isActive, isOnline, currentLatitude, currentLongitude,
  rating, totalDeliveries, approvalStatus, serviceArea, createdAt, updatedAt
) VALUES (
  'rp-demo-rider',
  'usr-demo-rider',
  'EB-RIDER-IND-2026',
  'MOTORCYCLE',
  'MP 09 VQ 7890',
  'MP09-20220014892',
  'ABCDE1234F',
  '919876543210',
  'SBIN0001234',
  'Suresh Singh (Father)',
  '9876543211',
  1,
  1,
  1,
  22.7244,
  75.8839,
  4.9,
  28,
  'APPROVED',
  'Indore Hyperlocal - Palasia & Central Zones',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
)
ON CONFLICT(id) DO UPDATE SET
  approvalStatus = 'APPROVED',
  isOnline = 1,
  vehicleNumber = excluded.vehicleNumber,
  drivingLicenceNumber = excluded.drivingLicenceNumber;

-- Rider Vehicle
INSERT INTO DeliveryPartnerVehicle (id, partnerId, vehicleType, registrationNumber, makeModel, rcDocumentUrl, insurancePolicyNumber, isVerified, isActive, createdAt, updatedAt)
VALUES (
  'dpv-demo-rider-1',
  'rp-demo-rider',
  'MOTORCYCLE',
  'MP 09 VQ 7890',
  'Hero Splendor Plus BS6',
  'https://media.everybazaar.in/rc/demo-rc.pdf',
  'POL-IND-88992',
  1,
  1,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
)
ON CONFLICT(id) DO UPDATE SET
  registrationNumber = excluded.registrationNumber;

-- Rider Earnings History
INSERT INTO RiderEarningLedger (id, riderId, type, amountPaise, description, settlementStatus, createdAt)
VALUES
('rel-demo-1', 'rp-demo-rider', 'PAYOUT', 4500, 'Completed delivery EB-ORD-DEMO-101 to Saket Nagar', 'SETTLED', CURRENT_TIMESTAMP),
('rel-demo-2', 'rp-demo-rider', 'INCENTIVE', 1500, 'Peak lunch hour fast-completion incentive', 'SETTLED', CURRENT_TIMESTAMP),
('rel-demo-3', 'rp-demo-rider', 'PAYOUT', 5000, 'Completed grocery trip from Sharma Kirana Store', 'UNSETTLED', CURRENT_TIMESTAMP)
ON CONFLICT(id) DO UPDATE SET
  amountPaise = excluded.amountPaise;

-- 7. DEMO WHOLESALER PROFILE, WAREHOUSE & CATALOGUE
INSERT INTO WholesalerProfile (
  id, userId, businessName, legalBusinessName, slug, businessType, hasGst, gstin, panNumber,
  businessAddress, city, state, pincode, contactName, contactPhone, contactEmail,
  serviceableRegions, paymentPreferences, verificationStatus, isVerified, createdAt, updatedAt
) VALUES (
  'whp-demo-wholesaler',
  'usr-demo-wholesaler',
  'Malwa Agro & FMCG Wholesale Corp',
  'Malwa Agro & FMCG Trading Private Limited',
  'malwa-agro-fmcg-wholesale',
  'DISTRIBUTOR',
  1,
  '23AABCM1234F1Z5',
  'AABCM1234F',
  'Plot 18, Commercial Block C, Siyaganj Wholesale Mandi',
  'Indore',
  'Madhya Pradesh',
  '452007',
  'Rajesh Agrawal',
  '9800000004',
  'wholesale@everybazaar.in',
  '["Indore Urban","Ujjain","Dewas","Dhar","Pithampur Industrial Area"]',
  '["NEFT_RTGS","UPI_BUSINESS","CREDIT_15_DAYS","ON_DELIVERY_CHEQUE"]',
  'VERIFIED',
  1,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
)
ON CONFLICT(id) DO UPDATE SET
  businessName = excluded.businessName,
  isVerified = 1,
  updatedAt = CURRENT_TIMESTAMP;

-- Wholesale Warehouse
INSERT INTO WholesaleWarehouse (id, wholesalerId, name, addressLine, city, state, pincode, contactPhone, isDefault, isActive, createdAt, updatedAt)
VALUES
(
  'wh-demo-1',
  'whp-demo-wholesaler',
  'Siyaganj Central Distribution Depot',
  'Godown 4-5, Near Lohamandi Gate, Siyaganj',
  'Indore',
  'Madhya Pradesh',
  '452007',
  '9800000004',
  1,
  1,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
),
(
  'wh-demo-2',
  'whp-demo-wholesaler',
  'Pithampur Logistics Park Warehouse',
  'Sector 3, Industrial Area, Pithampur',
  'Dhar',
  'Madhya Pradesh',
  '454775',
  '9800000004',
  0,
  1,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
)
ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  isActive = 1;

-- Wholesale Categories
INSERT INTO WholesaleCategory (id, name, slug, description, isActive, sortOrder, createdAt, updatedAt)
VALUES
('whcat-grains', 'Grains & Pulses (Khadyann)', 'grains-and-pulses', 'Commercial bulk staples, atta, wheat, dal and basmati rice.', 1, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('whcat-oils', 'Edible Oils & Ghee (Tel & Ghee)', 'edible-oils-ghee', 'Commercial 15L tins, bulk mustard, sunflower and soybean oil.', 1, 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT(id) DO UPDATE SET
  name = excluded.name;

-- Wholesale Products
INSERT INTO WholesaleProduct (
  id, wholesalerId, categoryId, warehouseId, title, slug, brand, description, mainImageUrl,
  sku, unitOfMeasurement, packageSize, moq, basePricePaise, listingType, dispatchTime, status, approvalStatus, createdAt, updatedAt
) VALUES
(
  'whp-prod-1',
  'whp-demo-wholesaler',
  'whcat-grains',
  'wh-demo-1',
  'MP Sharbati Premium Chakki Fresh Atta (50kg Commercial Sack)',
  'mp-sharbati-commercial-atta-50kg',
  'Malwa Gold',
  'Commercial bakery & retail pack 50kg double-laminated gunny sack. 100% pure Sehore Sharbati wheat.',
  'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600',
  'MP-ATT-50KG',
  '50kg Sack',
  '50 kg',
  20,
  165000,
  'TIERED',
  '24 Hours',
  'ACTIVE',
  'APPROVED',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
),
(
  'whp-prod-2',
  'whp-demo-wholesaler',
  'whcat-grains',
  'wh-demo-1',
  'Indore Royal 1121 Steam Basmati Rice (25kg Bag)',
  'indore-royal-1121-basmati-25kg',
  'Indore Royal',
  'Extra long grain steam basmati rice with exceptional aroma and 2x elongation. Packed in 25kg non-woven commercial bag.',
  'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600',
  'ROY-RICE-25KG',
  '25kg Bag',
  '25 kg',
  15,
  145000,
  'TIERED',
  '24 Hours',
  'ACTIVE',
  'APPROVED',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
),
(
  'whp-prod-3',
  'whp-demo-wholesaler',
  'whcat-oils',
  'wh-demo-1',
  'Fortune Kachi Ghani Pure Mustard Oil (15L Tin Box)',
  'fortune-kachi-ghani-mustard-oil-15l',
  'Fortune',
  '15 Litre heavy duty square tin. Cold-pressed traditional pungent sarson tel for restaurant and retail resale.',
  'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=600',
  'FORT-15L-TIN',
  '15L Tin',
  '15 Litre',
  10,
  185000,
  'TIERED',
  '24 Hours',
  'ACTIVE',
  'APPROVED',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
),
(
  'whp-prod-4',
  'whp-demo-wholesaler',
  'whcat-grains',
  'wh-demo-2',
  'Tata Salt Vacuum Evaporated Commercial Bundle (1kg x 25 pkts)',
  'tata-salt-commercial-bundle-25kg',
  'Tata Salt',
  'Master carton containing 25 units of 1kg retail packs. Standard FMCG distribution pricing.',
  'https://images.unsplash.com/photo-1518110925495-5fe2fda0442c?w=600',
  'TATA-SALT-25KG',
  '25kg Bundle (25x1kg)',
  '25 kg',
  5,
  57500,
  'TIERED',
  '48 Hours',
  'ACTIVE',
  'APPROVED',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
)
ON CONFLICT(id) DO UPDATE SET
  title = excluded.title,
  basePricePaise = excluded.basePricePaise,
  status = 'ACTIVE',
  approvalStatus = 'APPROVED';

-- Wholesale Price Tiers
INSERT INTO WholesalePriceTier (id, productId, minQty, maxQty, pricePaise, createdAt)
VALUES
('tier-1-1', 'whp-prod-1', 20, 49, 165000, CURRENT_TIMESTAMP),
('tier-1-2', 'whp-prod-1', 50, 500, 158000, CURRENT_TIMESTAMP),
('tier-2-1', 'whp-prod-2', 15, 39, 145000, CURRENT_TIMESTAMP),
('tier-2-2', 'whp-prod-2', 40, 200, 138000, CURRENT_TIMESTAMP),
('tier-3-1', 'whp-prod-3', 10, 24, 185000, CURRENT_TIMESTAMP),
('tier-3-2', 'whp-prod-3', 25, 100, 178000, CURRENT_TIMESTAMP),
('tier-4-1', 'whp-prod-4', 5, 19, 57500, CURRENT_TIMESTAMP),
('tier-4-2', 'whp-prod-4', 20, 100, 52500, CURRENT_TIMESTAMP)
ON CONFLICT(id) DO UPDATE SET
  pricePaise = excluded.pricePaise;

-- Wholesale Inventory
INSERT INTO WholesaleInventory (id, productId, warehouseId, availableQty, reservedQty, lowStockThreshold, updatedAt)
VALUES
('whinv-1', 'whp-prod-1', 'wh-demo-1', 800, 50, 50, CURRENT_TIMESTAMP),
('whinv-2', 'whp-prod-2', 'wh-demo-1', 500, 20, 40, CURRENT_TIMESTAMP),
('whinv-3', 'whp-prod-3', 'wh-demo-1', 320, 20, 25, CURRENT_TIMESTAMP),
('whinv-4', 'whp-prod-4', 'wh-demo-2', 190, 10, 20, CURRENT_TIMESTAMP)
ON CONFLICT(id) DO UPDATE SET
  availableQty = excluded.availableQty;

-- 8. DEMO WHOLESALE ORDERS & RFQS
INSERT INTO WholesaleOrder (
  id, orderNumber, buyerId, wholesalerId, status, paymentStatus, paymentMethod, fulfillmentMethod,
  subtotalPaise, taxPaise, shippingPaise, totalPaise, shippingAddressJson, invoiceNumber, createdAt, updatedAt
) VALUES
(
  'whord-demo-801',
  'EB-WHS-DEMO-801',
  'usr-demo-customer',
  'whp-demo-wholesaler',
  'CONFIRMED',
  'PAID',
  'BANK_TRANSFER',
  'TRANSPORTER',
  8250000,
  0,
  200000,
  8450000,
  '{"firmName":"Anand Retailers","address":"Shop 12, Malwa Mandi, Indore","pincode":"452002","phone":"9826011223"}',
  'INV-2026-EBW-801',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
),
(
  'whord-demo-802',
  'EB-WHS-DEMO-802',
  'usr-demo-seller',
  'whp-demo-wholesaler',
  'READY_TO_DISPATCH',
  'PAID',
  'ONLINE',
  'TRANSPORTER',
  3700000,
  185000,
  150000,
  4035000,
  '{"firmName":"Sharma Kirana Store","address":"14/2 Greater Kailash Road, Old Palasia, Indore","pincode":"452001","phone":"9800000002"}',
  'INV-2026-EBW-802',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
)
ON CONFLICT(id) DO UPDATE SET
  status = excluded.status,
  totalPaise = excluded.totalPaise;

-- Wholesale Order Items
INSERT INTO WholesaleOrderItem (id, orderId, productId, productTitle, sku, unitOfMeasurement, quantity, agreedUnitPricePaise, taxRatePct, taxPaise, lineTotalPaise)
VALUES
('whoi-801-1', 'whord-demo-801', 'whp-prod-1', 'MP Sharbati Premium Chakki Fresh Atta (50kg)', 'MP-ATT-50KG', '50kg Sack', 50, 165000, 0.0, 0, 8250000),
('whoi-802-1', 'whord-demo-802', 'whp-prod-3', 'Fortune Kachi Ghani Pure Mustard Oil (15L Tin)', 'FORT-15L-TIN', '15L Tin', 20, 185000, 5.0, 185000, 3885000)
ON CONFLICT(id) DO UPDATE SET
  quantity = excluded.quantity;

-- Sample Open RFQ
INSERT INTO WholesaleQuotationRequest (
  id, rfqNumber, buyerId, wholesalerId, productId, requestedQty,
  deliveryCity, deliveryState, deliveryPincode, deliveryAddress, expectedDeliveryDate, requirements, status, createdAt, updatedAt
) VALUES (
  'whrfq-demo-901',
  'EB-RFQ-DEMO-901',
  'usr-demo-seller',
  'whp-demo-wholesaler',
  'whp-prod-2',
  100,
  'Indore',
  'Madhya Pradesh',
  '452001',
  'Sharma Kirana Central Godown, Palasia Square, Indore',
  '2026-12-05',
  'Need moisture level under 12%, double-stitched non-woven bags with batch date within 30 days.',
  'OPEN',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
)
ON CONFLICT(id) DO UPDATE SET
  status = 'OPEN',
  requestedQty = excluded.requestedQty;
`;

fs.writeFileSync('d1_seed_demo_accounts.sql', sql);
console.log('d1_seed_demo_accounts.sql generated successfully.');
