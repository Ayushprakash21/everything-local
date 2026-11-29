import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * Safe, Idempotent Demo Catalogue Seeder (Minimum 25 unique products per active category)
 * - NEVER deletes existing users, stores, orders, or products.
 * - Uses deterministic IDs & INSERT OR IGNORE so repeated runs produce 0 duplicates.
 * - Usage: npx tsx server/src/seedDemoCatalogue25.ts --remote
 */

interface SeedItem {
  name: string;
  brand: string;
  pack: string;
  priceRs: number;
  mrpRs: number;
  img: string;
  desc: string;
}

const STORES = [
  '08c1eb6c-a2b4-4e2a-8ed8-229c905064ad', // Agarwal Super Mart - Palasia
  '0cf94b4f-6cc4-4f2d-a05e-0f7ed8fa3b0f', // Sharma Kirana Store
  '2df8798d-0a17-4c05-b0a4-9450bb4dffa1', // Bake Well Bakery & Dairy
  '0b97113d-cd7c-48e7-9d59-6e4424bcd263'  // Patel Super Bazaar
];

// 25+ unique realistic Indian retail products per top-level category slug
const CATEGORY_PRODUCTS: Record<string, SeedItem[]> = {
  'fruits-vegetables': [
    { name: 'Fresh Red Hybrid Onions', brand: 'Malwa Farm', pack: '1 kg', priceRs: 38, mrpRs: 48, img: '/product-images/fruits-vegetables/red-hybrid-onions.webp', desc: 'Crisp, farm-fresh Malwa red onions ideal for daily Indian curries and salads.' },
    { name: 'Ripe Country Tomatoes', brand: 'Malwa Farm', pack: '1 kg', priceRs: 34, mrpRs: 45, img: '/product-images/fruits-vegetables/ripe-country-tomatoes.webp', desc: 'Juicy red country tomatoes harvested fresh from local Indore farms.' },
    { name: 'Fresh Malwa Potatoes', brand: 'Malwa Farm', pack: '1 kg', priceRs: 28, mrpRs: 35, img: '/product-images/fruits-vegetables/fresh-malwa-potatoes.webp', desc: 'Famous thin-skinned Indore Malwa potatoes, great for sabzi, parathas and fries.' },
    { name: 'Shimla Royal Apples', brand: 'Himachal Fresh', pack: '4 pcs (500 g)', priceRs: 115, mrpRs: 140, img: '/product-images/fruits-vegetables/shimla-apples.webp', desc: 'Sweet, crunchy handpicked Shimla apples rich in dietary fibre.' },
    { name: 'Fresh Robusta Bananas', brand: 'Nimar Farms', pack: '1 dozen (12 pcs)', priceRs: 48, mrpRs: 60, img: '/product-images/fruits-vegetables/fresh-bananas.webp', desc: 'Naturally ripened sweet yellow bananas packed with potassium and energy.' },
    { name: 'Fresh Coriander Leaves (Dhaniya)', brand: 'Local Greens', pack: '100 g', priceRs: 15, mrpRs: 22, img: '/product-images/fruits-vegetables/fresh-coriander.webp', desc: 'Aromatic garden-fresh green coriander bunch for garnishing and chutneys.' },
    { name: 'Fresh Ginger (Adrak)', brand: 'Malwa Farm', pack: '250 g', priceRs: 42, mrpRs: 55, img: '/product-images/fruits-vegetables/fresh-ginger.webp', desc: 'Zesty, fibrous fresh ginger root for masala chai and Indian cooking.' },
    { name: 'Fresh Kagzi Lemons (Nimbu)', brand: 'Nimar Farms', pack: '6 pcs', priceRs: 25, mrpRs: 35, img: '/product-images/fruits-vegetables/fresh-lemon.webp', desc: 'Thin-skinned juicy yellow lemons bursting with tangy citrus flavour.' },
    { name: 'Spicy Green Chillies (Hari Mirch)', brand: 'Malwa Farm', pack: '100 g', priceRs: 16, mrpRs: 22, img: '/product-images/fruits-vegetables/green-chillies.webp', desc: 'Fresh dark green chillies sorted daily for authentic Indian tadka.' },
    { name: 'Ratnagiri Alphonso Mangoes', brand: 'Konkan Gold', pack: '2 pcs (500 g)', priceRs: 240, mrpRs: 290, img: '/product-images/fruits-vegetables/alphonso-mangoes.webp', desc: 'Rich, aromatic, naturally ripened Alphonso mangoes.' },
    { name: 'Fresh Baby Spinach (Palak)', brand: 'Local Greens', pack: '250 g', priceRs: 24, mrpRs: 32, img: '/product-images/fruits-vegetables/fresh-coriander.webp', desc: 'Tender, iron-rich green spinach leaves washed and packed hygienically.' },
    { name: 'Fresh Methi (Fenugreek) Bunch', brand: 'Local Greens', pack: '200 g', priceRs: 22, mrpRs: 30, img: '/product-images/fruits-vegetables/fresh-coriander.webp', desc: 'Aromatic fresh fenugreek leaves ideal for aloo methi and thepla.' },
    { name: 'Fresh Mint Leaves (Pudina)', brand: 'Local Greens', pack: '100 g', priceRs: 14, mrpRs: 20, img: '/product-images/fruits-vegetables/fresh-coriander.webp', desc: 'Cooling fresh mint bunch for mint chutney, raita and summer coolers.' },
    { name: 'Desi Bhindi (Lady Finger)', brand: 'Malwa Farm', pack: '500 g', priceRs: 32, mrpRs: 42, img: '/product-images/fruits-vegetables/green-chillies.webp', desc: 'Tender, snap-fresh green bhindi hand-sorted for daily cooking.' },
    { name: 'Green Shimla Mirch (Capsicum)', brand: 'Malwa Farm', pack: '500 g', priceRs: 38, mrpRs: 48, img: '/product-images/fruits-vegetables/green-chillies.webp', desc: 'Crunchy green bell peppers ideal for paneer tikka, stir-fries and salads.' },
    { name: 'Fresh English Cucumber', brand: 'Malwa Farm', pack: '500 g', priceRs: 29, mrpRs: 38, img: '/product-images/fruits-vegetables/fresh-lemon.webp', desc: 'Seedless, hydrating green cucumbers perfect for salads and raita.' },
    { name: 'Fresh Red Carrots (Gajar)', brand: 'Malwa Farm', pack: '500 g', priceRs: 30, mrpRs: 40, img: '/product-images/fruits-vegetables/ripe-country-tomatoes.webp', desc: 'Sweet, crisp carrots great for salads, soups and gajar halwa.' },
    { name: 'Fresh Cauliflower (Phool Gobhi)', brand: 'Malwa Farm', pack: '1 pc (500 g)', priceRs: 35, mrpRs: 45, img: '/product-images/fruits-vegetables/fresh-malwa-potatoes.webp', desc: 'Tight, clean white cauliflower florets ready for gobhi paratha or sabzi.' },
    { name: 'Sweet Pomegranate (Anar)', brand: 'Solapur Fresh', pack: '500 g', priceRs: 95, mrpRs: 120, img: '/product-images/fruits-vegetables/shimla-apples.webp', desc: 'Ruby-red sweet pomegranate pearls packed with antioxidants.' },
    { name: 'Nagpur Sweet Oranges (Santra)', brand: 'Nagpur Orchards', pack: '1 kg', priceRs: 78, mrpRs: 95, img: '/product-images/fruits-vegetables/alphonso-mangoes.webp', desc: 'Juicy Nagpur mandarins rich in Vitamin C.' },
    { name: 'Fresh Papaya (Papita)', brand: 'Nimar Farms', pack: '1 pc (900 g)', priceRs: 52, mrpRs: 68, img: '/product-images/fruits-vegetables/alphonso-mangoes.webp', desc: 'Naturally sweet ripe papaya, great for breakfast bowls and digestion.' },
    { name: 'Fresh Green Peas (Matar)', brand: 'Malwa Farm', pack: '500 g', priceRs: 49, mrpRs: 65, img: '/product-images/fruits-vegetables/green-chillies.webp', desc: 'Sweet, tender green peas pods for matar paneer and pulao.' },
    { name: 'Fresh Garlic (Lehsun)', brand: 'Mandsaur Farm', pack: '250 g', priceRs: 58, mrpRs: 72, img: '/product-images/fruits-vegetables/red-hybrid-onions.webp', desc: 'Bold, aromatic Mandsaur garlic cloves for everyday tadka.' },
    { name: 'Sprouted Moong Salad Pack', brand: 'Healthy Bowl', pack: '200 g', priceRs: 36, mrpRs: 45, img: '/product-images/fruits-vegetables/fresh-coriander.webp', desc: 'Hygienically sprouted green moong ready for protein-rich salads.' },
    { name: 'Sweet Corn Kernels Pack', brand: 'Healthy Bowl', pack: '250 g', priceRs: 45, mrpRs: 58, img: '/product-images/fruits-vegetables/fresh-bananas.webp', desc: 'Tender golden sweet corn kernels ready to steam or sauté.' }
  ],
  'atta-rice-dal': [
    { name: 'Aashirvaad Shudh Chakki Atta', brand: 'Aashirvaad', pack: '5 kg', priceRs: 235, mrpRs: 265, img: '/product-images/groceries/aashirvaad-chakki-atta.webp', desc: '100% whole wheat chakki-milled atta for soft, fluffy rotis.' },
    { name: 'MP Sharbati Whole Wheat Atta', brand: 'Malwa Gold', pack: '10 kg', priceRs: 440, mrpRs: 490, img: '/product-images/groceries/sharbati-wheat-atta.webp', desc: 'Premium Sehore Sharbati wheat flour with natural sweetness.' },
    { name: 'India Gate Classic Basmati Rice', brand: 'India Gate', pack: '1 kg', priceRs: 138, mrpRs: 165, img: '/product-images/groceries/india-gate-basmati-rice.webp', desc: 'Aged extra-long grain basmati rice for fragrant biryani and pulao.' },
    { name: 'Unpolished Toor (Arhar) Dal', brand: 'Tata Sampann', pack: '1 kg', priceRs: 168, mrpRs: 195, img: '/product-images/groceries/toor-dal.webp', desc: 'Protein-rich unpolished yellow pigeon peas for daily dal tadka.' },
    { name: 'Unpolished Moong Dal Yellow', brand: 'Tata Sampann', pack: '1 kg', priceRs: 142, mrpRs: 168, img: '/product-images/groceries/moong-dal.webp', desc: 'Light, easy-to-digest split yellow moong dal.' },
    { name: 'Chana Dal Premium', brand: 'Tata Sampann', pack: '1 kg', priceRs: 98, mrpRs: 118, img: '/product-images/groceries/chana-dal.webp', desc: 'Nutty, high-protein Bengal gram split dal.' },
    { name: 'Masoor Dal Red Split', brand: 'Local Harvest', pack: '1 kg', priceRs: 112, mrpRs: 135, img: '/product-images/groceries/masoor-dal.webp', desc: 'Quick-cooking red lentils sorted cleanly.' },
    { name: 'Indori Thick Poha (Flattened Rice)', brand: 'Indore Classic', pack: '1 kg', priceRs: 58, mrpRs: 72, img: '/product-images/groceries/indori-poha.webp', desc: 'Authentic Indore-style thick flattened rice for morning poha.' },
    { name: 'Shudh Chana Besan (Gram Flour)', brand: 'Fortune', pack: '1 kg', priceRs: 105, mrpRs: 125, img: '/product-images/groceries/besan.webp', desc: 'Fine 100% chana dal besan for pakoras, kadhi and laddoos.' },
    { name: 'Premium Sooji / Rava', brand: 'Rajdhani', pack: '500 g', priceRs: 36, mrpRs: 45, img: '/product-images/groceries/sooji-rava.webp', desc: 'Coarse semolina ideal for upma, rava idli and halwa.' },
    { name: 'Kabuli Chana (White Chickpeas)', brand: 'Tata Sampann', pack: '1 kg', priceRs: 158, mrpRs: 185, img: '/product-images/groceries/kabuli-chana.webp', desc: 'Bold white chickpeas for Amritsari chole and salads.' },
    { name: 'Kashmiri Red Rajma', brand: 'Tata Sampann', pack: '1 kg', priceRs: 165, mrpRs: 190, img: '/product-images/groceries/rajma.webp', desc: 'Rich, creamy red kidney beans for authentic rajma chawal.' },
    { name: 'Daawat Rozana Gold Basmati Rice', brand: 'Daawat', pack: '5 kg', priceRs: 485, mrpRs: 560, img: '/product-images/groceries/india-gate-basmati-rice.webp', desc: 'Everyday slender basmati rice with delightful aroma.' },
    { name: 'Sona Masoori Steam Rice', brand: '24 Mantra', pack: '5 kg', priceRs: 360, mrpRs: 420, img: '/product-images/groceries/india-gate-basmati-rice.webp', desc: 'Lightweight daily-meal South Indian steam rice.' },
    { name: 'MP Lokwan Wheat Chakki Atta', brand: 'Pillsbury', pack: '5 kg', priceRs: 225, mrpRs: 255, img: '/product-images/groceries/aashirvaad-chakki-atta.webp', desc: 'Soft-roti whole wheat flour milled from Lokwan grains.' },
    { name: 'Multigrain Chakki Atta', brand: 'Aashirvaad', pack: '5 kg', priceRs: 295, mrpRs: 335, img: '/product-images/groceries/sharbati-wheat-atta.webp', desc: 'Blend of 6 nutritious grains including oats, ragi, chana and soya.' },
    { name: 'Roasted Wheat Dalia (Broken Wheat)', brand: 'Rajdhani', pack: '500 g', priceRs: 42, mrpRs: 52, img: '/product-images/groceries/indori-poha.webp', desc: 'High-fibre broken wheat for savoury khichdi and sweet dalia.' },
    { name: 'Urad Dal Whole Black (Sabut)', brand: 'Tata Sampann', pack: '1 kg', priceRs: 155, mrpRs: 180, img: '/product-images/groceries/masoor-dal.webp', desc: 'Whole black urad ideal for slow-simmered dal makhani.' },
    { name: 'Green Moong Whole (Sabut)', brand: 'Local Harvest', pack: '1 kg', priceRs: 138, mrpRs: 160, img: '/product-images/groceries/moong-dal.webp', desc: 'Whole green gram great for sprouting and healthy curries.' },
    { name: 'Kala Chana (Desi Brown Chickpeas)', brand: 'Local Harvest', pack: '1 kg', priceRs: 96, mrpRs: 115, img: '/product-images/groceries/kabuli-chana.webp', desc: 'High-fibre desi kala chana for curries and boiled chaat.' },
    { name: 'Makai Atta (Yellow Corn Flour)', brand: 'Rajdhani', pack: '1 kg', priceRs: 68, mrpRs: 82, img: '/product-images/groceries/besan.webp', desc: 'Stone-ground yellow maize flour for makki ki roti.' },
    { name: 'Jowar (Sorghum) Millet Flour', brand: 'Organic Tattva', pack: '1 kg', priceRs: 88, mrpRs: 105, img: '/product-images/groceries/sharbati-wheat-atta.webp', desc: 'Gluten-free jowar bhakri flour rich in minerals.' },
    { name: 'Bajra (Pearl Millet) Flour', brand: 'Organic Tattva', pack: '1 kg', priceRs: 84, mrpRs: 99, img: '/product-images/groceries/sharbati-wheat-atta.webp', desc: 'Warming winter millet flour for traditional bajra rotis.' },
    { name: 'Sabudana (Sago Pearls) Medium', brand: 'Rajdhani', pack: '500 g', priceRs: 54, mrpRs: 68, img: '/product-images/groceries/sooji-rava.webp', desc: 'Clean white tapioca pearls for sabudana khichdi and vada.' },
    { name: 'Kolam Everyday Steam Rice', brand: 'Local Harvest', pack: '5 kg', priceRs: 390, mrpRs: 450, img: '/product-images/groceries/india-gate-basmati-rice.webp', desc: 'Soft, aromatic Kolam rice preferred by Indore households.' }
  ],
  'dairy-bread-eggs': [
    { name: 'Sanchi Gold Full Cream Milk', brand: 'Sanchi', pack: '1 L', priceRs: 66, mrpRs: 68, img: '/product-images/dairy-bakery/sanchi-gold-milk.webp', desc: 'MP Cooperative rich full cream fresh milk.' },
    { name: 'Amul Taaza Toned Milk', brand: 'Amul', pack: '1 L', priceRs: 54, mrpRs: 56, img: '/product-images/dairy-bakery/sanchi-gold-milk.webp', desc: 'Fresh toned milk for everyday tea, coffee and cereal.' },
    { name: 'Amul Pasteurised Salted Butter', brand: 'Amul', pack: '100 g', priceRs: 58, mrpRs: 60, img: '/product-images/dairy-bakery/amul-butter.webp', desc: 'Classic creamy Amul butter for toast, pav bhaji and parathas.' },
    { name: 'Fresh Malai Paneer Block', brand: 'Sanchi', pack: '200 g', priceRs: 88, mrpRs: 98, img: '/product-images/dairy-bakery/fresh-paneer.webp', desc: 'Soft, rich cottage cheese block for paneer butter masala and bhurji.' },
    { name: 'Fresh Whole Wheat Brown Bread', brand: 'Bake Well', pack: '400 g', priceRs: 48, mrpRs: 52, img: '/product-images/dairy-bakery/fresh-whole-wheat-bread.webp', desc: 'Soft freshly baked whole wheat sandwich bread.' },
    { name: 'Farm Fresh White Eggs', brand: 'Poultry Fresh', pack: '6 pcs', priceRs: 46, mrpRs: 54, img: '/product-images/dairy-bakery/farm-eggs.webp', desc: 'Clean, protein-rich farm fresh eggs.' },
    { name: 'Farm Fresh White Eggs Tray', brand: 'Poultry Fresh', pack: '12 pcs', priceRs: 88, mrpRs: 102, img: '/product-images/dairy-bakery/farm-eggs.webp', desc: 'Dozen pack of fresh white eggs.' },
    { name: 'Amul Masti Dahi (Curd) Cup', brand: 'Amul', pack: '400 g', priceRs: 35, mrpRs: 38, img: '/product-images/dairy-bakery/fresh-paneer.webp', desc: 'Thick, creamy probiotic curd.' },
    { name: 'Sanchi Shudh Dahi Pouch', brand: 'Sanchi', pack: '500 g', priceRs: 40, mrpRs: 44, img: '/product-images/dairy-bakery/sanchi-gold-milk.webp', desc: 'Fresh local dairy curd for raita and lassi.' },
    { name: 'Amul Processed Cheese Cubes', brand: 'Amul', pack: '200 g (8 cubes)', priceRs: 128, mrpRs: 135, img: '/product-images/dairy-bakery/amul-butter.webp', desc: 'Individually wrapped creamy cheese cubes.' },
    { name: 'Amul Mozzarella Diced Cheese', brand: 'Amul', pack: '200 g', priceRs: 118, mrpRs: 130, img: '/product-images/dairy-bakery/fresh-paneer.webp', desc: 'Stretchy pizza-grade diced mozzarella cheese.' },
    { name: 'Amul Fresh Cream Tetra Pack', brand: 'Amul', pack: '250 ml', priceRs: 68, mrpRs: 72, img: '/product-images/dairy-bakery/sanchi-gold-milk.webp', desc: '25% milk fat fresh cream for gravies and desserts.' },
    { name: 'Classic White Sandwich Bread', brand: 'Britannia', pack: '400 g', priceRs: 42, mrpRs: 45, img: '/product-images/dairy-bakery/fresh-whole-wheat-bread.webp', desc: 'Soft enriched white bread loaf.' },
    { name: 'Multigrain Seeded Loaf Bread', brand: 'Bake Well', pack: '400 g', priceRs: 58, mrpRs: 65, img: '/product-images/dairy-bakery/fresh-whole-wheat-bread.webp', desc: 'Wholesome bread topped with flax, sunflower and sesame seeds.' },
    { name: 'Fresh Pav Buns Pack (6 pcs)', brand: 'Bake Well', pack: '6 pcs', priceRs: 30, mrpRs: 35, img: '/product-images/dairy-bakery/fresh-whole-wheat-bread.webp', desc: 'Soft ladi pav buns for vada pav and pav bhaji.' },
    { name: 'Burger Buns Sesame Pack (4 pcs)', brand: 'Bake Well', pack: '4 pcs', priceRs: 36, mrpRs: 42, img: '/product-images/dairy-bakery/fresh-whole-wheat-bread.webp', desc: 'Fluffy sesame-topped burger buns.' },
    { name: 'Amul Cow Milk Fresh Pouch', brand: 'Amul', pack: '1 L', priceRs: 56, mrpRs: 58, img: '/product-images/dairy-bakery/sanchi-gold-milk.webp', desc: 'Light, easy-to-digest pure cow milk.' },
    { name: 'Mother Dairy Mishti Doi', brand: 'Mother Dairy', pack: '400 g', priceRs: 78, mrpRs: 85, img: '/product-images/dairy-bakery/fresh-paneer.webp', desc: 'Authentic Bengali caramelized sweet curd.' },
    { name: 'Epigamia Greek Yogurt Natural', brand: 'Epigamia', pack: '90 g', priceRs: 48, mrpRs: 55, img: '/product-images/dairy-bakery/fresh-paneer.webp', desc: 'High-protein strained Greek yogurt.' },
    { name: 'Free-Range Brown Eggs', brand: 'Hen Fruit', pack: '6 pcs', priceRs: 78, mrpRs: 90, img: '/product-images/dairy-bakery/farm-eggs.webp', desc: 'Nutritious brown eggs from free-range farms.' },
    { name: 'Amul Cheese Slices (10 Slices)', brand: 'Amul', pack: '200 g', priceRs: 138, mrpRs: 145, img: '/product-images/dairy-bakery/amul-butter.webp', desc: 'Melty cheddar cheese slices for burgers and grilled sandwiches.' },
    { name: 'Sanchi Masala Chaach (Buttermilk)', brand: 'Sanchi', pack: '500 ml', priceRs: 20, mrpRs: 22, img: '/product-images/dairy-bakery/sanchi-gold-milk.webp', desc: 'Spiced refreshing buttermilk with jeera and rock salt.' },
    { name: 'Nutralite Fat Spread Classic', brand: 'Nutralite', pack: '500 g', priceRs: 135, mrpRs: 155, img: '/product-images/dairy-bakery/amul-butter.webp', desc: 'Cholesterol-free table spread.' },
    { name: 'Fresh Garlic Bread Loaf', brand: 'Bake Well', pack: '200 g', priceRs: 55, mrpRs: 65, img: '/product-images/dairy-bakery/fresh-whole-wheat-bread.webp', desc: 'Ready-to-toast garlic herb bread loaf.' },
    { name: 'Soya Tofu Firm Block', brand: 'Morinaga / Local', pack: '200 g', priceRs: 65, mrpRs: 78, img: '/product-images/dairy-bakery/fresh-paneer.webp', desc: 'Plant-based high-protein firm soya paneer.' }
  ]
};

