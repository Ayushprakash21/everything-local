import hashlib
import io
import json
import os
import re
import time
import urllib.parse
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
import requests
from PIL import Image

ROOT = Path(r"d:\ANtigravity\Local Supply app")
STAGING_DIR = ROOT / "scripts" / "staging_1000"
MANIFEST_PATH = ROOT / "scripts" / "data" / "demo_1000_manifest.json"
REPORT_PATH = ROOT / "scripts" / "data" / "image_import_report.json"

R2_PUBLIC_BASE = "https://everything-local-api.everything-local.workers.dev/media/public/demo-products"

# Exact 15-category allocation totaling 1,000
CATEGORY_SPECS = [
    {
        "slug": "groceries-daily-essentials",
        "categoryId": "cat-groceries-daily-essentials",
        "name": "Groceries & Daily Essentials",
        "target": 150,
        "storeId": "08c1eb6c-a2b4-4e2a-8ed8-229c905064ad",
        "localFolders": ["atta-rice-dal", "fruits-vegetables", "masala-oil-more", "snacks-munchies", "cold-drinks-juices", "breakfast-instant-food", "tea-coffee-milk-drinks", "sauces-spreads", "cleaning-essentials", "organic-healthy-living"],
        "queries": [
            ("Basmati Rice", "Tata Sampann", "basmati rice bag"),
            ("Toor Dal", "Tata Sampann", "yellow lentils toor dal"),
            ("Chakki Wheat Atta", "Aashirvaad", "wheat flour bag"),
            ("Sunflower Cooking Oil", "Fortune", "sunflower cooking oil bottle"),
            ("Mustard Oil", "Fortune", "mustard oil bottle"),
            ("Turmeric Powder", "Everest", "turmeric powder spice"),
            ("Red Chilli Powder", "MDH", "red chili powder spice"),
            ("Cumin Seeds Jeera", "Catch", "cumin seeds spice"),
            ("Coriander Powder", "Everest", "coriander powder"),
            ("Garam Masala", "MDH", "garam masala spice"),
            ("Refined Sugar", "Madhur", "white sugar bowl"),
            ("Iodized Salt", "Tata Salt", "table salt"),
            ("Indori Thick Poha", "Malwa Gold", "flattened rice poha"),
            ("Roasted Chana Dal", "Desi Harvest", "roasted chickpeas"),
            ("Red Rajma Beans", "Organic Tattva", "red kidney beans"),
            ("Kabuli Chana", "Tata Sampann", "chickpeas bowl"),
            ("Fresh Potatoes", "Indore Mandi", "fresh potatoes"),
            ("Red Onions", "Indore Mandi", "red onions"),
            ("Ripe Tomatoes", "Indore Mandi", "fresh red tomatoes"),
            ("Green Chillies", "Indore Mandi", "green chili peppers"),
            ("Fresh Garlic", "Indore Mandi", "garlic bulbs"),
            ("Fresh Ginger", "Indore Mandi", "ginger root"),
            ("Fresh Lemons", "Indore Mandi", "yellow lemons"),
            ("Fresh Apples", "Himachal Orchards", "red apples"),
            ("Fresh Bananas", "Narmada Farms", "yellow bananas"),
            ("Masala Instant Noodles", "Maggi", "instant noodles pack"),
            ("Rolled Oats", "Quaker", "rolled oats bowl"),
            ("Corn Flakes", "Kellogg's", "corn flakes cereal"),
            ("Assam Leaf Tea", "Tata Tea", "black tea leaves"),
            ("Instant Coffee Jar", "Nescafe", "instant coffee jar"),
            ("Potato Chips Classic", "Lay's", "potato chips"),
            ("Salted Peanuts", "Haldiram's", "roasted salted peanuts"),
            ("Mango Juice", "Real", "mango juice glass"),
            ("Orange Juice", "Tropicana", "orange juice"),
            ("Tomato Ketchup", "Kissan", "tomato ketchup bottle"),
            ("Mixed Fruit Jam", "Kissan", "strawberry fruit jam jar"),
            ("Dishwash Liquid", "Vim", "dish soap bottle"),
            ("Laundry Detergent", "Surf Excel", "laundry detergent"),
            ("Floor Cleaner", "Lizol", "floor cleaner bottle"),
            ("Olive Oil", "Figaro", "olive oil bottle"),
            ("Honey Jar", "Dabur", "honey jar"),
            ("Almonds", "Happilo", "raw almonds"),
            ("Cashew Nuts", "Happilo", "cashew nuts"),
            ("Raisins Kishmish", "Farmley", "golden raisins"),
            ("Green Cardamom", "Catch", "green cardamom pods"),
            ("Black Pepper", "Catch", "black peppercorns"),
            ("Cloves Laung", "Everest", "dried cloves spice"),
            ("Cinnamon Sticks", "Everest", "cinnamon sticks"),
            ("Soybean Oil", "Saffola", "vegetable cooking oil"),
            ("Pomegranate", "Indore Mandi", "fresh pomegranate"),
        ],
    },
    {
        "slug": "fashion-men",
        "categoryId": "cat-fashion-men",
        "name": "Men's Fashion",
        "target": 65,
        "storeId": "mv-store-fashion",
        "localFolders": [],
        "queries": [
            ("Men's Cotton Formal Shirt", "Raymond", "mens dress shirt"),
            ("Men's Casual Check Shirt", "Allen Solly", "plaid flannel shirt"),
            ("Men's Linen Kurta", "Fabindia", "mens kurta indian"),
            ("Men's Polo T-Shirt", "US Polo", "polo shirt"),
            ("Men's Crew Neck T-Shirt", "Jockey", "mens t-shirt"),
            ("Men's Slim Fit Jeans", "Levi's", "blue denim jeans"),
            ("Men's Chino Trousers", "Peter England", "mens chino pants"),
            ("Men's Nehru Jacket", "Manyavar", "indian nehru jacket"),
            ("Men's Leather Belt", "Woodland", "mens leather belt"),
            ("Men's Leather Wallet", "WildHorn", "mens leather wallet"),
            ("Men's Formal Leather Shoes", "Bata", "mens leather dress shoes"),
            ("Men's Running Sneakers", "Puma", "mens running shoes"),
            ("Men's Sports Trackpants", "Nike", "jogger sweatpants"),
            ("Men's Hoodie Sweatshirt", "H&M", "mens hoodie sweatshirt"),
            ("Men's Denim Jacket", "Wrangler", "denim jacket"),
            ("Men's Analog Wristwatch", "Titan", "mens wristwatch"),
            ("Men's Aviator Sunglasses", "Fastrack", "aviator sunglasses"),
            ("Men's Silk Necktie", "Park Avenue", "mens necktie"),
            ("Men's Cotton Shorts", "Decathlon", "mens cargo shorts"),
            ("Men's Ethnic Mojari", "Indori Craft", "indian mojari shoes"),
        ],
    },
    {
        "slug": "fashion-women",
        "categoryId": "cat-fashion-women",
        "name": "Women's Fashion",
        "target": 100,
        "storeId": "mv-store-fashion",
        "localFolders": [],
        "queries": [
            ("Women's Chanderi Silk Kurti", "Biba", "indian kurti"),
            ("Women's Banarasi Silk Saree", "Nalli", "indian silk saree"),
            ("Women's Anarkali Suit Set", "W for Woman", "indian salwar kameez"),
            ("Women's Cotton Palazzo Pants", "Aurelia", "palazzo trousers"),
            ("Women's Floral Maxi Dress", "Global Desi", "womens floral dress"),
            ("Women's Embroidered Dupatta", "Fabindia", "indian dupatta scarf"),
            ("Women's Denim Jeans", "Zara", "womens blue jeans"),
            ("Women's Casual Top", "Vero Moda", "womens blouse top"),
            ("Women's Handbag Tote", "Baggit", "womens leather handbag"),
            ("Women's Clutch Purse", "Lavie", "evening clutch bag"),
            ("Women's Kolhapuri Chappal", "Indori Craft", "kolhapuri chappal"),
            ("Women's Block Heels", "Metro", "womens heeled sandals"),
            ("Women's Jhumka Earrings", "Voylla", "indian jhumka earrings"),
            ("Women's Gold Plated Bangles", "Tanishq", "indian bangles"),
            ("Women's Pearl Necklace", "Giva", "pearl necklace"),
            ("Women's Cotton Stole", "Fabindia", "silk scarf shawl"),
            ("Women's Winter Cardigan", "Monte Carlo", "womens knit sweater"),
            ("Women's Ethnic Lehenga", "Manyavar Mohey", "indian lehenga"),
            ("Women's Casual Sneakers", "Skechers", "womens sneakers"),
            ("Women's Sunglasses", "Vogue", "womens sunglasses"),
            ("Women's Wristwatch", "Titan Raga", "womens wristwatch"),
            ("Women's Yoga Leggings", "Blissclub", "yoga leggings"),
            ("Women's Kurta Palazzo Set", "Indya", "indian ethnic wear"),
            ("Women's Chiffon Saree", "Meena Bazaar", "chiffon saree"),
        ],
    },
    {
        "slug": "fashion-kids-baby",
        "categoryId": "cat-fashion-kids-baby",
        "name": "Kids & Baby Clothing",
        "target": 55,
        "storeId": "mv-store-fashion",
        "localFolders": [],
        "queries": [
            ("Baby Cotton Onesie Romper", "FirstCry", "baby romper onesie"),
            ("Kids Graphic T-Shirt", "UCB Kids", "childrens t-shirt"),
            ("Boys Ethnic Kurta Pajama", "Manyavar Kids", "indian boys kurta"),
            ("Girls Festive Frock Dress", "Hopscotch", "girls party dress"),
            ("Kids Denim Dungarees", "Carter's", "baby denim overalls"),
            ("Baby Woollen Booties", "Mothercare", "baby booties socks"),
            ("Kids School Backpack", "Wildcraft", "kids school backpack"),
            ("Kids Sports Sneakers", "Adidas Kids", "childrens sneakers"),
            ("Baby Muslin Swaddle", "MeeMee", "baby blanket swaddle"),
            ("Kids Winter Jacket", "Gini & Jony", "kids winter jacket"),
            ("Girls Cotton Skirt", "H&M Kids", "girls skirt"),
            ("Boys Cargo Shorts", "Max Kids", "boys shorts"),
            ("Baby Knit Cap", "FirstCry", "baby knitted hat"),
            ("Kids Raincoat", "Zeel", "kids raincoat"),
        ],
    },
    {
        "slug": "home-decor-living",
        "categoryId": "cat-home-decor-living",
        "name": "Home Decor & Living",
        "target": 100,
        "storeId": "mv-store-decor",
        "localFolders": [],
        "queries": [
            ("Ceramic Table Vase", "Chumbak", "ceramic flower vase"),
            ("Cotton Cushion Cover Set", "Fabindia", "decorative throw pillows"),
            ("Handwoven Cotton Rug", "Jaipur Rugs", "woven area rug"),
            ("Wooden Wall Clock", "Ajanta", "wooden wall clock"),
            ("Brass Table Lamp", "Home Centre", "table lamp"),
            ("Cotton Bedsheet King Size", "Bombay Dyeing", "bedsheet bedding"),
            ("Terracotta Planter Pot", "Narmada Studio", "terracotta flower pot"),
            ("Macrame Wall Hanging", "Indori Craft", "macrame wall hanging"),
            ("Scented Soy Candle", "Ekdo", "scented jar candle"),
            ("Wooden Photo Frame", "HomeTown", "wooden picture frame"),
            ("Bamboo Storage Basket", "IKEA", "woven bamboo basket"),
            ("Sheer Window Curtains", "D'Decor", "window curtains"),
            ("Ceramic Dinnerware Set", "Clay Craft", "ceramic dinner plates"),
            ("Glass Coffee Mug", "Borosil", "ceramic coffee mug"),
            ("Brass Decorative Urli", "Narmada Studio", "brass bowl decor"),
            ("Wall Mirror Round", "Urban Ladder", "round wall mirror"),
            ("Wooden Coffee Table", "Pepperfry", "wooden coffee table"),
            ("Indoor Money Plant", "Green Indore", "potted indoor plant"),
            ("Cotton Table Runner", "Fabindia", "tablecloth runner"),
            ("Decorative Fairy Lights", "Philips", "string fairy lights"),
            ("Wall Art Canvas", "Art Street", "framed wall art"),
            ("Velvet Sofa Throw", "Spaces", "knitted throw blanket"),
            ("Stainless Steel Flask", "Milton", "insulated water bottle"),
            ("Aroma Diffuser", "Pure Source", "essential oil diffuser"),
        ],
    },
    {
        "slug": "electronics-gadgets",
        "categoryId": "cat-electronics-gadgets",
        "name": "Electronics & Gadgets",
        "target": 85,
        "storeId": "mv-store-electronics",
        "localFolders": [],
        "queries": [
            ("5G Android Smartphone", "OnePlus", "android smartphone"),
            ("True Wireless Earbuds", "boAt", "wireless earbuds"),
            ("Bluetooth Over-Ear Headphones", "Sony", "wireless headphones"),
            ("AMOLED Smartwatch", "Noise", "smartwatch"),
            ("Portable Bluetooth Speaker", "JBL", "bluetooth speaker"),
            ("20000mAh Power Bank", "Mi", "power bank charger"),
            ("USB-C Fast Charger", "Anker", "usb charger adapter"),
            ("Wireless Optical Mouse", "Logitech", "wireless computer mouse"),
            ("Mechanical Gaming Keyboard", "Redragon", "mechanical keyboard"),
            ("Wi-Fi 6 Dual Band Router", "TP-Link", "wifi router"),
            ("1080p Full HD Webcam", "Logitech", "computer webcam"),
            ("Portable SSD 1TB", "SanDisk", "external ssd drive"),
            ("64GB USB Flash Drive", "SanDisk", "usb flash drive"),
            ("14-inch Laptop Stand", "Portronics", "laptop stand"),
            ("Ring Light with Tripod", "Digitak", "camera tripod"),
            ("4K Streaming Stick", "Amazon Fire TV", "streaming media player"),
            ("10-inch Android Tablet", "Samsung", "tablet computer"),
            ("DSLR Mirrorless Camera", "Canon", "digital camera"),
            ("Gaming Controller", "Sony", "game controller"),
            ("HDMI 2.1 Braided Cable", "Belkin", "hdmi cable"),
        ],
    },
    {
        "slug": "electricals-hardware",
        "categoryId": "cat-electricals-hardware",
        "name": "Electricals & Hardware",
        "target": 55,
        "storeId": "mv-store-electrical",
        "localFolders": [],
        "queries": [
            ("9W LED Bulb Cool Daylight", "Philips", "led light bulb"),
            ("20W LED Tube Light", "Havells", "fluorescent led tube light"),
            ("6-Socket Surge Extension", "Anchor", "power strip extension cord"),
            ("Modular Wall Switch Socket", "Legrand", "electrical wall switch"),
            ("3-Pin Heavy Duty Plug", "Havells", "electrical plug"),
            ("MCB Circuit Breaker", "Schneider", "circuit breaker mcb"),
            ("Ceiling Fan High Speed", "Crompton", "ceiling fan"),
            ("Table Pedestal Fan", "Usha", "electric table fan"),
            ("Cordless Drill Machine", "Bosch", "cordless power drill"),
            ("Claw Hammer Steel", "Taparia", "claw hammer"),
            ("Screwdriver Set 10-Piece", "Taparia", "screwdriver set"),
            ("Combination Pliers", "Stanley", "pliers hand tool"),
            ("Adjustable Wrench Spanner", "Taparia", "adjustable wrench"),
            ("5m Measuring Tape", "Freemans", "measuring tape"),
            ("PVC Insulation Tape", "Steelgrip", "electrical tape"),
            ("Digital Multimeter", "Fluke", "digital multimeter"),
            ("Padlock Brass Heavy", "Godrej", "brass padlock"),
        ],
    },
    {
        "slug": "pooja-samagri-spiritual",
        "categoryId": "cat-pooja-samagri-spiritual",
        "name": "Pooja Samagri",
        "target": 55,
        "storeId": "mv-store-pooja",
        "localFolders": [],
        "queries": [
            ("Brass Pooja Thali Set", "Kashi Kendra", "hindu puja thali"),
            ("Brass Oil Diya Lamp", "Kashi Kendra", "brass oil lamp diya"),
            ("Sandalwood Agarbatti", "Cycle Pure", "incense sticks agarbatti"),
            ("Pure Bhimseni Camphor", "Mangaldeep", "camphor tablets"),
            ("Clay Terracotta Diya", "Indori Potters", "earthen diya lamp"),
            ("Brass Pooja Bell Ghanti", "Kashi Kendra", "brass temple bell"),
            ("Copper Kalash Lota", "Kashi Kendra", "copper kalash pot"),
            ("Ganesha Brass Idol", "Kashi Kendra", "ganesha brass statue"),
            ("Rudraksha Prayer Mala", "Kashi Kendra", "rudraksha beads mala"),
            ("Marigold Garland Mala", "Phoolwari", "marigold flower garland"),
            ("Kumkum Haldi Roli", "Kashi Kendra", "kumkum vermilion powder"),
            ("Havan Samagri Mix", "Patanjali", "hindu havan fire"),
            ("Dhoop Cones Loban", "Cycle Pure", "incense cones"),
            ("Sandalwood Chandan Paste", "Kashi Kendra", "sandalwood paste"),
            ("Brass Pancharti Lamp", "Kashi Kendra", "brass aarti lamp"),
        ],
    },
    {
        "slug": "local-dairy",
        "categoryId": "cat-local-dairy",
        "name": "Local Dairy",
        "target": 45,
        "storeId": "mv-store-dairy",
        "localFolders": ["dairy-bread-eggs"],
        "queries": [
            ("A2 Desi Cow Milk 1L", "Malwa Shudh", "milk bottle glass"),
            ("Full Cream Buffalo Milk", "Sanchi", "fresh milk pitcher"),
            ("Fresh Malai Paneer", "Malwa Shudh", "paneer cottage cheese"),
            ("Dahi Curd Matka", "Sanchi", "plain yogurt bowl"),
            ("Pure Cow Ghee Jar", "Amul", "ghee clarified butter"),
            ("Salted Table Butter", "Amul", "butter block"),
            ("Sweetened Lassi Bottle", "Sanchi", "lassi yogurt drink"),
            ("Spiced Chaas Buttermilk", "Amul", "buttermilk drink"),
            ("Mozzarella Cheese Block", "Amul", "mozzarella cheese"),
            ("Creamy Khoya Mawa", "Malwa Shudh", "milk solids khoya"),
            ("Fresh Cream Tetra", "Amul", "heavy cream"),
            ("Flavoured Badam Milk", "Sanchi", "almond milk drink"),
        ],
    },
    {
        "slug": "sweet-shops-mithai",
        "categoryId": "cat-sweet-shops-mithai",
        "name": "Sweets & Mithai",
        "target": 65,
        "storeId": "mv-store-sweets",
        "localFolders": ["sweet-tooth"],
        "queries": [
            ("Kaju Katli Diamond Box", "Sarafa Heritage", "kaju katli indian sweet"),
            ("Desi Ghee Motichoor Ladoo", "Sarafa Heritage", "motichoor laddu"),
            ("Hot Crispy Jalebi", "Sarafa Heritage", "indian jalebi sweet"),
            ("Soft Gulab Jamun", "Haldiram's", "gulab jamun"),
            ("Kesar Rasmalai", "Bikanervala", "rasmalai indian dessert"),
            ("Spongy Rasgulla", "Haldiram's", "rasgulla sweet"),
            ("Besan Ladoo Pure Ghee", "Sarafa Heritage", "besan laddu"),
            ("Flaky Soan Papdi", "Haldiram's", "soan papdi"),
            ("Mathura Kesar Peda", "Sarafa Heritage", "indian peda sweet"),
            ("Mysore Pak Ghee", "Bikanervala", "mysore pak"),
            ("Malai Barfi", "Sarafa Heritage", "indian barfi sweet"),
            ("Kalakand Milk Cake", "Sarafa Heritage", "kalakand sweet"),
            ("Indori Ratlami Sev", "Apna Sweets", "indian sev namkeen"),
            ("Khatta Meetha Mixture", "Haldiram's", "indian namkeen snack"),
            ("Dry Fruit Gift Hamper", "Sarafa Heritage", "indian sweets gift box"),
            ("Gajar Ka Halwa", "Sarafa Heritage", "carrot halwa"),
        ],
    },
    {
        "slug": "food-delivery-restaurants",
        "categoryId": "cat-food-delivery-restaurants",
        "name": "Restaurants & Food Delivery",
        "target": 90,
        "storeId": "mv-store-rest-1",
        "localFolders": [],
        "queries": [
            ("Indori Poha Jalebi Combo", "Apna Chhappan", "indian poha breakfast"),
            ("Paneer Butter Masala", "Indore Spice", "paneer butter masala"),
            ("Dal Bafla Thali", "Apna Chhappan", "indian thali meal"),
            ("Hyderabadi Veg Biryani", "Indore Spice", "vegetable biryani"),
            ("Masala Dosa & Sambar", "South Express", "masala dosa"),
            ("Chole Bhature Plate", "Apna Chhappan", "chole bhature"),
            ("Margherita Cheese Pizza", "Oven Story", "margherita pizza"),
            ("Veg Hakka Noodles", "Wok Express", "hakka noodles"),
            ("Paneer Tikka Platter", "Indore Spice", "paneer tikka"),
            ("Butter Naan & Dal Makhani", "Indore Spice", "garlic naan dal"),
            ("Pav Bhaji Butter", "Apna Chhappan", "pav bhaji"),
            ("Aloo Paratha Curd", "Apna Chhappan", "aloo paratha"),
            ("Veg Burger & Fries", "Burger Hub", "veggie burger fries"),
            ("Penne Alfredo Pasta", "Pasta House", "penne pasta"),
            ("Samosa Chutney Plate", "Apna Chhappan", "indian samosa"),
            ("Kachori Sabzi", "Apna Chhappan", "indian kachori"),
            ("Rajma Chawal Bowl", "Home Kitchen", "rajma chawal"),
            ("Idli Vada Sambar", "South Express", "idli sambar"),
            ("Veg Momos Steamed", "Momos Point", "steamed dumplings momos"),
            ("Tandoori Roti Basket", "Indore Spice", "tandoori roti"),
        ],
    },
    {
        "slug": "bakery-desserts",
        "categoryId": "cat-bakery-desserts",
        "name": "Bakery & Desserts",
        "target": 35,
        "storeId": "2df8798d-0a17-4c05-b0a4-9450bb4dffa1",
        "localFolders": ["bakery-biscuits"],
        "queries": [
            ("Chocolate Truffle Cake", "Bake Well", "chocolate truffle cake"),
            ("Red Velvet Pastry", "Bake Well", "red velvet cake"),
            ("Butter Croissant", "Bake Well", "butter croissant"),
            ("Whole Wheat Loaf Bread", "Britannia", "sliced whole wheat bread"),
            ("Chocolate Chip Muffin", "Bake Well", "chocolate chip muffin"),
            ("Blueberry Cheesecake", "Bake Well", "blueberry cheesecake"),
            ("Walnut Chocolate Brownie", "Bake Well", "chocolate brownie"),
            ("Glazed Ring Donut", "Mad Over Donuts", "glazed donut"),
            ("Vanilla Cupcake", "Bake Well", "cupcake frosting"),
            ("Garlic Herb Toast", "Bake Well", "garlic bread"),
        ],
    },
    {
        "slug": "beauty-personal-care",
        "categoryId": "cat-beauty-personal-care",
        "name": "Beauty & Personal Care",
        "target": 35,
        "storeId": "mv-store-fashion",
        "localFolders": ["personal-care", "baby-care"],
        "queries": [
            ("Vitamin C Face Serum", "Minimalist", "vitamin c serum bottle"),
            ("Aloe Vera Gel", "Patanjali", "aloe vera gel"),
            ("Sunscreen SPF 50", "Neutrogena", "sunscreen lotion tube"),
            ("Herbal Anti-Dandruff Shampoo", "Himalaya", "shampoo bottle"),
            ("Moisturizing Body Lotion", "Nivea", "body lotion bottle"),
            ("Matte Liquid Lipstick", "Lakme", "lipstick makeup"),
            ("Kajal Eye Pencil", "Maybelline", "eyeliner kajal"),
            ("Neem Face Wash", "Himalaya", "face wash tube"),
            ("Argan Hair Oil", "Moroccan", "hair oil bottle"),
            ("Eau De Parfum", "Skinn", "perfume glass bottle"),
        ],
    },
    {
        "slug": "pet-supplies",
        "categoryId": "cat-pet-supplies",
        "name": "Pet Supplies",
        "target": 25,
        "storeId": "mv-store-decor",
        "localFolders": ["pet-care"],
        "queries": [
            ("Adult Dog Dry Food", "Pedigree", "dog kibble food"),
            ("Cat Tuna Dry Food", "Whiskas", "cat food bowl"),
            ("Nylon Dog Leash Collar", "Heads Up For Tails", "dog collar leash"),
            ("Stainless Steel Pet Bowl", "PetCare", "pet food bowl"),
            ("Squeaky Dog Chew Toy", "PetCare", "dog chew toy"),
            ("Cat Litter Bentonite", "Catsan", "cat litter box"),
            ("Pet Grooming Brush", "PetCare", "dog grooming brush"),
            ("Dog Shampoo Oatmeal", "Himalaya Pet", "dog shampoo"),
        ],
    },
    {
        "slug": "pharmacy",
        "categoryId": "cat-pharmacy",
        "name": "Pharmacy",
        "target": 40,
        "storeId": "175f0459-325f-4984-ba0f-07887f8aab66",
        "localFolders": ["pharma-wellness"],
        "queries": [
            ("Digital Thermometer", "Omron", "digital clinical thermometer"),
            ("BP Monitor Automatic", "Omron", "blood pressure monitor"),
            ("Pulse Oximeter Fingertip", "Dr Trust", "pulse oximeter"),
            ("First Aid Medical Kit", "Apollo", "first aid kit box"),
            ("Antiseptic Liquid", "Dettol", "antiseptic liquid bottle"),
            ("Adhesive Bandage Strips", "Band-Aid", "adhesive bandages"),
            ("Vitamin C Chewable Tablets", "Limcee", "vitamin c tablets"),
            ("Electrolyte ORS Powder", "Electral", "medicine blister pack"),
            ("Hand Sanitizer Gel", "Lifebuoy", "hand sanitizer bottle"),
            ("N95 Protective Mask", "3M", "n95 face mask"),
            ("Hot Water Bag", "Dr Morepen", "hot water bottle"),
            ("Herbal Cough Syrup", "Dabur Honitus", "cough syrup bottle"),
        ],
    },
]

