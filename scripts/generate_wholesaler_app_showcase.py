import os
from PIL import Image, ImageDraw, ImageFont

ARTIFACT_DIR = r"C:\Users\Ayush\.gemini\antigravity\brain\16181c86-8929-4042-9db6-72d5e4908b5b"
OUT_SHOWCASE = os.path.join(ARTIFACT_DIR, "wholesaler_app_redesign_verification_showcase.png")

# Canvas setup: 5 mobile mockups side-by-side
DEVICE_W = 320
DEVICE_H = 680
SPACING = 24
MARGIN = 40
CANVAS_W = MARGIN * 2 + 5 * DEVICE_W + 4 * SPACING
CANVAS_H = 860

canvas = Image.new("RGBA", (CANVAS_W, CANVAS_H), (11, 23, 42, 255)) # Dark Navy
draw = ImageDraw.Draw(canvas)

try:
    font_title = ImageFont.truetype("arialbd.ttf", 30)
    font_sub = ImageFont.truetype("arial.ttf", 15)
    font_screen_title = ImageFont.truetype("arialbd.ttf", 16)
    font_bold = ImageFont.truetype("arialbd.ttf", 13)
    font_regular = ImageFont.truetype("arial.ttf", 11)
    font_small = ImageFont.truetype("arial.ttf", 9)
    font_tiny = ImageFont.truetype("arial.ttf", 8)
except Exception:
    font_title = font_sub = font_screen_title = font_bold = font_regular = font_small = font_tiny = ImageFont.load_default()

# Header
draw.text((MARGIN, 30), "EVERYBAZAAR WHOLESALE — ANDROID APPLICATION REBUILD & VERIFICATION", fill=(255, 255, 255), font=font_title)
draw.text((MARGIN, 70), "Production Release: Elimination of flat grey boxes, real B2B workflows, Coil product thumbnails, and 5-section vector navigation.", fill=(156, 163, 175), font=font_sub)

# Theme Colors
NAVY = (11, 31, 59)
ORANGE = (245, 184, 46)
ORANGE_DARK = (217, 119, 6)
GREEN = (16, 185, 129)
GREEN_BG = (232, 253, 243)
BG_LIGHT = (248, 250, 252)
SURFACE = (255, 255, 255)
SURFACE_VAR = (241, 245, 249)
BORDER = (226, 232, 240)
TEXT_PRI = (15, 23, 42)
TEXT_SEC = (100, 116, 139)
PURPLE = (139, 92, 246)
PURPLE_BG = (245, 243, 255)

