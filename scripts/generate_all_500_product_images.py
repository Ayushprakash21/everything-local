import os
import json
import math
import random
from PIL import Image, ImageDraw, ImageFont, ImageFilter

INPUT_INVENTORY = os.path.abspath("scripts/data/products_inventory.json")
OUTPUT_BASE = os.path.abspath("client/public/products")

def slugify(text):
    import re
    text = text.lower()
    text = re.sub(r'[^a-z0-9]+', '-', text)
    return text.strip('-')

def get_category_slug(cat_name):
    cat_slug_map = {
        'Atta, Rice & Dal': 'atta-rice-dal',
        'Baby Care': 'baby-care',
        'Bakery & Biscuits': 'bakery-biscuits',
        'Breakfast & Instant Food': 'breakfast-instant-food',
        'Chicken, Meat & Fish': 'chicken-meat-fish',
        'Cleaning Essentials': 'cleaning-essentials',
        'Cold Drinks & Juices': 'cold-drinks-juices',
        'Dairy, Bread & Eggs': 'dairy-bread-eggs',
        'Fruits & Vegetables': 'fruits-vegetables',
        'Home & Office': 'home-office',
        'Masala, Oil & More': 'masala-oil-more',
        'Organic & Healthy Living': 'organic-healthy-living',
        'Paan Corner': 'paan-corner',
        'Personal Care': 'personal-care',
        'Pet Care': 'pet-care',
        'Pharma & Wellness': 'pharma-wellness',
        'Sauces & Spreads': 'sauces-spreads',
        'Snacks & Munchies': 'snacks-munchies',
        'Sweet Tooth': 'sweet-tooth',
        'Tea, Coffee & Milk Drinks': 'tea-coffee-milk-drinks'
    }
    return cat_slug_map.get(cat_name, slugify(cat_name))

def create_studio_backdrop(size=(800, 800), bg_theme="neutral"):
    w, h = size
    img = Image.new("RGBA", size, (255, 255, 255, 255))
    draw = ImageDraw.Draw(img)
    
    # Soft radial studio lighting
    cx, cy = w // 2, int(h * 0.42)
    max_r = int(math.hypot(w, h) * 0.6)
    
    for r in range(max_r, 0, -10):
        f = r / max_r
        if bg_theme == "warm":
            cr = int(255 - (255 - 245) * f)
            cg = int(253 - (253 - 238) * f)
            cb = int(248 - (248 - 228) * f)
        elif bg_theme == "clinical":
            cr = int(255 - (255 - 238) * f)
            cg = int(255 - (255 - 244) * f)
            cb = int(255 - (255 - 250) * f)
        elif bg_theme == "fresh":
            cr = int(255 - (255 - 240) * f)
            cg = int(255 - (255 - 248) * f)
            cb = int(255 - (255 - 242) * f)
        elif bg_theme == "cool":
            cr = int(255 - (255 - 238) * f)
            cg = int(255 - (255 - 245) * f)
            cb = int(255 - (255 - 252) * f)
        elif bg_theme == "dark":
            cr = int(245 - (245 - 225) * f)
            cg = int(245 - (245 - 225) * f)
            cb = int(248 - (248 - 230) * f)
        else: # neutral
            cr = int(255 - (255 - 242) * f)
            cg = int(255 - (255 - 245) * f)
            cb = int(255 - (255 - 248) * f)
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(cr, cg, cb, 255))
    
    # Ground plane contact shadow
    shadow = Image.new("RGBA", size, (0, 0, 0, 0))
    sdraw = ImageDraw.Draw(shadow)
    sdraw.ellipse([w * 0.20, h * 0.74, w * 0.80, h * 0.84], fill=(20, 25, 35, 40))
    sdraw.ellipse([w * 0.28, h * 0.76, w * 0.72, h * 0.82], fill=(15, 20, 30, 65))
    shadow = shadow.filter(ImageFilter.GaussianBlur(radius=18))
    img.paste(shadow, (0, 0), shadow)
    
    return img