// Remaining 17 categories with 25 unique realistic Indian products each
const OTHER_CATEGORIES_SPEC: Array<{
  slug: string;
  img: string;
  altImg?: string;
  items: Array<[string, string, string, number, number]>; // [name, brand, pack, priceRs, mrpRs]
}> = [
  {
    slug: 'baby-care',
    img: '/category-images/baby-care.webp',
    altImg: '/product-images/pharmacy/dettol-antiseptic.webp',
    items: [
      ['Pampers Active Baby Diapers Pants (M)', 'Pampers', '34 pcs', 499, 599],
      ['Pampers Active Baby Diapers Pants (L)', 'Pampers', '30 pcs', 525, 629],
      ['MamyPoko Pants Extra Absorb (M)', 'MamyPoko', '38 pcs', 485, 579],
      ['Huggies Wonder Pants (S)', 'Huggies', '42 pcs', 449, 549],
      ['Johnson\'s BabyGentle Wipes', 'Johnson\'s', '72 wipes', 145, 175],
      ['Sebamed Baby Cleansing Bar', 'Sebamed', '100 g', 340, 385],
      ['Johnson\'s Baby No More Tears Shampoo', 'Johnson\'s', '200 ml', 195, 225],
      ['Himalaya Gentle Baby Soap', 'Himalaya', '125 g', 78, 90],
      ['Himalaya Baby Massage Oil', 'Himalaya', '200 ml', 210, 245],
      ['Johnson\'s Baby Powder Blossoms', 'Johnson\'s', '200 g', 155, 180],
      ['Cetaphil Baby Daily Lotion', 'Cetaphil', '400 ml', 680, 795],
      ['Cerelac Wheat Apple Stage 1', 'Nestle', '300 g', 275, 295],
      ['Cerelac Multigrain & Fruits Stage 3', 'Nestle', '300 g', 310, 335],
      ['Lactogen 1 Infant Formula', 'Nestle', '400 g', 445, 470],
      ['Nan Pro 2 Follow-Up Formula', 'Nestle', '400 g', 790, 830],
      ['Philips Avent Classic Feeding Bottle', 'Philips Avent', '260 ml', 399, 465],
      ['Mee Mee BPA-Free Sippy Cup', 'Mee Mee', '200 ml', 225, 275],
      ['Chicco Baby Soft Toothbrush', 'Chicco', '1 pc', 165, 199],
      ['Himalaya Diaper Rash Cream', 'Himalaya', '50 g', 120, 140],
      ['Sudocrem Antiseptic Healing Cream', 'Sudocrem', '60 g', 360, 410],
      ['Mamaearth Milky Soft Baby Face Cream', 'Mamaearth', '60 g', 179, 199],
      ['Pigeon Silicone Nipple Medium Flow', 'Pigeon', '2 pcs', 190, 220],
      ['LuvLap Baby Nail Clipper Set', 'LuvLap', '1 set', 145, 185],
      ['WaterWipes Pure Baby Wipes', 'WaterWipes', '60 wipes', 320, 360],
      ['Dexolac Stage 1 Infant Milk Powder', 'Nutricia', '400 g', 430, 460]
    ]
  },
  {
    slug: 'bakery-biscuits',
    img: '/category-images/bakery-biscuits.webp',
    altImg: '/product-images/dairy-bakery/fresh-whole-wheat-bread.webp',
    items: [
      ['Britannia Good Day Cashew Cookies', 'Britannia', '200 g', 42, 45],
      ['Britannia Good Day Butter Cookies', 'Britannia', '250 g', 55, 60],
      ['Parle-G Original Gluco Biscuits', 'Parle', '800 g', 85, 95],
      ['Parle Monaco Salted Crackers', 'Parle', '200 g', 35, 40],
      ['Sunfeast Dark Fantasy Choco Fills', 'Sunfeast', '300 g', 135, 160],
      ['Cadbury Oreo Vanilla Creme Biscuits', 'Oreo', '120 g', 35, 40],
      ['Cadbury Oreo Chocolate Creme', 'Oreo', '120 g', 35, 40],
      ['Britannia NutriChoice Digestive', 'Britannia', '200 g', 45, 50],
      ['Britannia Marie Gold Biscuits', 'Britannia', '250 g', 38, 42],
      ['Britannia Bourbon Chocolate Cream', 'Britannia', '150 g', 38, 42],
      ['Britannia Little Hearts Classic', 'Britannia', '75 g', 22, 25],
      ['Sunfeast Mom\'s Magic Cashew Almond', 'Sunfeast', '200 g', 40, 45],
      ['Hide & Seek Chocolate Chip Cookies', 'Parle', '120 g', 35, 40],
      ['Karachi Bakery Fruit Biscuits', 'Karachi Bakery', '400 g', 175, 200],
      ['Britannia Toastea Premium Rusk', 'Britannia', '275 g', 48, 55],
      ['Parle Elaichi Rusk Family Pack', 'Parle', '400 g', 62, 70],
      ['Puff Khari Crispy Tea Snack', 'Bake Well', '200 g', 55, 68],
      ['Jeera Butter Khari Biscuits', 'Bake Well', '200 g', 58, 70],
      ['Belgian Dark Chocolate Brownie', 'Bake Well', '2 pcs', 125, 150],
      ['Blueberry Crumb Muffins Pack', 'Bake Well', '4 pcs', 140, 165],
      ['Classic Vanilla Tea Cake Sliced', 'Britannia', '140 g', 45, 50],
      ['Fresh Chocolate Truffle Pastry', 'Bake Well', '1 pc', 85, 105],
      ['Butter Croissants Fresh Baked', 'Bake Well', '2 pcs', 110, 130],
      ['Unibic Choco Chip Cookies', 'Unibic', '150 g', 48, 60],
      ['Lotus Biscoff Caramelised Biscuits', 'Lotus', '125 g', 195, 225]
    ]
  },
  {
    slug: 'breakfast-instant-food',
    img: '/category-images/breakfast-instant-food.webp',
    altImg: '/product-images/groceries/indori-poha.webp',
    items: [
      ['Maggi 2-Minute Masala Noodles', 'Nestle', '420 g (6 Pack)', 84, 90],
      ['Maggi Special Masala Noodles', 'Nestle', '280 g (4 Pack)', 68, 72],
      ['Sunfeast YiPPee! Magic Masala', 'YiPPee!', '360 g', 72, 80],
      ['Top Ramen Curry Veg Noodles', 'Nissin', '280 g', 64, 70],
      ['Ching\'s Schezwan Instant Noodles', 'Ching\'s', '240 g', 58, 65],
      ['Kellogg\'s Corn Flakes Original', 'Kellogg\'s', '475 g', 185, 205],
      ['Kellogg\'s Chocos Crunchy Bites', 'Kellogg\'s', '375 g', 178, 199],
      ['Kellogg\'s Muesli Fruit & Nut', 'Kellogg\'s', '500 g', 310, 355],
      ['Bagrry\'s Crunchy Muesli No Added Sugar', 'Bagrry\'s', '400 g', 275, 315],
      ['Quaker Rolled Oats Jar', 'Quaker', '1 kg', 185, 215],
      ['Saffola Masala Oats Classic Masala', 'Saffola', '400 g', 155, 185],
      ['Saffola Veggie Twist Masala Oats', 'Saffola', '400 g', 165, 195],
      ['Borges Durum Wheat Penne Pasta', 'Borges', '500 g', 165, 199],
      ['Disano Fusilli Spiral Pasta', 'Disano', '500 g', 135, 175],
      ['Bambino Roasted Vermicelli (Seviyan)', 'Bambino', '400 g', 48, 55],
      ['MTR Rava Idli Breakfast Mix', 'MTR', '500 g', 115, 130],
      ['MTR Khaman Dhokla Instant Mix', 'MTR', '180 g', 65, 75],
      ['Gits Gulab Jamun Dessert Mix', 'Gits', '200 g', 110, 125],
      ['MTR Ready-to-Eat Upma Cup', 'MTR', '80 g', 45, 50],
      ['Haldiram\'s Minute Khana Poha', 'Haldiram\'s', '65 g', 40, 45],
      ['Knorr Classic Thick Tomato Soup', 'Knorr', '53 g', 58, 65],
      ['Knorr Hot & Sour Vegetable Soup', 'Knorr', '43 g', 58, 65],
      ['MTR Masala Dosa Instant Mix', 'MTR', '500 g', 125, 140],
      ['Yoga Bar Dark Chocolate Protein Muesli', 'Yoga Bar', '400 g', 295, 349],
      ['iD Fresh Idli Dosa Batter Pouch', 'iD Fresh', '1 kg', 95, 105]
    ]
  },
  {
    slug: 'chicken-meat-fish',
    img: '/category-images/chicken-meat-fish.webp',
    altImg: '/product-images/dairy-bakery/farm-eggs.webp',
    items: [
      ['Fresh Chicken Curry Cut (Skinless)', 'Licious / Fresh', '500 g', 165, 195],
      ['Fresh Chicken Boneless Breast', 'Licious / Fresh', '500 g', 225, 260],
      ['Chicken Drumsticks / Tangdi', 'Licious / Fresh', '500 g', 210, 245],
      ['Chicken Lollipops Fresh Cut', 'Licious / Fresh', '10 pcs', 215, 250],
      ['Chicken Mince (Keema) Lean', 'Licious / Fresh', '450 g', 235, 275],
      ['Chicken Wings Spicy Cut', 'Licious / Fresh', '500 g', 155, 185],
      ['Chicken Liver & Gizzard Clean', 'Licious / Fresh', '500 g', 115, 140],
      ['Whole Chicken Skinless Dressed', 'Local Poultry', '1 kg', 265, 310],
      ['Fresh Rohu Fish Bengali Cut', 'FreshCatch', '500 g', 245, 285],
      ['Fresh Katla Fish Curry Steaks', 'FreshCatch', '500 g', 275, 320],
      ['Basa Boneless Fish Fillets', 'FreshCatch', '500 g', 345, 399],
      ['Cleaned Medium Prawns (Jhinga)', 'FreshCatch', '250 g', 295, 350],
      ['Surmai (King Fish) Steaks', 'FreshCatch', '500 g', 540, 620],
      ['Pomfret Whole Cleaned', 'FreshCatch', '500 g', 580, 660],
      ['Fresh Goat Mutton Curry Cut', 'MeatCraft', '500 g', 445, 495],
      ['Boneless Mutton Cubes', 'MeatCraft', '500 g', 540, 599],
      ['Mutton Keema Fine Mince', 'MeatCraft', '450 g', 495, 550],
      ['Mutton Paya (Trotters) 4 pcs', 'MeatCraft', '500 g', 320, 370],
      ['Classic Chicken Seekh Kebab', 'Licious', '250 g', 195, 225],
      ['Peppery Chicken Sausages', 'Prasuma', '250 g', 185, 215],
      ['Crispy Chicken Nuggets', 'Godrej Yummiez', '300 g', 175, 210],
      ['Classic Chicken Momos Pack', 'Prasuma', '24 pcs', 265, 299],
      ['Omega-3 Enriched Brown Eggs', 'Eggoz', '10 pcs', 125, 145],
      ['Country Desi Eggs Pack', 'Local Farm', '6 pcs', 95, 115],
      ['White Protein Eggs Value Pack', 'Poultry Fresh', '30 pcs', 210, 245]
    ]
  },
  {
    slug: 'cleaning-essentials',
    img: '/category-images/cleaning-essentials.webp',
    items: [
      ['Surf Excel Easy Wash Detergent', 'Surf Excel', '1 kg', 135, 155],
      ['Surf Excel Matic Top Load Liquid', 'Surf Excel', '1 L', 215, 245],
      ['Ariel Matic Front Load Powder', 'Ariel', '2 kg', 465, 540],
      ['Tide Plus Double Power Jasmine', 'Tide', '1 kg', 122, 140],
      ['Rin Detergent Bar Value Pack', 'Rin', '4 x 250 g', 96, 110],
      ['Comfort After Wash Fabric Conditioner', 'Comfort', '860 ml', 210, 245],
      ['Vim Dishwash Gel Lemon Bottle', 'Vim', '750 ml', 165, 195],
      ['Vim Dishwash Bar Mega Pack', 'Vim', '3 x 200 g', 68, 78],
      ['Pril Lime Dishwash Liquid', 'Pril', '750 ml', 175, 205],
      ['Scotch-Brite Scrub Pad (Pack of 3)', 'Scotch-Brite', '3 pcs', 54, 65],
      ['Harpic Power Plus Toilet Cleaner', 'Harpic', '1 L', 192, 220],
      ['Lizol Disinfectant Floor Cleaner Citrus', 'Lizol', '1 L', 198, 229],
      ['Colin Glass & Surface Cleaner Spray', 'Colin', '500 ml', 98, 115],
      ['Domex Disinfectant Toilet Cleaner', 'Domex', '500 ml', 92, 105],
      ['Dettol Antiseptic Disinfectant Liquid', 'Dettol', '550 ml', 215, 245],
      ['Gala No-Dust Broom (Jhadu)', 'Gala', '1 pc', 175, 210],
      ['Scotch-Brite Cotton Floor Mop', 'Scotch-Brite', '1 pc', 295, 360],
      ['Gala Rubber Kitchen Wiper', 'Gala', '1 pc', 145, 180],
      ['Shalimar Oxo-Biodegradable Garbage Bags', 'Shalimar', '30 bags (M)', 95, 120],
      ['Ezee Liquid Detergent for Woollens', 'Ezee', '500 g', 110, 125],
      ['Vanish Oxi Action Stain Remover', 'Vanish', '400 ml', 198, 230],
      ['Odonil Bathroom Air Freshener Mix', 'Odonil', '4 x 50 g', 165, 195],
      ['Harpic Flushmatic In-Cistern Block', 'Harpic', '2 x 50 g', 145, 170],
      ['3M Steel Scrubber Heavy Duty', 'Scotch-Brite', '2 pcs', 48, 60],
      ['Hit Anti-Roach Gel & Spray Combo', 'Godrej Hit', '400 ml', 210, 245]
    ]
  },
  {
    slug: 'cold-drinks-juices',
    img: '/category-images/cold-drinks-juices.webp',
    items: [
      ['Coca-Cola Original Taste Bottle', 'Coca-Cola', '750 ml', 40, 45],
      ['Thums Up Strong Cola Bottle', 'Thums Up', '1.25 L', 68, 75],
      ['Sprite Lemon-Lime Refreshing Drink', 'Sprite', '750 ml', 40, 45],
      ['Pepsi Cola Party Bottle', 'Pepsi', '2.25 L', 95, 105],
      ['Maaza Mango Fruit Drink', 'Maaza', '1.2 L', 72, 80],
      ['Frooti Mango Drink Tetra Pack', 'Frooti', '1 L', 68, 75],
      ['Real Activ 100% Mixed Fruit Juice', 'Real', '1 L', 128, 145],
      ['Real Guava Nectar Juice', 'Real', '1 L', 115, 130],
      ['Tropicana 100% Orange Juice', 'Tropicana', '1 L', 135, 150],
      ['Paper Boat Aamras Mango Drink', 'Paper Boat', '250 ml', 30, 35],
      ['Paper Boat Jaljeera Spiced Cooler', 'Paper Boat', '250 ml', 25, 30],
      ['Red Bull Energy Drink Can', 'Red Bull', '250 ml', 120, 125],
      ['Sting Energy Berry Blast', 'Sting', '250 ml', 20, 20],
      ['Gatorade Blue Bolt Sports Drink', 'Gatorade', '500 ml', 50, 55],
      ['Bisleri Mineral Water Bottle', 'Bisleri', '1 L', 20, 20],
      ['Kinley Club Soda Sparkle', 'Kinley', '750 ml', 20, 22],
      ['Schweppes Tonic Water Can', 'Schweppes', '300 ml', 60, 65],
      ['Schweppes Ginger Ale Can', 'Schweppes', '300 ml', 60, 65],
      ['Rooh Afza Refreshing Sharbat', 'Hamdard', '750 ml', 165, 180],
      ['Mapro Kokum Sharbat Concentrate', 'Mapro', '750 ml', 185, 210],
      ['Limca Lime \'N\' Lemoni Bottle', 'Limca', '750 ml', 40, 45],
      ['Fanta Orange Fizzy Drink', 'Fanta', '750 ml', 40, 45],
      ['Minute Maid Pulpy Orange', 'Minute Maid', '400 ml', 35, 40],
      ['B Natural Pomegranate Juice', 'B Natural', '1 L', 120, 135],
      ['Appy Fizz Sparkling Apple Drink', 'Appy Fizz', '600 ml', 38, 42]
    ]
  },
  {
    slug: 'home-office',
    img: '/category-images/home-office.webp',
    items: [
      ['Classmate Long Notebook Single Line', 'Classmate', '172 pages (Pack of 6)', 270, 310],
      ['Classmate Spiral A4 Register', 'Classmate', '300 pages', 145, 170],
      ['JK Copier A4 Printing Paper Ream', 'JK Paper', '500 sheets (75 GSM)', 295, 340],
      ['Reynolds Trimax Gel Pen Blue', 'Reynolds', 'Pack of 3', 135, 150],
      ['Cello Butterflow Ball Pen Jar', 'Cello', '10 pcs', 95, 110],
      ['Faber-Castell Highlighters Set', 'Faber-Castell', '4 colours', 98, 120],
      ['Apsara Platinum Extra Dark Pencils', 'Apsara', '10 pcs', 55, 65],
      ['Duracell Ultra Alkaline AA Batteries', 'Duracell', 'Pack of 4', 165, 190],
      ['Duracell Ultra Alkaline AAA Batteries', 'Duracell', 'Pack of 4', 165, 190],
      ['Eveready Red AA Batteries', 'Eveready', 'Pack of 10', 145, 175],
      ['Philips 9W LED Cool Daylight Bulb', 'Philips', 'Pack of 2', 175, 220],
      ['Syska 12W LED Bulb B22', 'Syska', '1 pc', 115, 145],
      ['GM 4-Socket Extension Spike Guard', 'GM Modular', '2m Cord', 395, 490],
      ['Godrej Aer Pocket Bathroom Fragrance', 'Godrej Aer', 'Pack of 3', 165, 195],
      ['Godrej Aer Spray Room Freshener', 'Godrej Aer', '220 ml', 148, 175],
      ['Mangaldeep Puja Agarbatti Pack', 'Mangaldeep', '100 sticks', 55, 65],
      ['Cycle Pure Three-in-One Incense', 'Cycle Pure', '105 sticks', 65, 75],
      ['Scotch Transparent Cellotape Roll', '3M', '24mm x 40m', 48, 60],
      ['Fevicol MR White Craft Adhesive', 'Pidilite', '200 g', 78, 90],
      ['Post-it Sticky Notes Yellow Pad', '3M', '3x3 in (100 sheets)', 65, 80],
      ['Milton Multipurpose Storage Basket', 'Milton', 'Large', 195, 240],
      ['Cello Airtight Kitchen Containers Set', 'Cello', '3 x 1000 ml', 345, 420],
      ['Kangaro No.10 Stapler with Pins', 'Kangaro', '1 set', 85, 105],
      ['Camlin Whiteboard Marker Set', 'Camlin', '4 pcs', 95, 115],
      ['Scotch-Brite Lint Roller', '3M', '1 pc', 185, 225]
    ]
  },
  {
    slug: 'masala-oil-more',
    img: '/product-images/groceries/fortune-sunflower-oil.webp',
    altImg: '/product-images/groceries/turmeric-powder.webp',
    items: [
      ['Fortune Sunlite Refined Sunflower Oil', 'Fortune', '1 L', 145, 165],
      ['Fortune Kachi Ghani Mustard Oil', 'Fortune', '1 L', 155, 180],
      ['Saffola Gold Blended Cooking Oil', 'Saffola', '1 L', 178, 205],
      ['Dhara Filtered Groundnut Oil', 'Dhara', '1 L', 188, 215],
      ['Amul Pure Cow Desi Ghee', 'Amul', '1 L', 610, 660],
      ['Patanjali Pure Cow Ghee Jar', 'Patanjali', '500 ml', 325, 355],
      ['Gowardhan Pure Cow Ghee', 'Gowardhan', '1 L', 635, 690],
      ['Tata Salt Vacuum Evaporated Iodized', 'Tata Salt', '1 kg', 28, 30],
      ['Tata Salt Lite Low Sodium', 'Tata Salt', '1 kg', 42, 46],
      ['Madhur Pure & Hygienic Sugar', 'Madhur', '1 kg', 54, 60],
      ['Organic Brown Jaggery (Desi Gud)', '24 Mantra', '500 g', 68, 80],
      ['Everest Haldi (Turmeric) Powder', 'Everest', '200 g', 68, 78],
      ['Everest Tikhalal Red Chilli Powder', 'Everest', '200 g', 96, 112],
      ['MDH Deggi Mirch Powder', 'MDH', '100 g', 88, 98],
      ['Everest Garam Masala Blend', 'Everest', '100 g', 86, 95],
      ['MDH Chana Masala', 'MDH', '100 g', 78, 88],
      ['Everest Pav Bhaji Masala', 'Everest', '100 g', 82, 92],
      ['Catch Dhaniya (Coriander) Powder', 'Catch', '200 g', 64, 76],
      ['Whole Cumin Seeds (Jeera)', 'Tata Sampann', '100 g', 74, 90],
      ['Whole Black Pepper (Kali Mirch)', 'Tata Sampann', '100 g', 115, 135],
      ['Green Cardamom (Elaichi) Pods', 'Catch', '50 g', 165, 195],
      ['Cinnamon Sticks & Cloves Combo', 'Malwa Spice', '100 g', 110, 135],
      ['Mustard Seeds (Rai / Sarson)', 'Tata Sampann', '200 g', 42, 52],
      ['Kasuri Methi Dried Leaves', 'MDH', '50 g', 48, 56],
      ['Hing (Asafoetida) Compounded', 'LG Hing', '50 g', 98, 115]
    ]
  },
  {
    slug: 'organic-healthy-living',
    img: '/category-images/organic-healthy-living.webp',
    items: [
      ['Organic Tattva Toor Dal Unpolished', 'Organic Tattva', '1 kg', 215, 245],
      ['24 Mantra Organic Brown Basmati Rice', '24 Mantra', '1 kg', 165, 195],
      ['Organic India Wild Forest Honey', 'Organic India', '500 g', 345, 395],
      ['Dabur 100% Pure Honey Squeeze', 'Dabur', '400 g', 195, 225],
      ['True Elements Roasted Chia Seeds', 'True Elements', '250 g', 195, 235],
      ['True Elements Raw Pumpkin Seeds', 'True Elements', '250 g', 225, 265],
      ['Neuherbs Roasted Flax Seeds (Alsi)', 'Neuherbs', '250 g', 135, 165],
      ['Quinoa White Organic Supergrain', 'True Elements', '500 g', 235, 280],
      ['24 Mantra Organic Jaggery Powder', '24 Mantra', '500 g', 78, 92],
      ['Sugar Free Gold Low Calorie Sweetener', 'Sugar Free', '500 pellets', 285, 315],
      ['Stevia Natural Zero-Calorie Drops', 'Zindagi', '30 ml', 195, 240],
      ['Borges Extra Virgin Olive Oil', 'Borges', '500 ml', 685, 795],
      ['Maxcare Cold-Pressed Virgin Coconut Oil', 'Maxcare', '500 ml', 345, 399],
      ['Wood-Pressed Cold Mustard Oil', 'Anveshan', '1 L', 295, 345],
      ['Saffola FITTIFY Quinoa Masala', 'Saffola', '350 g', 195, 230],
      ['Dr. Schar Gluten-Free Multi Flour', 'Dr. Schar', '1 kg', 460, 520],
      ['Organic Ragi (Finger Millet) Flour', '24 Mantra', '500 g', 68, 80],
      ['RiteBite Max Protein Choco Bar', 'RiteBite', '50 g', 65, 75],
      ['Kapiva Wild Amla Juice Organic', 'Kapiva', '1 L', 275, 325],
      ['Organic India Tulsi Green Tea', 'Organic India', '25 bags', 185, 210],
      ['Yoga Bar 100% Unsweetened Peanut Butter', 'Yoga Bar', '400 g', 195, 235],
      ['Pintola High Protein Almond Butter', 'Pintola', '350 g', 495, 575],
      ['24 Mantra Organic Moong Dal', '24 Mantra', '1 kg', 185, 215],
      ['Organic Foxtail Millet (Kangni)', '24 Mantra', '500 g', 95, 115],
      ['Raw Apple Cider Vinegar with Mother', 'Wow Life', '500 ml', 295, 349]
    ]
  },
  {
    slug: 'paan-corner',
    img: '/category-images/paan-corner.webp',
    items: [
      ['Banarasi Meetha Paan (Ready Pack)', 'Indore Paan', '2 pcs', 65, 80],
      ['Calcutta Sada Paan Fresh Leaf', 'Indore Paan', '2 pcs', 55, 70],
      ['Chocolate Coated Sweet Paan', 'Indore Paan', '2 pcs', 85, 105],
      ['Dry Fruit Kesar Meetha Paan', 'Indore Paan', '2 pcs', 95, 120],
      ['Magai Paan Fresh Betel Leaves', 'Indore Paan', '5 leaves', 45, 60],
      ['Rajnigandha Silver Pearls Elaichi', 'DS Group', '5.5 g', 20, 20],
      ['Pass Pass Pulse Mouth Freshener', 'DS Group', '200 g', 95, 110],
      ['Pass Pass Minty Saunf Jar', 'DS Group', '180 g', 85, 99],
      ['Chingles Mini Mint Gums', 'DS Group', '50 g', 45, 50],
      ['Orbit Sugarfree Spearmint Gum', 'Orbit', '22 g', 45, 50],
      ['Center Fresh Mint Chewing Gum', 'Perfetti', '35 g', 50, 55],
      ['Happydent White Xylitol Peppermint', 'Perfetti', '27 g', 48, 55],
      ['Polo Classic Mint Ring Pack', 'Nestle', '3 x 15 g', 30, 30],
      ['Tic Tac Mint & Orange Combo', 'Ferrero', '2 x 15 g', 40, 40],
      ['Baba Sweet Supari Roasted', 'Baba', '100 g', 75, 90],
      ['Aamchur & Anardana Mukhwas', 'Indore Classic', '150 g', 85, 105],
      ['Roasted Saunf (Fennel) Sugar Coated', 'Indore Classic', '200 g', 78, 95],
      ['Kashmiri Rose Petal Gulkand Jar', 'Patanjali', '400 g', 145, 175],
      ['Organic Damask Rose Gulkand', 'Malwa Fresh', '300 g', 165, 195],
      ['Kesar Elaichi Paan Chutney', 'Indore Paan', '150 g', 120, 145],
      ['Herbal Tobacco-Free Mint Shisha', 'Soex', '50 g', 135, 160],
      ['Herbal Double Apple Hookah Flavour', 'Soex', '50 g', 135, 160],
      ['Natural Coconut Charcoal Cubes', 'CocoFlame', '250 g', 140, 175],
      ['Silver Coated Cardamom Seeds (Kesar)', 'Indore Classic', '50 g', 115, 140],
      ['Hajmola Regular Digestive Tablets', 'Dabur', '120 tablets', 55, 65]
    ]
  },
  {
    slug: 'personal-care',
    img: '/category-images/personal-care.webp',
    items: [
      ['Dove Cream Beauty Bathing Bar (Pack of 4)', 'Dove', '4 x 100 g', 235, 268],
      ['Dettol Original Germ Protection Soap', 'Dettol', '4 x 125 g', 198, 224],
      ['Lux Velvet Touch Jasmine & Almond', 'Lux', '4 x 100 g', 145, 165],
      ['Pears Pure & Gentle Glycerine Bar', 'Pears', '3 x 125 g', 195, 225],
      ['Fiama Gel Bar Celebration Pack', 'Fiama', '5 x 125 g', 285, 340],
      ['Nivea Fresh Active Shower Gel', 'Nivea', '250 ml', 185, 225],
      ['Head & Shoulders Cool Menthol Shampoo', 'Head & Shoulders', '340 ml', 295, 355],
      ['Dove Intense Repair Shampoo', 'Dove', '340 ml', 285, 345],
      ['Clinic Plus Strong & Long Shampoo', 'Clinic Plus', '340 ml', 185, 220],
      ['L\'Oreal Paris Total Repair 5 Conditioner', 'L\'Oreal', '180 ml', 195, 229],
      ['Parachute 100% Pure Coconut Hair Oil', 'Parachute', '300 ml', 138, 155],
      ['Colgate Strong Teeth Toothpaste', 'Colgate', '200 g', 112, 128],
      ['Pepsodent Germicheck Value Pack', 'Pepsodent', '2 x 150 g', 165, 195],
      ['Sensodyne Rapid Relief Toothpaste', 'Sensodyne', '80 g', 185, 210],
      ['Oral-B Pro-Health Soft Toothbrush', 'Oral-B', 'Pack of 3', 135, 165],
      ['Listerine Cool Mint Mouthwash', 'Listerine', '250 ml', 155, 180],
      ['Nivea Soft Light Moisturising Cream', 'Nivea', '200 ml', 265, 315],
      ['Vaseline Intensive Care Deep Moisture', 'Vaseline', '400 ml', 295, 365],
      ['Himalaya Purifying Neem Face Wash', 'Himalaya', '150 ml', 165, 199],
      ['Garnier Men Oil Clear Face Wash', 'Garnier', '100 g', 175, 205],
      ['Gillette Mach3 Manual Razor', 'Gillette', '1 pc', 245, 275],
      ['Gillette Classic Sensitive Shaving Foam', 'Gillette', '196 g', 215, 245],
      ['Nivea Men Fresh Active Deodorant', 'Nivea', '150 ml', 185, 235],
      ['Whisper Ultra Clean XL+ Sanitary Pads', 'Whisper', '30 pads', 310, 355],
      ['BoroPlus Antiseptic Cream Tube', 'BoroPlus', '80 ml', 115, 130]
    ]
  },
  {
    slug: 'pet-care',
    img: '/category-images/pet-care.webp',
    items: [
      ['Pedigree Adult Chicken & Veg Dog Food', 'Pedigree', '3 kg', 675, 750],
      ['Pedigree Puppy Milk & Chicken', 'Pedigree', '1.2 kg', 310, 350],
      ['Pedigree Gravy Chicken Chunks Pouch', 'Pedigree', '70 g (Pack of 5)', 215, 250],
      ['Drools Focus Adult Super Premium', 'Drools', '1.2 kg', 395, 460],
      ['Royal Canin Maxi Adult Dog Food', 'Royal Canin', '1 kg', 745, 820],
      ['Whiskas Adult Ocean Fish Cat Food', 'Whiskas', '1.2 kg', 415, 465],
      ['Whiskas Kitten Mackerel Dry Food', 'Whiskas', '1.1 kg', 395, 445],
      ['Whiskas Tuna in Jelly Wet Pouch', 'Whiskas', '85 g (Pack of 6)', 270, 300],
      ['Me-O Adult Seafood Cat Food', 'Me-O', '1.2 kg', 365, 420],
      ['Purepet Ocean Fish Adult Cat Food', 'Purepet', '1.2 kg', 235, 275],
      ['Pedigree Dentastix Medium Dog Chews', 'Pedigree', '180 g (7 sticks)', 185, 210],
      ['Chip Chops Diced Chicken Dog Treats', 'Chip Chops', '70 g', 175, 199],
      ['Gnawlers Calcium Milk Bone Chews', 'Gnawlers', '120 g', 145, 175],
      ['Choostix Pressed Rawhide Bones', 'Choostix', '450 g', 195, 235],
      ['JerHigh Chicken & Liver Stick Treats', 'JerHigh', '70 g', 165, 190],
      ['Himalaya Erina-EP Anti-Tick Dog Shampoo', 'Himalaya', '200 ml', 235, 275],
      ['Captain Zack Scent-sational Dog Shampoo', 'Captain Zack', '200 ml', 295, 349],
      ['Petsworld Lavender Clumping Cat Litter', 'Petsworld', '5 kg', 395, 475],
      ['PetVogue Stainless Steel Anti-Skid Bowl', 'PetVogue', '700 ml', 185, 240],
      ['Trixie Nylon Dog Collar & Leash Set', 'Trixie', 'Medium', 345, 420],
      ['Furminator Gentle Pet Deshedding Brush', 'PetCare', '1 pc', 265, 325],
      ['Drools Absolute Calcium Bone Jar', 'Drools', '20 pcs', 245, 295],
      ['Himalaya Digyton Digestive Drops', 'Himalaya', '30 ml', 135, 155],
      ['Boltz Pet Ear & Eye Cleansing Wipes', 'Boltz', '50 wipes', 195, 245],
      ['Rubber Squeaky Bone Dog Toy', 'PetPlay', '1 pc', 145, 185]
    ]
  },
  {
    slug: 'pharma-wellness',
    img: '/product-images/pharmacy/dolo-650.webp',
    altImg: '/product-images/pharmacy/dettol-antiseptic.webp',
    items: [
      ['Dolo 650mg Fever & Pain Relief Strip', 'Micro Labs', '15 tablets', 32, 35],
      ['Digene Antacid Gel Mint Flavour', 'Abbott', '200 ml', 145, 165],
      ['ENO Fruit Salt Lemon Sachets', 'GSK', '6 x 5 g', 54, 60],
      ['Pudin Hara Pearls Digestive Relief', 'Dabur', '10 capsules', 28, 32],
      ['Gelusil MPS Chewable Antacid Tablets', 'Pfizer', '15 tablets', 26, 30],
      ['Dettol Antiseptic Liquid First Aid', 'Dettol', '250 ml', 138, 152],
      ['Savlon Antiseptic Disinfectant Liquid', 'Savlon', '200 ml', 98, 112],
      ['Hansaplast Washproof Bandage Strips', 'Hansaplast', '20 strips', 45, 50],
      ['Betadine 10% Povidone-Iodine Ointment', 'Win-Medicare', '20 g', 118, 132],
      ['Cipla OmniGel Pain Relief Gel', 'Cipla', '30 g', 112, 128],
      ['Volini Pain Relief Spray', 'Sun Pharma', '60 g', 195, 220],
      ['Moov Strong Pain Relief Cream', 'Moov', '50 g', 165, 185],
      ['Zandu Balm Ultra Power', 'Zandu', '25 ml', 92, 105],
      ['Vicks VapoRub Cold & Cough Relief', 'Vicks', '50 ml', 155, 175],
      ['Amrutanjan Roll-On Headache Relief', 'Amrutanjan', '5 ml', 45, 50],
      ['Limcee Vitamin C Chewable 500mg', 'Abbott', '15 tablets', 24, 28],
      ['Revital H Daily Multivitamin', 'Sun Pharma', '10 capsules', 105, 115],
      ['Supradyn Daily Multivitamin Strip', 'Bayer', '15 tablets', 55, 62],
      ['Becosules Z Vitamin B-Complex', 'Pfizer', '20 capsules', 52, 58],
      ['Dabur Chyawanprash Awaleha', 'Dabur', '500 g', 215, 245],
      ['Accu-Chek Active Blood Glucose Monitor', 'Roche', '1 Kit', 990, 1199],
      ['Omron HEM-7120 Automatic BP Monitor', 'Omron', '1 Unit', 2150, 2490],
      ['Dr. Trust Digital Thermometer', 'Dr. Trust', '1 Unit', 225, 299],
      ['Electral ORS Rehydration Powder', 'FDC', '21.8 g', 22, 24],
      ['Dr. Morepen Pulse Oximeter', 'Dr. Morepen', '1 Unit', 899, 1299]
    ]
  },
  {
    slug: 'sauces-spreads',
    img: '/category-images/sauces-spreads.webp',
    items: [
      ['Kissan Fresh Tomato Ketchup Bottle', 'Kissan', '950 g', 128, 150],
      ['Heinz Tomato Ketchup Classic', 'Heinz', '450 g', 125, 145],
      ['Maggi Rich Tomato Ketchup', 'Maggi', '500 g', 95, 110],
      ['Ching\'s Dark Soy Sauce', 'Ching\'s', '200 g', 55, 65],
      ['Ching\'s Green Chilli Sauce', 'Ching\'s', '190 g', 55, 65],
      ['Ching\'s Schezwan Chutney Jar', 'Ching\'s', '250 g', 85, 99],
      ['FunFoods Veg Classic Mayonnaise', 'Dr. Oetker', '250 g', 88, 99],
      ['Veeba Burger Mayonnaise Squeeze', 'Veeba', '250 g', 92, 105],
      ['Veeba Mint Mayonnaise', 'Veeba', '250 g', 95, 110],
      ['FunFoods Thousand Island Dressing', 'Dr. Oetker', '250 g', 105, 120],
      ['Veeba Sweet Onion Sandwich Spread', 'Veeba', '250 g', 98, 115],
      ['Pintola All Natural Peanut Butter Creamy', 'Pintola', '350 g', 165, 195],
      ['Sundrop Peanut Butter Crunchy', 'Sundrop', '462 g', 175, 210],
      ['MyFitness Chocolate Peanut Butter', 'MyFitness', '510 g', 245, 299],
      ['Nutella Hazelnut Cocoa Spread', 'Ferrero', '350 g', 345, 399],
      ['Kissan Mixed Fruit Jam Jar', 'Kissan', '500 g', 155, 180],
      ['Kissan Pineapple Jam', 'Kissan', '500 g', 165, 190],
      ['Bhuira Homemade Strawberry Preserve', 'Bhuira', '280 g', 245, 285],
      ['Saffola Pure Forest Honey', 'Saffola', '500 g', 195, 249],
      ['Mother\'s Recipe Mango Pickle', 'Mother\'s Recipe', '400 g', 125, 145],
      ['Mother\'s Recipe Mixed Pickle', 'Mother\'s Recipe', '400 g', 120, 140],
      ['Pachranga Stuffed Red Chilli Pickle', 'Pachranga', '400 g', 145, 170],
      ['Nilons Lime Pickle Tangy', 'Nilons', '400 g', 110, 130],
      ['Veeba Pizza Pasta Sauce', 'Veeba', '250 g', 95, 110],
      ['Wingreens Farms Garlic Dip', 'Wingreens', '150 g', 95, 115]
    ]
  },
  {
    slug: 'snacks-munchies',
    img: '/product-images/snacks-beverages/indori-sev.webp',
    altImg: '/category-images/snacks-munchies.webp',
    items: [
      ['Indori Ratlami Sev Spicy Namkeen', 'Indore Classic', '400 g', 115, 135],
      ['Ujjaini Sev Crispy Besan Namkeen', 'Indore Classic', '400 g', 110, 130],
      ['Indori Khatta Meetha Mixture', 'Haldiram\'s', '400 g', 98, 115],
      ['Haldiram\'s Aloo Bhujia Family Pack', 'Haldiram\'s', '400 g', 95, 110],
      ['Bikaji Bikaneri Bhujia', 'Bikaji', '400 g', 102, 120],
      ['Lay\'s India\'s Magic Masala Chips', 'Lay\'s', '90 g', 48, 50],
      ['Lay\'s Classic Salted Potato Chips', 'Lay\'s', '90 g', 48, 50],
      ['Lay\'s American Style Cream & Onion', 'Lay\'s', '90 g', 48, 50],
      ['Bingo! Mad Angles Achaari Masti', 'Bingo!', '130 g', 45, 50],
      ['Uncle Chipps Spicy Treat', 'Uncle Chipps', '90 g', 48, 50],
      ['Pringles Original Potato Crisps', 'Pringles', '107 g', 105, 120],
      ['Doritos Nacho Cheese Tortilla Chips', 'Doritos', '153 g', 85, 95],
      ['Cornitos Jalapeno Nacho Crisps', 'Cornitos', '150 g', 88, 99],
      ['Cornitos Sizzlin Jalapeno Combo', 'Cornitos', '150 g', 88, 99],
      ['Makino Cheese Nachos', 'Makino', '150 g', 82, 95],
      ['Act II Classic Salted Instant Popcorn', 'Act II', '3 x 90 g', 95, 105],
      ['Act II Golden Sizzle Butter Popcorn', 'Act II', '90 g', 35, 40],
      ['Kurkure Masala Munch Mega Pack', 'Kurkure', '165 g', 48, 50],
      ['Peppy Cheese Balls Party Pack', 'Peppy', '65 g', 35, 40],
      ['Too Yumm! Multigrain Chips', 'Too Yumm!', '70 g', 38, 45],
      ['Farmley Peri Peri Roasted Makhana', 'Farmley', '70 g', 115, 145],
      ['Happilo Premium California Almonds', 'Happilo', '200 g', 235, 285],
      ['Happilo Roasted & Salted Cashews', 'Happilo', '200 g', 275, 330],
      ['Haldiram\'s Moong Dal Salted', 'Haldiram\'s', '400 g', 105, 120],
      ['Indori Jeeravan Masala Roasted Peanuts', 'Indore Classic', '250 g', 78, 95]
    ]
  },
  {
    slug: 'sweet-tooth',
    img: '/category-images/sweet-tooth.webp',
    items: [
      ['Cadbury Dairy Milk Silk Chocolate', 'Cadbury', '150 g', 175, 195],
      ['Cadbury Dairy Milk Fruit & Nut', 'Cadbury', '129 g', 165, 185],
      ['Cadbury Celebrations Assorted Gift Box', 'Cadbury', '130 g', 145, 165],
      ['Nestle KitKat 4 Finger Wafer Bar', 'KitKat', '4 x 38.5 g', 115, 125],
      ['Ferrero Rocher Hazelnut Chocolates', 'Ferrero', '16 pcs (200 g)', 545, 599],
      ['Amul Dark Chocolate 55% Rich Cocoa', 'Amul', '150 g', 115, 125],
      ['Snickers Peanut Caramel Bar Pack', 'Snickers', '4 x 45 g', 175, 200],
      ['5 Star Oreo Chocolate Bar', 'Cadbury', '3 x 43 g', 85, 95],
      ['Kwality Wall\'s Magnum Truffle Ice Cream', 'Kwality Wall\'s', '90 ml', 95, 100],
      ['Kwality Wall\'s Cornetto Double Chocolate', 'Kwality Wall\'s', '105 ml', 45, 50],
      ['Amul Vanilla Magic Ice Cream Tub', 'Amul', '1 L', 195, 215],
      ['Amul Gold Choco Chips Tub', 'Amul', '750 ml', 210, 230],
      ['Baskin Robbins Belgian Bliss Tub', 'Baskin Robbins', '450 ml', 345, 385],
      ['Haldiram\'s Soan Papdi Cardamom', 'Haldiram\'s', '500 g', 135, 155],
      ['Haldiram\'s Kaju Katli Festive Box', 'Haldiram\'s', '400 g', 425, 475],
      ['Haldiram\'s Rasgulla Tin Pack', 'Haldiram\'s', '1 kg', 235, 265],
      ['Haldiram\'s Gulab Jamun Tin', 'Haldiram\'s', '1 kg', 245, 275],
      ['Indori Kesar Malai Peda', 'Indore Mithai', '250 g', 175, 205],
      ['Alpenliebe Juzt Jelly Strawberry', 'Alpenliebe', '148 g', 55, 65],
      ['Mentos Fruit Flavoured Rolls', 'Mentos', '4 rolls', 40, 40],
      ['Pulse Kachcha Aam Tangy Candy Jar', 'Pulse', '190 g', 95, 110],
      ['Kopiko Cappuccino Coffee Candy', 'Kopiko', '175 g', 75, 85],
      ['Hershey\'s Chocolate Syrup Bottle', 'Hershey\'s', '623 g', 235, 275],
      ['MTR Badam Drink Mix Jar', 'MTR', '200 g', 125, 145],
      ['Bikano Besan Laddoo Pure Ghee', 'Bikano', '400 g', 195, 225]
    ]
  },
  {
    slug: 'tea-coffee-milk-drinks',
    img: '/product-images/groceries/tata-tea.webp',
    altImg: '/category-images/tea-coffee-milk-drinks.webp',
    items: [
      ['Tata Tea Gold Rich & Aromatic', 'Tata Tea', '500 g', 275, 315],
      ['Tata Tea Premium Desh Ki Chai', 'Tata Tea', '1 kg', 485, 550],
      ['Brooke Bond Red Label Tea', 'Red Label', '500 g', 265, 295],
      ['Brooke Bond Taj Mahal Tea', 'Taj Mahal', '500 g', 345, 390],
      ['Wagh Bakri Premium Leaf Tea', 'Wagh Bakri', '500 g', 285, 320],
      ['Society Masala Tea Jar', 'Society', '250 g', 175, 199],
      ['Lipton Pure & Light Green Tea', 'Lipton', '25 bags', 155, 175],
      ['Lipton Honey Lemon Green Tea', 'Lipton', '25 bags', 165, 185],
      ['Tetley Ginger Mint & Lemon Green Tea', 'Tetley', '25 bags', 155, 175],
      ['Girnar Detox Kahwa Green Tea', 'Girnar', '36 bags', 295, 340],
      ['Nescafe Classic Instant Coffee Jar', 'Nescafe', '90 g', 335, 375],
      ['Nescafe Gold Blend Rich Coffee', 'Nescafe', '95 g', 545, 610],
      ['Bru Instant Coffee & Chicory Blend', 'Bru', '200 g', 365, 420],
      ['Bru Gold 100% Pure Freeze Dried', 'Bru', '100 g', 385, 440],
      ['Sleepy Owl Cold Brew Coffee Packs', 'Sleepy Owl', '5 bags', 245, 295],
      ['Continental Xtra Instant Coffee', 'Continental', '200 g', 295, 345],
      ['Bournvita Chocolate Health Drink', 'Cadbury', '500 g', 235, 265],
      ['Horlicks Classic Malt Nutrition Jar', 'Horlicks', '500 g', 265, 295],
      ['Boost Energy & Stamina Drink', 'Boost', '500 g', 255, 285],
      ['Protinex Original High Protein', 'Protinex', '400 g', 575, 625],
      ['Complan Royale Chocolate', 'Complan', '500 g', 295, 330],
      ['Amul Kool Kesar Flavoured Milk', 'Amul', '180 ml', 25, 25],
      ['Amul Kool Cafe Cold Coffee', 'Amul', '200 ml', 35, 35],
      ['Hershey\'s Cookies \'n\' Creme Shake', 'Hershey\'s', '180 ml', 38, 40],
      ['Nescafe Chilled Latte Can', 'Nescafe', '180 ml', 45, 50]
    ]
  }
];

