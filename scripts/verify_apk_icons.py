import zipfile
import os
import sys
from PIL import Image

ARTIFACT_DIR = r"C:\Users\Ayush\.gemini\antigravity\brain\16181c86-8929-4042-9db6-72d5e4908b5b"
DIST_DIR = r"d:\ANtigravity\Local Supply app\dist-apks"

APKS = [
    {
        "name": "EveryBazaar-Customer.apk",
        "label": "EveryBazaar Customer",
        "key": "customer",
        "expected_bg": "#0B1F3B",
    },
    {
        "name": "EveryBazaar-Seller.apk",
        "label": "EveryBazaar Seller",
        "key": "seller",
        "expected_bg": "#0B1F3B",
    },
    {
        "name": "EveryBazaar-Delivery-Partner.apk",
        "label": "EveryBazaar Delivery Partner",
        "key": "delivery_partner",
        "expected_bg": "#0B1F3B",
    },
    {
        "name": "EveryBazaar-Wholesaler.apk",
        "label": "EveryBazaar Wholesaler",
        "key": "wholesaler",
        "expected_bg": "#0B1F3B",
    },
]

print("=== VERIFYING COMPILED APK LAUNCHER ASSETS ===")

results = []

for apk_info in APKS:
    apk_path = os.path.join(DIST_DIR, apk_info["name"])
    if not os.path.exists(apk_path):
        print(f"ERROR: {apk_path} not found!")
        continue
    
    file_size_mb = os.path.getsize(apk_path) / (1024 * 1024)
    print(f"\nScanning {apk_info['name']} ({file_size_mb:.2f} MB)...")
    
    with zipfile.ZipFile(apk_path, 'r') as z:
        file_list = z.namelist()
        
        # Check for any old legacy vector files
        forbidden = ['ic_launcher_delivery_foreground', 'vector_el', 'old_icon']
        found_forbidden = [f for f in file_list if any(bad in f.lower() for bad in forbidden)]
        if found_forbidden:
            print(f"  WARNING: Found forbidden/legacy assets: {found_forbidden}")
        else:
            print("  [PASS] No legacy/obsolete vector assets found.")
            
        # Find launcher resources
        launcher_files = [f for f in file_list if 'ic_launcher' in f]
        print(f"  Found {len(launcher_files)} launcher resource files:")
        for lf in sorted(launcher_files):
            print(f"    - {lf}")
            
        # Extract xxxhdpi launcher icons
        extracted_icons = {}
        for density in ['xxxhdpi', 'xxhdpi', 'xhdpi']:
            for icon_type in ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']:
                matching = [f for f in launcher_files if density in f and f.endswith(icon_type)]
                if matching and icon_type not in extracted_icons:
                    extracted_path = os.path.join(ARTIFACT_DIR, f"apk_{apk_info['key']}_{density}_{icon_type}")
                    with open(extracted_path, 'wb') as f_out:
                        f_out.write(z.read(matching[0]))
                    extracted_icons[icon_type] = extracted_path
                    img = Image.open(extracted_path)
                    print(f"  [EXTRACTED] {density} {icon_type}: {img.size} ({img.mode}) -> {extracted_path}")

        # Also extract main xxxhdpi ic_launcher to standardized filename
        main_icon_extracted = os.path.join(ARTIFACT_DIR, f"apk_{apk_info['key']}_icon.png")
        if 'ic_launcher.png' in extracted_icons:
            img = Image.open(extracted_icons['ic_launcher.png'])
            img.save(main_icon_extracted)
            print(f"  [SAVED PRIMARY ICON] -> {main_icon_extracted}")
            
        results.append({
            "apk": apk_info["name"],
            "size_mb": file_size_mb,
            "launcher_count": len(launcher_files),
            "primary_icon": main_icon_extracted,
            "icons": extracted_icons
        })

print("\n=== EXTRACTION COMPLETE ===")