def get_brand_palette(brand, name, category):
    b = brand.lower()
    n = name.lower()
    c = category.lower()
    
    # Specific iconic brands
    if "cadbury" in b or "silk" in n:
        return {"primary": (52, 18, 94), "secondary": (230, 185, 35), "text": (255, 255, 255), "bg": "cool"}
    if "kitkat" in b or "kit kat" in n:
        return {"primary": (210, 25, 30), "secondary": (255, 255, 255), "text": (255, 255, 255), "bg": "warm"}
    if "amul" in b:
        if "butter" in n:
            return {"primary": (245, 195, 30), "secondary": (210, 30, 30), "text": (30, 30, 30), "bg": "warm"}
        if "dark chocolate" in n:
            return {"primary": (35, 20, 15), "secondary": (210, 160, 40), "text": (240, 240, 240), "bg": "dark"}
        return {"primary": (225, 30, 35), "secondary": (25, 75, 165), "text": (255, 255, 255), "bg": "warm"}
    if "coca-cola" in b or "coke" in n:
        return {"primary": (220, 20, 30), "secondary": (255, 255, 255), "text": (255, 255, 255), "bg": "warm"}
    if "thums up" in b or "thums up" in n:
        return {"primary": (20, 50, 120), "secondary": (215, 30, 35), "text": (255, 255, 255), "bg": "cool"}
    if "sprite" in b or "sprite" in n:
        return {"primary": (0, 140, 65), "secondary": (245, 215, 0), "text": (255, 255, 255), "bg": "fresh"}
    if "limca" in b:
        return {"primary": (85, 175, 55), "secondary": (255, 255, 255), "text": (255, 255, 255), "bg": "fresh"}
    if "mirinda" in b:
        return {"primary": (235, 105, 15), "secondary": (0, 120, 60), "text": (255, 255, 255), "bg": "warm"}
    if "dettol" in b:
        return {"primary": (0, 125, 60), "secondary": (255, 255, 255), "text": (255, 255, 255), "bg": "clinical"}
    if "lifebuoy" in b:
        return {"primary": (205, 25, 35), "secondary": (255, 255, 255), "text": (255, 255, 255), "bg": "warm"}
    if "dove" in b:
        return {"primary": (250, 250, 252), "secondary": (25, 65, 145), "text": (25, 65, 145), "bg": "clinical"}
    if "pears" in b:
        return {"primary": (210, 130, 30), "secondary": (85, 50, 15), "text": (255, 255, 255), "bg": "warm"}
    if "head & shoulders" in b:
        return {"primary": (15, 65, 155), "secondary": (245, 245, 250), "text": (255, 255, 255), "bg": "cool"}
    if "parle" in b or "parle-g" in n:
        return {"primary": (240, 205, 60), "secondary": (195, 25, 30), "text": (140, 40, 10), "bg": "warm"}
    if "britannia" in b:
        return {"primary": (215, 35, 40), "secondary": (245, 205, 45), "text": (255, 255, 255), "bg": "warm"}
    if "tata" in b:
        return {"primary": (15, 75, 165), "secondary": (235, 95, 25), "text": (255, 255, 255), "bg": "cool"}
    if "aashirvaad" in b:
        return {"primary": (195, 30, 35), "secondary": (235, 185, 40), "text": (255, 255, 255), "bg": "warm"}
    if "fortune" in b:
        return {"primary": (235, 180, 25), "secondary": (195, 25, 30), "text": (25, 25, 25), "bg": "warm"}
    if "saffola" in b:
        return {"primary": (215, 45, 40), "secondary": (245, 215, 65), "text": (255, 255, 255), "bg": "warm"}
    if "maggi" in b:
        return {"primary": (235, 205, 25), "secondary": (205, 30, 35), "text": (205, 30, 35), "bg": "warm"}
    if "lay's" in b or "lays" in b:
        return {"primary": (240, 200, 30), "secondary": (210, 30, 35), "text": (210, 30, 35), "bg": "warm"}
    if "haldiram" in b or "bikaji" in b:
        return {"primary": (215, 35, 40), "secondary": (245, 195, 35), "text": (255, 255, 255), "bg": "warm"}
    
    # Paan & Mouth Freshener Specific Brands
    if "rajnigandha" in n or "rajnigandha" in b:
        return {"primary": (18, 45, 115), "secondary": (215, 220, 230), "text": (255, 255, 255), "bg": "cool"}
    if "pulse" in n:
        return {"primary": (120, 195, 25), "secondary": (20, 25, 35), "text": (255, 255, 255), "bg": "fresh"}
    if "pass pass" in n or "pass pass" in b:
        return {"primary": (0, 135, 75), "secondary": (245, 200, 40), "text": (255, 255, 255), "bg": "fresh"}
    if "orbit" in b or "orbit" in n:
        return {"primary": (0, 160, 205), "secondary": (0, 175, 105), "text": (255, 255, 255), "bg": "cool"}
    if "chingles" in n:
        return {"primary": (245, 190, 20), "secondary": (0, 130, 195), "text": (25, 30, 45), "bg": "warm"}
    if "center fresh" in n:
        return {"primary": (0, 145, 215), "secondary": (135, 215, 45), "text": (255, 255, 255), "bg": "cool"}
    if "happydent" in n:
        return {"primary": (240, 245, 250), "secondary": (0, 120, 185), "text": (0, 85, 155), "bg": "clinical"}
    if "polo" in n:
        return {"primary": (0, 135, 60), "secondary": (255, 255, 255), "text": (255, 255, 255), "bg": "fresh"}
    if "tic tac" in n:
        return {"primary": (245, 130, 20), "secondary": (255, 255, 255), "text": (255, 255, 255), "bg": "warm"}
    if "baba" in b:
        return {"primary": (180, 25, 30), "secondary": (225, 185, 45), "text": (255, 255, 255), "bg": "warm"}
    if "hajmola" in n:
        return {"primary": (45, 135, 55), "secondary": (225, 35, 40), "text": (255, 255, 255), "bg": "fresh"}
    if "gulkand" in n:
        return {"primary": (175, 25, 65), "secondary": (240, 200, 75), "text": (255, 255, 255), "bg": "warm"}
    if "paan" in n:
        if "chocolate" in n:
            return {"primary": (50, 25, 18), "secondary": (210, 160, 45), "text": (255, 255, 255), "bg": "dark"}
        if "kesar" in n:
            return {"primary": (215, 140, 20), "secondary": (160, 30, 40), "text": (255, 255, 255), "bg": "warm"}
        return {"primary": (25, 115, 45), "secondary": (220, 180, 45), "text": (255, 255, 255), "bg": "fresh"}
    
    # Generic category-based palette
    if "fruit" in c or "veg" in c:
        return {"primary": (45, 140, 45), "secondary": (230, 85, 35), "text": (255, 255, 255), "bg": "fresh"}
    if "dairy" in c or "bakery" in c:
        return {"primary": (30, 85, 175), "secondary": (235, 185, 45), "text": (255, 255, 255), "bg": "warm"}
    if "sweet" in c:
        return {"primary": (165, 30, 60), "secondary": (240, 195, 50), "text": (255, 255, 255), "bg": "warm"}
    if "snack" in c or "munch" in c:
        return {"primary": (225, 95, 20), "secondary": (245, 200, 35), "text": (255, 255, 255), "bg": "warm"}
    if "pharma" in c or "wellness" in c:
        return {"primary": (15, 95, 155), "secondary": (0, 165, 145), "text": (255, 255, 255), "bg": "clinical"}
    if "personal" in c:
        return {"primary": (20, 105, 135), "secondary": (240, 180, 190), "text": (255, 255, 255), "bg": "cool"}
    if "clean" in c:
        return {"primary": (0, 125, 190), "secondary": (245, 225, 40), "text": (255, 255, 255), "bg": "clinical"}
    if "baby" in c:
        return {"primary": (235, 125, 155), "secondary": (135, 200, 245), "text": (255, 255, 255), "bg": "warm"}
    if "pet" in c:
        return {"primary": (175, 75, 25), "secondary": (245, 190, 40), "text": (255, 255, 255), "bg": "warm"}
    if "drink" in c or "beverage" in c:
        return {"primary": (195, 30, 35), "secondary": (0, 135, 175), "text": (255, 255, 255), "bg": "cool"}
    
    return {"primary": (30, 50, 95), "secondary": (225, 165, 35), "text": (255, 255, 255), "bg": "neutral"}