function escapeSql(val: string | null | undefined): string {
  if (val === null || val === undefined) return 'NULL';
  return "'" + String(val).replace(/'/g, "''") + "'";
}

function generateSqlFile() {
  const dumpPath = 'C:/Users/Ayush/.gemini/antigravity/brain/16181c86-8929-4042-9db6-72d5e4908b5b/scratch/categories_dump.json';
  const raw = fs.readFileSync(dumpPath, 'utf16le').replace(/^\uFEFF/, '');
  const d = JSON.parse(raw);
  const rows: Array<{ id: string; name: string; slug: string; parentId: string | null }> = d[0].results;
  const parents = rows.filter((r) => !r.parentId);

  const sqlLines: string[] = [
    '-- Auto-generated safe idempotent demo catalogue seed (25 unique products per category)',
    '-- Uses INSERT OR IGNORE so existing live/merchant records are never modified.'
  ];

  let totalCreated = 0;
  const summary: Record<string, number> = {};

  for (let cIdx = 0; cIdx < parents.length; cIdx++) {
    const parent = parents[cIdx];
    const subs = rows.filter((r) => r.parentId === parent.id);

    let items: SeedItem[] = CATEGORY_PRODUCTS[parent.slug] || [];
    if (items.length === 0) {
      const spec = OTHER_CATEGORIES_SPEC.find((s) => s.slug === parent.slug);
      if (spec) {
        items = spec.items.map(([name, brand, pack, priceRs, mrpRs]) => {
          const prodSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
          return {
            name,
            brand,
            pack,
            priceRs,
            mrpRs,
            img: `/products/${parent.slug}/${prodSlug}.webp`,
            desc: `${name} (${pack}) by ${brand} — authentic everyday retail essential from verified Indore stores.`
          };
        });
      }
    }

    if (items.length < 25) {
      throw new Error(`Category ${parent.slug} only has ${items.length} items; expected >= 25!`);
    }

    summary[parent.name] = items.length;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const sub = subs.length > 0 ? subs[i % subs.length] : null;
      const storeId = STORES[(cIdx + i) % STORES.length];
      const prodId = `demo-cat-${parent.slug}-${String(i + 1).padStart(2, '0')}`;
      const sku = `EB-${parent.slug.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)}-${String(i + 1).padStart(3, '0')}`;
      const pricePaise = Math.round(item.priceRs * 100);
      const mrpPaise = Math.round(Math.max(item.mrpRs, item.priceRs) * 100);
      const stock = 35 + ((i * 7 + cIdx * 3) % 90);

      sqlLines.push(
        `INSERT OR IGNORE INTO "Product" (` +
          `"id","storeId","name","description","category","categoryId","subcategoryId","mrpPaise","pricePaise","stock","isAvailable","minOrderQty","imageUrl","sku","brand","packageSize","environment","createdAt","updatedAt"` +
          `) VALUES (` +
          `${escapeSql(prodId)},${escapeSql(storeId)},${escapeSql(item.name)},${escapeSql(item.desc)},${escapeSql(parent.name)},${escapeSql(parent.id)},${escapeSql(sub?.id || null)},${mrpPaise},${pricePaise},${stock},1,1,${escapeSql(item.img)},${escapeSql(sku)},${escapeSql(item.brand)},${escapeSql(item.pack)},'DEMO',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);`
      );
      totalCreated++;
    }
  }

  const outPath = path.resolve('d1-migrations/seed_demo_500_products.sql');
  fs.writeFileSync(outPath, sqlLines.join('\n'), 'utf8');
  console.log(`Generated ${outPath} with ${totalCreated} unique demo products across ${parents.length} categories:`);
  console.log(summary);
  return outPath;
}

const sqlFile = generateSqlFile();
if (process.argv.includes('--remote')) {
  console.log('Executing safe idempotent demo seed on remote Cloudflare D1...');
  execSync(`npx wrangler d1 execute everything-local-db --remote --file="${sqlFile}" --yes`, { stdio: 'inherit' });
  console.log('✅ Remote D1 demo catalogue seeding completed!');
}
