-- Phase: EveryBazaar 48 Food Categories & Dish Associations

CREATE TABLE IF NOT EXISTS FoodCategory (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  imageUrl TEXT NOT NULL,
  keywords TEXT NOT NULL DEFAULT '',
  isVeg INTEGER NOT NULL DEFAULT 1,
  displayOrder INTEGER NOT NULL DEFAULT 0,
  isActive INTEGER NOT NULL DEFAULT 1,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_food_category_active_order ON FoodCategory(isActive, displayOrder);

CREATE TABLE IF NOT EXISTS FoodCategoryDish (
  id TEXT PRIMARY KEY,
  categoryId TEXT NOT NULL,
  menuItemId TEXT NOT NULL,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(categoryId, menuItemId)
);

CREATE INDEX IF NOT EXISTS idx_food_cat_dish_cat ON FoodCategoryDish(categoryId);

INSERT OR IGNORE INTO FoodCategory (id, name, slug, imageUrl, keywords, isVeg, displayOrder, isActive) VALUES
  ('fc-paneer', 'Paneer', 'paneer', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/paneer.png', 'paneer,kadai,shahi,curry,veg', 1, 1, 1),
  ('fc-thali', 'Thali', 'thali', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/thali.png', 'thali,meal,roti,dal,sabzi', 1, 2, 1),
  ('fc-pizza', 'Pizza', 'pizza', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/pizza.png', 'pizza,cheese,margherita,italian,crust', 0, 3, 1),
  ('fc-sandwich', 'Sandwich', 'sandwich', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/sandwich.png', 'sandwich,grilled,club,toast', 0, 4, 1),
  ('fc-rolls', 'Rolls', 'rolls', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/rolls.png', 'rolls,kathi,wrap,frankie', 0, 5, 1),
  ('fc-north-indian', 'North Indian', 'north-indian', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/north-indian.png', 'north indian,naan,curry,gravy', 0, 6, 1),
  ('fc-biryani', 'Biryani', 'biryani', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/biryani.png', 'biryani,dum,rice,hyderabadi', 0, 7, 1),
  ('fc-chaap', 'Chaap', 'chaap', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/chaap.png', 'chaap,soya,malai,tandoori', 1, 8, 1),
  ('fc-desserts', 'Desserts', 'desserts', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/desserts.png', 'desserts,sweet,tiramisu,pudding', 1, 9, 1),
  ('fc-veg-meal', 'Veg Meal', 'veg-meal', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/veg-meal.png', 'veg meal,combo,lunch,dinner', 1, 10, 1),
  ('fc-dosa', 'Dosa', 'dosa', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/dosa.png', 'dosa,masala,south indian,sambar', 1, 11, 1),
  ('fc-burger', 'Burger', 'burger', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/burger.png', 'burger,patty,cheese,fast food', 0, 12, 1),
  ('fc-chinese', 'Chinese', 'chinese', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/chinese.png', 'chinese,hakka,noodles,indo chinese', 0, 13, 1),
  ('fc-cold-coffee', 'Cold Coffee', 'cold-coffee', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/cold-coffee.png', 'cold coffee,frappe,iced,cafe', 1, 14, 1),
  ('fc-sweets', 'Sweets', 'sweets', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/sweets.png', 'sweets,mithai,barfi,laddu,jalebi', 1, 15, 1),
  ('fc-paratha', 'Paratha', 'paratha', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/paratha.png', 'paratha,tawa,stuffed,curd', 1, 16, 1),
  ('fc-khichdi', 'Khichdi', 'khichdi', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/khichdi.png', 'khichdi,dal khichdi,comfort,rice', 1, 17, 1),
  ('fc-waffles', 'Waffles', 'waffles', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/waffles.png', 'waffles,belgian,chocolate,dessert', 1, 18, 1),
  ('fc-cake', 'Cake', 'cake', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/cake.png', 'cake,chocolate,truffle,bakery', 1, 19, 1),
  ('fc-chilli-paneer', 'Chilli Paneer', 'chilli-paneer', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/chilli-paneer.png', 'chilli paneer,chinese,starter,gravy', 1, 20, 1),
  ('fc-italian', 'Italian', 'italian', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/italian.png', 'italian,pasta,pizza,risotto', 0, 21, 1),
  ('fc-noodles', 'Noodles', 'noodles', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/noodles.png', 'noodles,hakka,chowmein,schezwan', 0, 22, 1),
  ('fc-sev-tamatar', 'Sev Tamatar', 'sev-tamatar', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/sev-tamatar.png', 'sev tamatar,indori,malwa,sabzi', 1, 23, 1),
  ('fc-momo', 'Momo', 'momo', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/momo.png', 'momo,momos,dumplings,steamed,fried', 0, 24, 1),
  ('fc-dal', 'Dal', 'dal', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/dal.png', 'dal,tadka,fry,makhani,bafla', 1, 25, 1),
  ('fc-mushroom-masala', 'Mushroom Masala', 'mushroom-masala', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/mushroom-masala.png', 'mushroom,masala,curry,gravy', 1, 26, 1),
  ('fc-pastry', 'Pastry', 'pastry', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/pastry.png', 'pastry,slice,bakery,dessert', 1, 27, 1),
  ('fc-paneer-tikka', 'Paneer Tikka', 'paneer-tikka', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/paneer-tikka.png', 'paneer tikka,tandoori,starter,grill', 1, 28, 1),
  ('fc-bun-maska', 'Bun Maska', 'bun-maska', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/bun-maska.png', 'bun maska,chai,butter,breakfast', 1, 29, 1),
  ('fc-fried-rice', 'Fried Rice', 'fried-rice', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/fried-rice.png', 'fried rice,schezwan,chinese,rice', 0, 30, 1),
  ('fc-pasta', 'Pasta', 'pasta', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/pasta.png', 'pasta,penne,arrabbiata,red sauce', 1, 31, 1),
  ('fc-manchurian', 'Manchurian', 'manchurian', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/manchurian.png', 'manchurian,veg balls,chinese,gravy', 1, 32, 1),
  ('fc-aloo-paratha', 'Aloo Paratha', 'aloo-paratha', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/aloo-paratha.png', 'aloo paratha,butter,curd,breakfast', 1, 33, 1),
  ('fc-chole-bhature', 'Chole Bhature', 'chole-bhature', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/chole-bhature.png', 'chole bhature,punjabi,breakfast', 1, 34, 1),
  ('fc-pav-bhaji', 'Pav Bhaji', 'pav-bhaji', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/pav-bhaji.png', 'pav bhaji,butter,street food,chaat', 1, 35, 1),
  ('fc-shawarma', 'Shawarma', 'shawarma', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/shawarma.png', 'shawarma,roll,wrap,garlic', 0, 36, 1),
  ('fc-white-sauce-pasta', 'White Sauce Pasta', 'white-sauce-pasta', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/white-sauce-pasta.png', 'white sauce pasta,alfredo,creamy,italian', 1, 37, 1),
  ('fc-maggi', 'Maggi', 'maggi', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/maggi.png', 'maggi,masala noodles,cheese,snack', 1, 38, 1),
  ('fc-rice', 'Rice', 'rice', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/rice.png', 'rice,jeera rice,steamed,pulao', 1, 39, 1),
  ('fc-ice-cream', 'Ice Cream', 'ice-cream', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/ice-cream.png', 'ice cream,scoop,sundae,dessert', 1, 40, 1),
  ('fc-south-indian', 'South Indian', 'south-indian', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/south-indian.png', 'south indian,uttapam,vada,sambar', 1, 41, 1),
  ('fc-tea', 'Tea', 'tea', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/tea.png', 'tea,chai,masala chai,kulhad', 1, 42, 1),
  ('fc-idli', 'Idli', 'idli', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/idli.png', 'idli,sambar,chutney,south indian', 1, 43, 1),
  ('fc-fries', 'Fries', 'fries', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/fries.png', 'fries,french fries,peri peri,snack', 1, 44, 1),
  ('fc-samosa', 'Samosa', 'samosa', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/samosa.png', 'samosa,chaat,chutney,snack', 1, 45, 1),
  ('fc-brownie', 'Brownie', 'brownie', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/brownie.png', 'brownie,chocolate,walnut,dessert', 1, 46, 1),
  ('fc-paneer-butter-masala', 'Paneer Butter Masala', 'paneer-butter-masala', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/paneer-butter-masala.png', 'paneer butter masala,makhanwala,curry', 1, 47, 1),
  ('fc-sabudana-khichdi', 'Sabudana Khichdi', 'sabudana-khichdi', 'https://everything-local-api.everything-local.workers.dev/media/public/food-categories/sabudana-khichdi.png', 'sabudana khichdi,indori,vrat,peanut', 1, 48, 1);