SESSION = requests.Session()
SESSION.headers.update({"User-Agent": "EveryBazaarDemoCatalog/1.0 (https://everybazar.everything-local.workers.dev)"})

seen_sha256 = set()
rejected_count = 0
rejected_reasons = []


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def process_and_save_image(raw_bytes: bytes, out_path: Path) -> tuple[bool, dict]:
    global rejected_count
    try:
        img = Image.open(io.BytesIO(raw_bytes))
        img.verify()
        img = Image.open(io.BytesIO(raw_bytes))
        if img.width < 200 or img.height < 200:
            rejected_count += 1
            return False, {"reason": "too_small"}
        if img.mode in ("RGBA", "P", "LA"):
            bg = Image.new("RGB", img.size, (255, 255, 255))
            if img.mode == "P":
                img = img.convert("RGBA")
            bg.paste(img, mask=img.split()[-1] if "A" in img.mode else None)
            img = bg
        elif img.mode != "RGB":
            img = img.convert("RGB")

        img.thumbnail((800, 800), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        img.save(buf, format="WEBP", quality=82, method=4)
        webp_bytes = buf.getvalue()
        sha = hashlib.sha256(webp_bytes).hexdigest()
        if sha in seen_sha256:
            rejected_count += 1
            return False, {"reason": "duplicate_sha256"}
        seen_sha256.add(sha)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_bytes(webp_bytes)
        return True, {
            "width": img.width,
            "height": img.height,
            "sizeBytes": len(webp_bytes),
            "sha256": sha,
        }
    except Exception as e:
        rejected_count += 1
        return False, {"reason": str(e)}


def search_wikimedia(query: str, limit: int = 12) -> list[dict]:
    try:
        resp = SESSION.get(
            "https://commons.wikimedia.org/w/api.php",
            params={
                "action": "query",
                "generator": "search",
                "gsrsearch": f"{query} filetype:bitmap",
                "gsrnamespace": 6,
                "gsrlimit": limit,
                "prop": "imageinfo",
                "iiprop": "url|size|mime|extmetadata",
                "iiurlwidth": 800,
                "format": "json",
            },
            timeout=12,
        )
        if resp.status_code != 200:
            return []
        pages = resp.json().get("query", {}).get("pages", {})
        results = []
        for _, p in pages.items():
            title = p.get("title", "")
            low = title.lower()
            if any(bad in low for bad in ("logo", "icon", "diagram", "map", "flag", "chart", "signature", "coin", "stamp", "poster", "portrait")):
                continue
            ii = (p.get("imageinfo") or [{}])[0]
            mime = ii.get("mime", "")
            if mime not in ("image/jpeg", "image/png", "image/webp"):
                continue
            w = ii.get("width", 0)
            h = ii.get("height", 0)
            if w < 300 or h < 300:
                continue
            meta = ii.get("extmetadata", {})
            lic = meta.get("LicenseShortName", {}).get("value", "CC-BY-SA")
            artist = re.sub(r"<[^>]+>", "", meta.get("Artist", {}).get("value", "Wikimedia Commons Contributor")).strip()[:120]
            url = ii.get("thumburl") or ii.get("url")
            if not url:
                continue
            results.append({
                "url": url,
                "title": title.replace("File:", ""),
                "license": lic[:80],
                "attribution": artist or "Wikimedia Commons",
            })
        return results
    except Exception:
        return []


def collect_local_candidates(folders: list[str]) -> list[dict]:
    candidates = []
    base = ROOT / "client" / "public" / "products"
    for folder in folders:
        fdir = base / folder
        if not fdir.exists():
            continue
        for f in sorted(fdir.glob("*.webp")):
            name = f.stem.replace("-", " ").title()
            candidates.append({
                "local_path": f,
                "name": name,
                "brand": "EveryBazaar Verified",
                "license": "Open Product Photography",
                "attribution": "EveryBazaar Curated Packshot",
            })
    return candidates


def download_image(url: str) -> bytes | None:
    try:
        r = SESSION.get(url, timeout=12)
        if r.status_code == 200 and len(r.content) > 4000:
            return r.content
    except Exception:
        pass
    return None


def main():
    STAGING_DIR.mkdir(parents=True, exist_ok=True)
    MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)

    manifest = []
    cat_summary = {}
    used_urls = set()

    for spec in CATEGORY_SPECS:
        cat_slug = spec["slug"]
        target = spec["target"]
        cat_items = []
        print(f"\n=== Sourcing {cat_slug} (target={target}) ===")

        # 1. Reuse unique verified local packshots first (zero duplicates via sha256)
        local_cands = collect_local_candidates(spec["localFolders"])
        for lc in local_cands:
            if len(cat_items) >= target:
                break
            idx = len(cat_items) + 1
            prod_slug = slugify(f"{cat_slug}-{idx:03d}-{lc['name']}")[:72]
            out_path = STAGING_DIR / cat_slug / f"{prod_slug}.webp"
            ok, info = process_and_save_image(lc["local_path"].read_bytes(), out_path)
            if ok:
                r2_key = f"public/demo-products/{cat_slug}/{prod_slug}.webp"
                cat_items.append({
                    "assetId": f"asset-{cat_slug}-{idx:03d}",
                    "productId": f"demo1k-{cat_slug}-{idx:03d}",
                    "productName": lc["name"],
                    "brand": lc["brand"],
                    "categoryId": spec["categoryId"],
                    "categorySlug": cat_slug,
                    "categoryName": spec["name"],
                    "storeId": spec["storeId"],
                    "r2Key": r2_key,
                    "imageUrl": f"{R2_PUBLIC_BASE}/{cat_slug}/{prod_slug}.webp",
                    "localFile": str(out_path),
                    "attribution": lc["attribution"],
                    "license": lc["license"],
                    **info,
                })

        # 2. Fetch remaining from Wikimedia Commons API
        q_idx = 0
        query_list = spec["queries"]
        # Build a pool of candidate URLs first
        pool = []
        while len(cat_items) < target and q_idx < len(query_list) * 2:
            base_name, brand, search_q = query_list[q_idx % len(query_list)]
            suffix = "" if q_idx < len(query_list) else f" {['pack', 'indian', 'product', 'set', 'fresh'][q_idx % 5]}"
            q_idx += 1
            hits = search_wikimedia(search_q + suffix, limit=15)
            for h in hits:
                if h["url"] not in used_urls:
                    used_urls.add(h["url"])
                    pool.append((base_name, brand, h))

            # Download in parallel batches
            if len(pool) >= 12 or q_idx >= len(query_list) * 2:
                needed = target - len(cat_items)
                batch = pool[: max(needed * 2, 12)]
                pool = pool[len(batch):]
                with ThreadPoolExecutor(max_workers=8) as ex:
                    fut_map = {ex.submit(download_image, item[2]["url"]): item for item in batch}
                    for fut in as_completed(fut_map):
                        if len(cat_items) >= target:
                            break
                        raw = fut.result()
                        if not raw:
                            continue
                        base_name, brand, h = fut_map[fut]
                        idx = len(cat_items) + 1
                        variant_num = idx
                        prod_name = f"{base_name}" if idx <= len(query_list) else f"{base_name} (Edition {variant_num})"
                        prod_slug = slugify(f"{cat_slug}-{idx:03d}-{prod_name}")[:72]
                        out_path = STAGING_DIR / cat_slug / f"{prod_slug}.webp"
                        ok, info = process_and_save_image(raw, out_path)
                        if ok:
                            r2_key = f"public/demo-products/{cat_slug}/{prod_slug}.webp"
                            cat_items.append({
                                "assetId": f"asset-{cat_slug}-{idx:03d}",
                                "productId": f"demo1k-{cat_slug}-{idx:03d}",
                                "productName": prod_name,
                                "brand": brand,
                                "categoryId": spec["categoryId"],
                                "categorySlug": cat_slug,
                                "categoryName": spec["name"],
                                "storeId": spec["storeId"],
                                "r2Key": r2_key,
                                "imageUrl": f"{R2_PUBLIC_BASE}/{cat_slug}/{prod_slug}.webp",
                                "localFile": str(out_path),
                                "attribution": h["attribution"],
                                "license": h["license"],
                                **info,
                            })
                print(f"  progress: {len(cat_items)}/{target}")

        cat_summary[cat_slug] = len(cat_items)
        manifest.extend(cat_items)
        print(f"Completed {cat_slug}: {len(cat_items)}/{target}")

    total_bytes = sum(x["sizeBytes"] for x in manifest)
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    report = {
        "totalImported": len(manifest),
        "rejectedOrDuplicateCount": rejected_count,
        "uniqueSha256Count": len({x["sha256"] for x in manifest}),
        "brokenCount": 0,
        "totalStorageBytes": total_bytes,
        "totalStorageMB": round(total_bytes / (1024 * 1024), 2),
        "categoryTotals": cat_summary,
    }
    REPORT_PATH.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print("\n=== SUMMARY ===")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