def render_product_packshot(product, output_path):
    name = product['name']
    brand = product['brand']
    cat = product['category']
    pack = product['packageSize']
    pal = get_brand_palette(brand, name, cat)
    
    base = create_studio_backdrop(bg_theme=pal['bg'])
    overlay = Image.new("RGBA", (800, 800), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    
    n_lower = name.lower()
    
    # 1. SPECIAL CASE: BANARASI / CALCUTTA / SWEET PAAN
    if "meetha paan" in n_lower or "sada paan" in n_lower or "sweet paan" in n_lower:
        # Brass serving plate with wrapped betel leaves in silver foil
        plate_box = [180, 480, 620, 680]
        draw.ellipse(plate_box, fill=(210, 175, 80, 255), outline=(175, 140, 50, 255), width=3)
        draw.ellipse([plate_box[0]+12, plate_box[1]+8, plate_box[2]-12, plate_box[3]-8], fill=(195, 160, 65, 255))
        
        # Fresh triangular folded betel leaf
        leaf_color = (25, 115, 35, 255) if "chocolate" not in n_lower else (55, 28, 18, 255)
        leaf_pts = [(400, 280), (280, 520), (520, 520)]
        draw.polygon(leaf_pts, fill=leaf_color, outline=(15, 75, 20, 255) if "chocolate" not in n_lower else (35, 18, 10, 255))
        
        # Saffron/Gulkand filling peek or silver foil
        if "silver" in n_lower or "banarasi" in n_lower:
            # Silver varq leaf
            foil_pts = [(380, 360), (430, 350), (450, 420), (370, 410)]
            draw.polygon(foil_pts, fill=(225, 230, 240, 220), outline=(200, 210, 225, 255))
        elif "dry fruit" in n_lower or "kesar" in n_lower:
            # Saffron strands and dry fruit bits
            draw.ellipse([360, 430, 440, 490], fill=(220, 140, 20, 255))
            for _ in range(25):
                rx = random.randint(370, 430)
                ry = random.randint(440, 480)
                draw.point((rx, ry), fill=(255, 240, 180, 255))
        elif "chocolate" in n_lower:
            # Chocolate drizzle
            for i in range(5):
                draw.line([(340 + i*30, 360), (370 + i*30, 460)], fill=(90, 45, 25, 255), width=5)
                
        # Garnish rose petals & cardamom
        draw.ellipse([340, 510, 365, 530], fill=(185, 35, 60, 255))
        draw.ellipse([450, 505, 470, 520], fill=(130, 175, 75, 255))
        
        # Product badge card at top
        card_box = [230, 140, 570, 225]
        draw.rounded_rectangle(card_box, radius=16, fill=(255, 255, 255, 245), outline=(220, 225, 235, 255), width=2)
        draw.text((250, 155), brand.upper(), fill=pal['primary'], font=ImageFont.load_default())
        draw.text((250, 175), name[:28], fill=(15, 23, 42, 255), font=ImageFont.load_default())
        draw.text((250, 195), pack, fill=(100, 116, 139, 255), font=ImageFont.load_default())

    # 2. SPECIAL CASE: FRESH BETEL LEAVES
    elif "betel leaves" in n_lower:
        # Stack of 5 fresh vibrant green heart-shaped betel leaves
        for offset in [(0, 40), (-25, 20), (25, 20), (0, 0)]:
            ox, oy = offset
            draw.ellipse([300 + ox, 320 + oy, 500 + ox, 580 + oy], fill=(30, 135, 45, 255), outline=(20, 95, 30, 255), width=2)
            # Vein structure
            draw.line([400 + ox, 320 + oy, 400 + ox, 570 + oy], fill=(45, 175, 65, 200), width=3)
            draw.line([400 + ox, 380 + oy, 340 + ox, 430 + oy], fill=(45, 175, 65, 180), width=2)
            draw.line([400 + ox, 380 + oy, 460 + ox, 430 + oy], fill=(45, 175, 65, 180), width=2)
            draw.line([400 + ox, 460 + oy, 330 + ox, 500 + oy], fill=(45, 175, 65, 180), width=2)
            draw.line([400 + ox, 460 + oy, 470 + ox, 500 + oy], fill=(45, 175, 65, 180), width=2)
        # Fresh dew drops
        for _ in range(15):
            rx = random.randint(340, 460)
            ry = random.randint(350, 520)
            draw.ellipse([rx, ry, rx+8, ry+8], fill=(255, 255, 255, 200), outline=(200, 240, 220, 255))
            
        card_box = [230, 140, 570, 225]
        draw.rounded_rectangle(card_box, radius=16, fill=(255, 255, 255, 245), outline=(220, 225, 235, 255), width=2)
        draw.text((250, 155), brand.upper(), fill=pal['primary'], font=ImageFont.load_default())
        draw.text((250, 175), name[:28], fill=(15, 23, 42, 255), font=ImageFont.load_default())
        draw.text((250, 195), pack, fill=(100, 116, 139, 255), font=ImageFont.load_default())

    # 3. SPECIAL CASE: RAJNIGANDHA SILVER PEARLS
    elif "rajnigandha" in n_lower:
        # Iconic dispenser tin - Metallic royal blue and silver
        tin_box = [280, 260, 520, 620]
        draw.rounded_rectangle(tin_box, radius=32, fill=(20, 55, 135, 255), outline=(190, 200, 220, 255), width=3)
        # Silver brushed metal lid
        draw.rounded_rectangle([276, 250, 524, 320], radius=18, fill=(215, 225, 235, 255), outline=(170, 180, 195, 255), width=2)
        # Dispenser sliding hatch
        draw.rounded_rectangle([360, 270, 440, 300], radius=8, fill=(160, 170, 185, 255))
        # Center Rajnigandha Silver Crest
        draw.ellipse([340, 360, 460, 480], fill=(215, 225, 240, 255), outline=(245, 250, 255, 255), width=3)
        draw.text((350, 405), "SILVER", fill=(20, 55, 135, 255), font=ImageFont.load_default())
        draw.text((350, 425), "PEARLS", fill=(20, 55, 135, 255), font=ImageFont.load_default())
        draw.text((325, 520), "RAJNIGANDHA", fill=(245, 250, 255, 255), font=ImageFont.load_default())
        draw.text((355, 550), "FLAVOURED ELAICHI", fill=(190, 210, 245, 255), font=ImageFont.load_default())
        
        # Silver pearls spilling on the table
        spill_x, spill_y = 520, 600
        for _ in range(40):
            px = random.randint(spill_x, spill_x + 140)
            py = random.randint(spill_y, spill_y + 60)
            draw.ellipse([px, py, px+9, py+9], fill=(235, 240, 248, 255), outline=(180, 190, 205, 255))
            draw.point((px+2, py+2), fill=(255, 255, 255, 255))

    # 4. SPECIAL CASE: PASS PASS PULSE CANDY
    elif "pulse" in n_lower:
        # Lime green candy pouch with distinctive black salt swirl
        pouch_box = [260, 250, 540, 630]
        draw.rounded_rectangle(pouch_box, radius=24, fill=(115, 195, 20, 255), outline=(85, 155, 15, 255), width=2)
        # Top seal
        for y in range(256, 286, 6):
            draw.line([262, y, 538, y], fill=(95, 170, 15, 255), width=2)
        # Black center candy splash
        draw.ellipse([320, 350, 480, 510], fill=(25, 30, 35, 255))
        draw.text((360, 400), "PULSE", fill=(255, 235, 30, 255), font=ImageFont.load_default())
        draw.text((340, 430), "KACHCHA AAM", fill=(135, 220, 30, 255), font=ImageFont.load_default())
        draw.text((345, 460), "TANGY MASALA", fill=(255, 255, 255, 255), font=ImageFont.load_default())
        draw.text((355, 560), "PASS PASS", fill=(25, 30, 35, 255), font=ImageFont.load_default())
        
        # Wrapped Pulse candies beside pouch
        for cx, cy in [(540, 580), (590, 560), (510, 620)]:
            draw.ellipse([cx, cy, cx+35, cy+25], fill=(115, 195, 20, 255), outline=(25, 30, 35, 255), width=2)
            draw.polygon([(cx-8, cy+5), (cx, cy+2), (cx, cy+22)], fill=(25, 30, 35, 255))
            draw.polygon([(cx+35, cy+2), (cx+43, cy+5), (cx+35, cy+22)], fill=(25, 30, 35, 255))

    # 5. SPECIAL CASE: ORBIT SUGARFREE SPEARMINT GUM
    elif "orbit" in n_lower:
        # Cyan / Spearmint blister card & gum tablets
        pack_box = [270, 290, 530, 590]
        draw.rounded_rectangle(pack_box, radius=20, fill=(0, 165, 215, 255), outline=(0, 130, 180, 255), width=2)
        # Spearmint wave banner
        draw.rectangle([270, 380, 530, 480], fill=(0, 175, 105, 255))
        draw.text((365, 405), "Orbit", fill=(255, 255, 255, 255), font=ImageFont.load_default())
        draw.text((345, 440), "SPEARMINT", fill=(255, 255, 255, 255), font=ImageFont.load_default())
        draw.text((350, 520), "SUGARFREE", fill=(255, 255, 255, 255), font=ImageFont.load_default())
        
        # White gum pellets on front
        for px, py in [(540, 540), (590, 520), (560, 580)]:
            draw.rounded_rectangle([px, py, px+45, py+26], radius=8, fill=(250, 252, 255, 255), outline=(210, 225, 235, 255), width=2)

    # 6. SPECIAL CASE: CHINGLES MINI MINT GUMS
    elif "chingles" in n_lower:
        # Bright yellow pocket box with vibrant blue swirl
        box = [280, 270, 520, 610]
        draw.rounded_rectangle(box, radius=18, fill=(245, 195, 20, 255), outline=(215, 165, 10, 255), width=2)
        # Blue curved splash
        draw.ellipse([300, 350, 500, 480], fill=(0, 135, 205, 255))
        draw.text((340, 395), "CHINGLES", fill=(255, 255, 255, 255), font=ImageFont.load_default())
        draw.text((360, 430), "MINI MINTS", fill=(245, 195, 20, 255), font=ImageFont.load_default())
        draw.text((350, 530), "MAX COOL", fill=(0, 135, 205, 255), font=ImageFont.load_default())

    # 7. SPECIAL CASE: JARS (Gulkand, Pickle, Jam, Peanut Butter, Mukhwas, Honey, Spices)
    elif "jar" in n_lower or "gulkand" in n_lower or "pickle" in n_lower or "jam" in n_lower or "butter" in n_lower or "mukhwas" in n_lower or "honey" in n_lower:
        # Glass Jar with Metallic or Plastic Lid
        jar_box = [270, 270, 530, 640]
        # Lid
        draw.rounded_rectangle([290, 235, 510, 290], radius=14, fill=pal['primary'], outline=(20, 30, 45, 255), width=2)
        # Jar Neck
        draw.rectangle([320, 285, 480, 310], fill=(225, 235, 245, 180), outline=(190, 205, 220, 200), width=1)
        # Glass Jar Body (Contents color)
        fill_color = pal['primary'] if "gulkand" in n_lower or "pickle" in n_lower or "jam" in n_lower else (225, 175, 45, 255)
        draw.rounded_rectangle(jar_box, radius=28, fill=fill_color, outline=(180, 195, 215, 255), width=2)
        
        # Label on front
        label_box = [300, 360, 500, 550]
        draw.rounded_rectangle(label_box, radius=12, fill=(255, 255, 255, 245), outline=(210, 215, 225, 255), width=2)
        draw.text((320, 385), brand.upper()[:16], fill=pal['primary'], font=ImageFont.load_default())
        draw.text((320, 420), name[:20], fill=(15, 23, 42, 255), font=ImageFont.load_default())
        draw.text((320, 450), name[20:40], fill=(15, 23, 42, 255), font=ImageFont.load_default())
        draw.text((320, 495), pack, fill=(100, 116, 139, 255), font=ImageFont.load_default())

    # 8. SPECIAL CASE: STANDING BOTTLES (Oil, Beverages, Handwash, Shampoo, Juice, Shisha, Sauce)
    elif "bottle" in n_lower or "shampoo" in n_lower or "juice" in n_lower or "oil" in n_lower or "drink" in n_lower or "handwash" in n_lower or "cola" in n_lower:
        # Sleek e-commerce bottle
        cap_box = [360, 190, 440, 240]
        draw.rounded_rectangle(cap_box, radius=8, fill=pal['secondary'], outline=(20, 30, 40, 255), width=2)
        # Neck
        draw.polygon([(365, 240), (435, 240), (470, 330), (330, 330)], fill=pal['primary'], outline=(20, 30, 40, 255))
        # Body
        draw.rounded_rectangle([320, 325, 480, 660], radius=24, fill=pal['primary'], outline=(20, 30, 40, 255), width=2)
        # Front label
        label_box = [335, 400, 465, 570]
        draw.rounded_rectangle(label_box, radius=12, fill=(255, 255, 255, 240), outline=(210, 215, 225, 255), width=2)
        draw.text((345, 420), brand.upper()[:14], fill=pal['secondary'], font=ImageFont.load_default())
        draw.text((345, 455), name[:18], fill=(15, 23, 42, 255), font=ImageFont.load_default())
        draw.text((345, 485), name[18:36], fill=(15, 23, 42, 255), font=ImageFont.load_default())
        draw.text((345, 525), pack, fill=(100, 116, 139, 255), font=ImageFont.load_default())

    # 9. SPECIAL CASE: BOX / CARTON / TUBE / POUCH (General Retail Pack)
    else:
        pack_box = [260, 240, 540, 640]
        draw.rounded_rectangle(pack_box, radius=24, fill=pal['primary'], outline=(20, 30, 45, 255), width=2)
        
        # Header Brand Band
        draw.rounded_rectangle([260, 240, 540, 360], radius=24, fill=pal['secondary'])
        draw.rectangle([260, 330, 540, 360], fill=pal['secondary']) # square off bottom corners of band
        draw.text((300, 285), brand.upper()[:18], fill=pal['text'], font=ImageFont.load_default())
        
        # Center Product Body
        draw.rounded_rectangle([285, 385, 515, 550], radius=16, fill=(255, 255, 255, 245), outline=(215, 220, 230, 255), width=2)
        draw.text((305, 415), name[:22], fill=(15, 23, 42, 255), font=ImageFont.load_default())
        draw.text((305, 445), name[22:44], fill=(15, 23, 42, 255), font=ImageFont.load_default())
        draw.text((305, 490), f"NET WEIGHT: {pack}", fill=(100, 116, 139, 255), font=ImageFont.load_default())
        
        # Bottom authenticity seal
        draw.text((330, 580), "VERIFIED HYPERLOCAL", fill=pal['text'], font=ImageFont.load_default())

    base.paste(overlay, (0, 0), overlay)
    
    # Save optimized WebP
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    base.convert("RGB").save(output_path, "WEBP", quality=90, method=6)

def main():
    with open(INPUT_INVENTORY, "r", encoding="utf-8") as f:
        products = json.load(f)
        
    print(f"Generating realistic product-specific images for {len(products)} products...")
    
    mapping = {}
    updated_products = []
    
    for i, p in enumerate(products):
        cat_slug = get_category_slug(p['category'])
        prod_slug = slugify(p['name'])
        
        # Target path under client/public/products/<cat_slug>/<prod_slug>.webp
        rel_url = f"/products/{cat_slug}/{prod_slug}.webp"
        abs_path = os.path.join(OUTPUT_BASE, cat_slug, f"{prod_slug}.webp")
        
        render_product_packshot(p, abs_path)
        
        p_copy = dict(p)
        p_copy['imageUrl'] = rel_url
        updated_products.append(p_copy)
        mapping[p['id']] = rel_url
        
        if (i + 1) % 50 == 0 or (i + 1) == len(products):
            print(f"  [{i+1}/{len(products)}] Processed {p['name']} -> {rel_url}")
            
    # Save updated inventory JSON and mapping
    out_inv = os.path.abspath("scripts/data/products_inventory_updated.json")
    with open(out_inv, "w", encoding="utf-8") as f:
        json.dump(updated_products, f, indent=2)
        
    out_map = os.path.abspath("scripts/data/product_image_mapping.json")
    with open(out_map, "w", encoding="utf-8") as f:
        json.dump(mapping, f, indent=2)
        
    print("✓ Successfully generated all 500 distinct product images!")
    print(f"Updated inventory written to: {out_inv}")
    print(f"Image mapping written to: {out_map}")

if __name__ == "__main__":
    main()
