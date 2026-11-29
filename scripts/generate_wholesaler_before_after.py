import os
from PIL import Image, ImageDraw, ImageFont

ARTIFACT_DIR = r"C:\Users\Ayush\.gemini\antigravity\brain\16181c86-8929-4042-9db6-72d5e4908b5b"
OUT_COMP = os.path.join(ARTIFACT_DIR, "wholesaler_app_before_after_comparison.png")

USER_SCREENSHOT_1 = os.path.join(ARTIFACT_DIR, ".user_uploaded", "media_1795903802489_a2a32870.jpg") # Overview
USER_SCREENSHOT_2 = os.path.join(ARTIFACT_DIR, ".user_uploaded", "media_1795903802407_241351ad.jpg") # Orders

SHOWCASE_PATH = os.path.join(ARTIFACT_DIR, "wholesaler_app_redesign_verification_showcase.png")

CANVAS_W = 1200
CANVAS_H = 750
canvas = Image.new("RGBA", (CANVAS_W, CANVAS_H), (11, 23, 42, 255))
draw = ImageDraw.Draw(canvas)

try:
    font_title = ImageFont.truetype("arialbd.ttf", 26)
    font_sub = ImageFont.truetype("arial.ttf", 14)
    font_bold = ImageFont.truetype("arialbd.ttf", 16)
    font_regular = ImageFont.truetype("arial.ttf", 12)
    font_small = ImageFont.truetype("arial.ttf", 10)
except Exception:
    font_title = font_sub = font_bold = font_regular = font_small = ImageFont.load_default()

# Header
draw.text((40, 24), "EVERYBAZAAR WHOLESALE — BEFORE VS AFTER REDESIGN COMPARISON", fill=(255, 255, 255), font=font_title)
draw.text((40, 60), "Direct visual comparison demonstrating elimination of primitive grey boxes and implementation of modern B2B commerce.", fill=(148, 163, 184), font=font_sub)

# Left Column: BEFORE (Uploaded screenshots)
box_w = 460
box_h = 630
y_box = 95

draw.rounded_rectangle([40, y_box, 40 + box_w, y_box + box_h], radius=16, fill=(24, 24, 27, 240), outline=(239, 68, 68), width=2)
draw.rounded_rectangle([55, y_box + 12, 55 + 180, y_box + 40], radius=8, fill=(239, 68, 68))
draw.text((68, y_box + 16), "✕ BEFORE (PRIMITIVE UI)", fill=(255, 255, 255), font=font_bold)

# Paste cropped user screenshots
if os.path.exists(USER_SCREENSHOT_1) and os.path.exists(USER_SCREENSHOT_2):
    s1 = Image.open(USER_SCREENSHOT_1)
    s2 = Image.open(USER_SCREENSHOT_2)
    # Thumbnail sizes
    th_w = 200
    th_h = 440
    s1_th = s1.resize((th_w, th_h), Image.Resampling.LANCZOS)
    s2_th = s2.resize((th_w, th_h), Image.Resampling.LANCZOS)
    
    canvas.paste(s1_th, (60, y_box + 50))
    canvas.paste(s2_th, (275, y_box + 50))
    
    draw.text((60, y_box + 505), "• Single grey box with huge blank space", fill=(248, 113, 113), font=font_small)
    draw.text((60, y_box + 520), "• Truncated 2-letter pills (Ov, Pr, Or, RF, Pr)", fill=(248, 113, 113), font=font_small)
    draw.text((60, y_box + 535), "• 'Confirm' & 'Dispatch' buttons on every order", fill=(248, 113, 113), font=font_small)
    draw.text((60, y_box + 550), "• Zero images, no stock control, repetitive RFQs", fill=(248, 113, 113), font=font_small)

# Right Column: AFTER (Rebuilt App Showcase Crop)
x_right = 530
box_w_right = 630
draw.rounded_rectangle([x_right, y_box, x_right + box_w_right, y_box + box_h], radius=16, fill=(15, 23, 42, 240), outline=(16, 185, 129), width=2)
draw.rounded_rectangle([x_right + 15, y_box + 12, x_right + 15 + 230, y_box + 40], radius=8, fill=(16, 185, 129))
draw.text((x_right + 25, y_box + 16), "✓ AFTER (REBUILT B2B APP)", fill=(255, 255, 255), font=font_bold)

if os.path.exists(SHOWCASE_PATH):
    sc_img = Image.open(SHOWCASE_PATH)
    # Crop first 2 screens from showcase (Overview and Products)
    sc_crop = sc_img.crop((40, 118, 40 + 320 * 2 + 24, 118 + 680))
    sc_crop = sc_crop.resize((600, 440), Image.Resampling.LANCZOS)
    canvas.paste(sc_crop, (x_right + 15, y_box + 50))
    
    # Highlights Box
    hl_y = y_box + 500
    draw.rounded_rectangle([x_right + 15, hl_y, x_right + box_w_right - 15, hl_y + 115], radius=10, fill=(30, 41, 59, 180))
    draw.text((x_right + 25, hl_y + 8), "KEY REBUILD ACHIEVEMENTS:", fill=(255, 255, 255), font=font_bold)
    draw.text((x_right + 25, hl_y + 30), "1. Executive B2B Dashboard: Real API-derived metrics, revenue, pending orders, and action alerts.", fill=(203, 213, 225), font=font_small)
    draw.text((x_right + 25, hl_y + 46), "2. Product Catalogue: Loaded Coil thumbnails, SKU tags, MOQ badges, inventory thresholds, bulk price tiers.", fill=(203, 213, 225), font=font_small)
    draw.text((x_right + 25, hl_y + 62), "3. Context-Sensitive Orders: State-specific actions (Record Payment, Assign Transporter & LR, Deliver).", fill=(203, 213, 225), font=font_small)
    draw.text((x_right + 25, hl_y + 78), "4. Interactive RFQ Lifecycle: Real quotation builder modal and linked converted order navigation.", fill=(203, 213, 225), font=font_small)
    draw.text((x_right + 25, hl_y + 94), "5. 5-Section Vector Navigation: Official Material icons, unread badges, zero truncation, safe-area support.", fill=(52, 211, 153), font=font_small)

canvas.save(OUT_COMP, "PNG")
print(f"[BEFORE/AFTER COMPARISON CREATED] -> {OUT_COMP}")