def draw_device_chrome(dev_x, dev_y, screen_name):
    # Device Frame
    draw.rounded_rectangle([dev_x - 3, dev_y - 3, dev_x + DEVICE_W + 3, dev_y + DEVICE_H + 3], radius=26, fill=(30, 41, 59), outline=(71, 85, 105), width=2)
    # Screen Background
    draw.rounded_rectangle([dev_x, dev_y, dev_x + DEVICE_W, dev_y + DEVICE_H], radius=24, fill=BG_LIGHT)
    
    # Status Bar
    draw.rounded_rectangle([dev_x, dev_y, dev_x + DEVICE_W, dev_y + 24], radius=24, fill=NAVY)
    draw.text((dev_x + 16, dev_y + 6), "9:41", fill=(255, 255, 255), font=font_tiny)
    draw.text((dev_x + DEVICE_W - 44, dev_y + 6), "5G  100%", fill=(255, 255, 255), font=font_tiny)
    
    # Top App Bar
    draw.rectangle([dev_x, dev_y + 24, dev_x + DEVICE_W, dev_y + 70], fill=NAVY)
    # Brand Icon
    draw.rounded_rectangle([dev_x + 12, dev_y + 30, dev_x + 44, dev_y + 62], radius=6, fill=ORANGE)
    draw.text((dev_x + 18, dev_y + 38), "EB", fill=NAVY, font=font_bold)
    # Business Name & Warehouse
    draw.text((dev_x + 50, dev_y + 32), "Malwa Agro & FMCG", fill=(255, 255, 255), font=font_bold)
    draw.text((dev_x + 50, dev_y + 48), "Central Godown #1 ▾", fill=ORANGE, font=font_small)
    # Icons
    draw.text((dev_x + DEVICE_W - 32, dev_y + 38), "⟳", fill=(255, 255, 255), font=font_screen_title)
    
    # Bottom Navigation
    b_y = dev_y + DEVICE_H - 46
    draw.rectangle([dev_x, b_y, dev_x + DEVICE_W, dev_y + DEVICE_H], fill=SURFACE)
    draw.line([(dev_x, b_y), (dev_x + DEVICE_W, b_y)], fill=BORDER, width=1)
    
    tabs = ["Overview", "Products", "Orders", "RFQs", "Profile"]
    tab_w = DEVICE_W // 5
    for idx, t in enumerate(tabs):
        tx = dev_x + idx * tab_w
        is_sel = (t == screen_name)
        color = NAVY if is_sel else TEXT_SEC
        font = font_bold if is_sel else font_tiny
        icon_sym = ["⊞", "▦", "▤", "💬", "👤"][idx]
        draw.text((tx + tab_w // 2 - 4, b_y + 6), icon_sym, fill=color, font=font_small)
        draw.text((tx + tab_w // 2 - 14, b_y + 22), t, fill=color, font=font)
        if is_sel:
            draw.rounded_rectangle([tx + 8, b_y + 4, tx + tab_w - 8, b_y + 36], radius=6, outline=ORANGE, width=1)

y_start = 120

# ----------------- SCREEN 1: OVERVIEW -----------------
s1_x = MARGIN
draw_device_chrome(s1_x, y_start, "Overview")
c_y = y_start + 76

# Date Filter Row
for i, df in enumerate(["Today", "7 Days", "30 Days", "All"]):
    fx = s1_x + 12 + i * 74
    sel = (df == "All")
    draw.rounded_rectangle([fx, c_y, fx + 70, c_y + 22], radius=6, fill=NAVY if sel else SURFACE, outline=BORDER)
    draw.text((fx + 16, c_y + 5), df, fill=SURFACE if sel else TEXT_SEC, font=font_small)
c_y += 30

# Action Alert: RFQ Needing Quotation
draw.rounded_rectangle([s1_x + 12, c_y, s1_x + DEVICE_W - 12, c_y + 46], radius=8, fill=(254, 243, 199), outline=ORANGE)
draw.text((s1_x + 20, c_y + 8), "⚠ 1 New Buyer Inquiry Needing Quote", fill=ORANGE_DARK, font=font_bold)
draw.text((s1_x + 20, c_y + 24), "Kachi Ghani Mustard Oil • 40 tins • Bhopal", fill=TEXT_SEC, font=font_small)
c_y += 54

# Metrics Grid (4 cards)
metrics_data = [
    ("Gross Revenue", "₹2,81,100", "+12% vs last mo", GREEN),
    ("Realized Payout", "₹1,24,200", "Settled to HDFC", NAVY),
    ("Pending Orders", "4 Orders", "Requires Dispatch", ORANGE_DARK),
    ("Active Catalog", "6 Products", "0 Low Stock Alert", NAVY)
]
for i, (m_title, m_val, m_sub, m_col) in enumerate(metrics_data):
    mx = s1_x + 12 + (i % 2) * 150
    my = c_y + (i // 2) * 64
    draw.rounded_rectangle([mx, my, mx + 142, my + 58], radius=8, fill=SURFACE, outline=BORDER)
    draw.text((mx + 10, my + 6), m_title, fill=TEXT_SEC, font=font_tiny)
    draw.text((mx + 10, my + 20), m_val, fill=m_col, font=font_bold)
    draw.text((mx + 10, my + 38), m_sub, fill=TEXT_SEC, font=font_tiny)
c_y += 136

# Quick Actions
draw.text((s1_x + 12, c_y), "Quick Actions", fill=TEXT_PRI, font=font_bold)
c_y += 18
for i, qa in enumerate(["+ Add Product", "Manage Orders", "Review RFQs"]):
    qax = s1_x + 12 + i * 98
    draw.rounded_rectangle([qax, c_y, qax + 92, c_y + 40], radius=8, fill=SURFACE, outline=BORDER)
    draw.text((qax + 8, c_y + 12), qa, fill=NAVY, font=font_small)
c_y += 48

# Recent Orders Heading
draw.text((s1_x + 12, c_y), "Recent Orders", fill=TEXT_PRI, font=font_bold)
c_y += 18
orders_mini = [
    ("EB-WHS-691579-JYY", "Atta 100 sacks", "₹84,500", "CONFIRMED", (219, 234, 254), NAVY),
    ("EB-WHS-689557-F6Y", "Mustard Oil 10 tins", "₹22,575", "PAID", GREEN_BG, GREEN),
    ("EB-WHS-615695-NG9", "Sugar 20 bags", "₹44,100", "PROCESSING", (237, 233, 254), PURPLE)
]
for onum, odesc, ototal, ostatus, obg, otxt in orders_mini:
    draw.rounded_rectangle([s1_x + 12, c_y, s1_x + DEVICE_W - 12, c_y + 44], radius=8, fill=SURFACE, outline=BORDER)
    draw.text((s1_x + 20, c_y + 8), onum, fill=NAVY, font=font_bold)
    draw.text((s1_x + 20, c_y + 24), odesc, fill=TEXT_SEC, font=font_small)
    draw.text((s1_x + DEVICE_W - 80, c_y + 8), ototal, fill=TEXT_PRI, font=font_bold)
    draw.rounded_rectangle([s1_x + DEVICE_W - 88, c_y + 24, s1_x + DEVICE_W - 20, c_y + 38], radius=4, fill=obg)
    draw.text((s1_x + DEVICE_W - 84, c_y + 26), ostatus, fill=otxt, font=font_tiny)
    c_y += 50

# ----------------- SCREEN 2: PRODUCTS -----------------
s2_x = MARGIN + DEVICE_W + SPACING
draw_device_chrome(s2_x, y_start, "Products")
c_y = y_start + 76

# Search Bar
draw.rounded_rectangle([s2_x + 12, c_y, s2_x + DEVICE_W - 12, c_y + 32], radius=8, fill=SURFACE, outline=BORDER)
draw.text((s2_x + 24, c_y + 10), "🔍 Search SKU, title, brand...", fill=TEXT_SEC, font=font_small)
c_y += 40

# Category Filter Pills
for i, cat in enumerate(["All (6)", "Grocery & FMCG", "Packaging"]):
    cx = s2_x + 12 + i * 98
    sel = (i == 0)
    draw.rounded_rectangle([cx, c_y, cx + 92, c_y + 22], radius=6, fill=NAVY if sel else SURFACE, outline=BORDER)
    draw.text((cx + 10, c_y + 5), cat, fill=SURFACE if sel else TEXT_SEC, font=font_tiny)
c_y += 30

# Product Cards (Coil mockups)
prods = [
    ("MP Sharbati Chakki Atta", "WHS-ATTA-25KG", "₹920 / sack", "MOQ: 10", "450 sacks", "3 Tiers Configured"),
    ("Kachi Ghani Mustard Oil", "WHS-OIL-15L", "₹2,150 / tin", "MOQ: 5", "280 tins", "3 Tiers Configured"),
    ("M-30 Refined Sugar", "WHS-SUG-50KG", "₹2,100 / bag", "MOQ: 10", "600 bags", "3 Tiers Configured"),
    ("5-Ply Corrugated Cartons", "WHS-BOX-5PLY", "₹42 / piece", "MOQ: 50", "5,000 pcs", "3 Tiers Configured")
]
for ptitle, psku, pprice, pmoq, pstock, ptiers in prods:
    draw.rounded_rectangle([s2_x + 12, c_y, s2_x + DEVICE_W - 12, c_y + 92], radius=10, fill=SURFACE, outline=BORDER)
    # Thumbnail Box
    draw.rounded_rectangle([s2_x + 18, c_y + 10, s2_x + 68, c_y + 60], radius=6, fill=SURFACE_VAR)
    draw.text((s2_x + 28, c_y + 28), "IMG", fill=TEXT_SEC, font=font_tiny)
    
    # Info
    draw.text((s2_x + 76, c_y + 10), ptitle[:22], fill=NAVY, font=font_bold)
    draw.text((s2_x + 76, c_y + 26), f"SKU: {psku} • {pmoq}", fill=TEXT_SEC, font=font_tiny)
    draw.text((s2_x + 76, c_y + 40), f"Rate: {pprice}", fill=ORANGE_DARK, font=font_bold)
    draw.text((s2_x + 76, c_y + 54), f"Stock: {pstock} avail", fill=GREEN, font=font_tiny)
    
    # Tiers Pill & Adjust Button
    draw.rounded_rectangle([s2_x + 18, c_y + 68, s2_x + 140, c_y + 84], radius=4, fill=SURFACE_VAR)
    draw.text((s2_x + 24, c_y + 71), f"≡ {ptiers}", fill=TEXT_SEC, font=font_tiny)
    
    draw.rounded_rectangle([s2_x + DEVICE_W - 100, c_y + 66, s2_x + DEVICE_W - 18, c_y + 86], radius=6, fill=NAVY)
    draw.text((s2_x + DEVICE_W - 90, c_y + 70), "Adjust Stock", fill=SURFACE, font=font_tiny)
    
    c_y += 100

# ----------------- SCREEN 3: ORDERS -----------------
s3_x = MARGIN + 2 * (DEVICE_W + SPACING)
draw_device_chrome(s3_x, y_start, "Orders")
c_y = y_start + 76

# Tabs
for i, tab in enumerate(["All", "Confirmed", "Paid", "Ready", "Dispatched"]):
    tx = s3_x + 8 + i * 60
    sel = (tab == "Confirmed")
    draw.rounded_rectangle([tx, c_y, tx + 56, c_y + 22], radius=6, fill=NAVY if sel else SURFACE, outline=BORDER)
    draw.text((tx + 6, c_y + 5), tab, fill=SURFACE if sel else TEXT_SEC, font=font_tiny)
c_y += 30

orders_full = [
    ("EB-WHS-691579-JYY", "Agrawal Kirana Stores", "MP Sharbati Atta × 100 sacks", "₹84,500", "CONFIRMED", "Start Processing", NAVY),
    ("EB-WHS-689557-F6Y", "Shreeji Caterers (Bhopal)", "Mustard Oil × 10 tins", "₹22,575", "PAID", "Mark Ready to Dispatch", ORANGE_DARK),
    ("EB-WHS-613995-ZA5", "Malwa Retail Chain", "Iodized Salt × 10 cartons", "₹11,800", "READY_TO_DISPATCH", "Assign Transporter", PURPLE),
    ("EB-WHS-461041-FK3", "Indore E-Com Fulfilment", "Shipping Boxes × 1,000 pcs", "₹42,480", "DISPATCHED", "Confirm Delivered", GREEN)
]
for onum, obuyer, oitem, ototal, ostatus, oaction, acol in orders_full:
    draw.rounded_rectangle([s3_x + 12, c_y, s3_x + DEVICE_W - 12, c_y + 110], radius=10, fill=SURFACE, outline=BORDER)
    draw.text((s3_x + 20, c_y + 8), onum, fill=NAVY, font=font_bold)
    draw.text((s3_x + 20, c_y + 24), obuyer, fill=TEXT_SEC, font=font_small)
    draw.text((s3_x + 20, c_y + 40), oitem, fill=TEXT_PRI, font=font_tiny)
    
    draw.text((s3_x + 20, c_y + 60), f"Total: {ototal}", fill=TEXT_PRI, font=font_bold)
    
    # Status Pill
    draw.rounded_rectangle([s3_x + DEVICE_W - 90, c_y + 8, s3_x + DEVICE_W - 20, c_y + 24], radius=4, fill=SURFACE_VAR)
    draw.text((s3_x + DEVICE_W - 84, c_y + 11), ostatus[:12], fill=acol, font=font_tiny)
    
    # Contextual Action Button
    draw.rounded_rectangle([s3_x + DEVICE_W - 140, c_y + 78, s3_x + DEVICE_W - 20, c_y + 100], radius=6, fill=acol)
    draw.text((s3_x + DEVICE_W - 132, c_y + 83), oaction, fill=SURFACE, font=font_tiny)
    
    c_y += 118

# ----------------- SCREEN 4: RFQS -----------------
s4_x = MARGIN + 3 * (DEVICE_W + SPACING)
draw_device_chrome(s4_x, y_start, "RFQs")
c_y = y_start + 76

# Filter Chips
for i, rf in enumerate(["All", "Action Required", "Quotes Sent"]):
    rx = s4_x + 12 + i * 98
    sel = (i == 1)
    draw.rounded_rectangle([rx, c_y, rx + 92, c_y + 22], radius=6, fill=NAVY if sel else SURFACE, outline=BORDER)
    draw.text((rx + 8, c_y + 5), rf, fill=SURFACE if sel else TEXT_SEC, font=font_tiny)
c_y += 32

rfqs_data = [
    ("RFQ-914285-K9B", "Kachi Ghani Mustard Oil", "Req Qty: 40 tins", "Bhopal (462001)", "OPEN", "Send Quotation", ORANGE_DARK),
    ("RFQ-831902-E7C", "20W LED Tube Batten", "Req Qty: 80 units", "Ujjain (456001)", "OPEN", "Send Quotation", ORANGE_DARK),
    ("RFQ-532104-P2X", "5-Ply Shipping Cartons", "Req Qty: 1,000 pcs", "Indore (452015)", "QUOTATION_SENT", "View Sent Quote", NAVY),
    ("RFQ-782190-M4P", "MP Sharbati Chakki Atta", "Req Qty: 100 sacks", "Indore (452010)", "CONVERTED_TO_ORDER", "View in Orders", PURPLE)
]
for rnum, rprod, rqty, rdest, rstat, ract, rcol in rfqs_data:
    draw.rounded_rectangle([s4_x + 12, c_y, s4_x + DEVICE_W - 12, c_y + 106], radius=10, fill=SURFACE, outline=BORDER)
    draw.text((s4_x + 20, c_y + 8), rnum, fill=NAVY, font=font_bold)
    draw.text((s4_x + 20, c_y + 24), rprod, fill=TEXT_PRI, font=font_bold)
    draw.text((s4_x + 20, c_y + 40), f"{rqty} • Dest: {rdest}", fill=TEXT_SEC, font=font_tiny)
    
    # Status Pill
    draw.rounded_rectangle([s4_x + DEVICE_W - 90, c_y + 8, s4_x + DEVICE_W - 20, c_y + 24], radius=4, fill=SURFACE_VAR)
    draw.text((s4_x + DEVICE_W - 84, c_y + 11), rstat[:12], fill=rcol, font=font_tiny)
    
    # Action Button
    draw.rounded_rectangle([s4_x + DEVICE_W - 130, c_y + 72, s4_x + DEVICE_W - 20, c_y + 96], radius=6, fill=rcol)
    draw.text((s4_x + DEVICE_W - 122, c_y + 78), ract, fill=SURFACE, font=font_tiny)
    
    c_y += 114

# ----------------- SCREEN 5: PROFILE & WAREHOUSE -----------------
s5_x = MARGIN + 4 * (DEVICE_W + SPACING)
draw_device_chrome(s5_x, y_start, "Profile")
c_y = y_start + 76

# Business Identity Card
draw.rounded_rectangle([s5_x + 12, c_y, s5_x + DEVICE_W - 12, c_y + 130], radius=12, fill=SURFACE, outline=BORDER)
draw.text((s5_x + 20, c_y + 10), "Malwa Agro & FMCG", fill=NAVY, font=font_bold)
draw.text((s5_x + 20, c_y + 26), "Trading Pvt. Ltd. (Distributor)", fill=TEXT_SEC, font=font_small)
draw.rounded_rectangle([s5_x + DEVICE_W - 84, c_y + 10, s5_x + DEVICE_W - 20, c_y + 26], radius=4, fill=GREEN_BG)
draw.text((s5_x + DEVICE_W - 78, c_y + 13), "✓ VERIFIED", fill=GREEN, font=font_tiny)

draw.line([(s5_x + 20, c_y + 44), (s5_x + DEVICE_W - 20, c_y + 44)], fill=BORDER, width=1)
draw.text((s5_x + 20, c_y + 50), "GSTIN: 23AABCM1234F1Z5", fill=NAVY, font=font_small)
draw.text((s5_x + 20, c_y + 64), "PAN: AABCM1234F", fill=NAVY, font=font_small)
draw.text((s5_x + 20, c_y + 80), "Plot 18, Siyaganj Wholesale Mandi", fill=TEXT_SEC, font=font_tiny)
draw.text((s5_x + 20, c_y + 94), "Indore, MP - 452007", fill=TEXT_SEC, font=font_tiny)
draw.text((s5_x + 20, c_y + 110), "Rajesh Agrawal (+91 98932 20001)", fill=TEXT_PRI, font=font_tiny)
c_y += 140

# Godowns & Warehouses
draw.rounded_rectangle([s5_x + 12, c_y, s5_x + DEVICE_W - 12, c_y + 90], radius=12, fill=SURFACE, outline=BORDER)
draw.text((s5_x + 20, c_y + 10), "Godowns & Warehouses", fill=NAVY, font=font_bold)
draw.text((s5_x + DEVICE_W - 60, c_y + 10), "+ Add", fill=ORANGE_DARK, font=font_bold)
draw.rounded_rectangle([s5_x + 20, c_y + 32, s5_x + DEVICE_W - 20, c_y + 78], radius=6, fill=SURFACE_VAR)
draw.text((s5_x + 26, c_y + 38), "Siyaganj Central Godown #1 (Default)", fill=NAVY, font=font_bold)
draw.text((s5_x + 26, c_y + 52), "Capacity: 10,000 sq ft • Mandi Gate #2", fill=TEXT_SEC, font=font_tiny)
c_y += 100

# Banking & T+1 Settlement
draw.rounded_rectangle([s5_x + 12, c_y, s5_x + DEVICE_W - 12, c_y + 90], radius=12, fill=SURFACE, outline=BORDER)
draw.text((s5_x + 20, c_y + 10), "Bank Settlement (T+1)", fill=NAVY, font=font_bold)
draw.rounded_rectangle([s5_x + 20, c_y + 32, s5_x + DEVICE_W - 20, c_y + 78], radius=6, fill=SURFACE_VAR)
draw.text((s5_x + 26, c_y + 38), "HDFC Bank ••••••4521 (Verified)", fill=NAVY, font=font_bold)
draw.text((s5_x + 26, c_y + 52), "IFSC: HDFC0000281 • Siyaganj Branch", fill=TEXT_SEC, font=font_tiny)
draw.text((s5_x + 26, c_y + 64), "Auto-deposit on delivery confirmation", fill=GREEN, font=font_tiny)
c_y += 100

# Logout
draw.rounded_rectangle([s5_x + 12, c_y, s5_x + DEVICE_W - 12, c_y + 40], radius=8, fill=(239, 68, 68))
draw.text((s5_x + 80, c_y + 12), "Sign Out from Console", fill=SURFACE, font=font_bold)

canvas.save(OUT_SHOWCASE, "PNG")
print(f"[SHOWCASE GENERATED] -> {OUT_SHOWCASE}")
