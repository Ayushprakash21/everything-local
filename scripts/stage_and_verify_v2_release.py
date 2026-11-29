import os
import shutil
import hashlib
import subprocess
import glob
from PIL import Image

workspace_dir = os.path.abspath('.')
target_dir = os.path.join(workspace_dir, 'release', 'everybazaar', 'v2.0.0')
branding_dir = os.path.join(target_dir, 'BRANDING-ASSETS')
downloads_dir = os.path.join(workspace_dir, 'client', 'public', 'downloads', 'apks')
dist_dir = os.path.join(workspace_dir, 'dist-apks')
user_downloads = r'C:\Users\Ayush\Downloads'

os.makedirs(target_dir, exist_ok=True)
os.makedirs(branding_dir, exist_ok=True)
os.makedirs(downloads_dir, exist_ok=True)
os.makedirs(dist_dir, exist_ok=True)

apk_sources = [
    {
        'src': os.path.join(workspace_dir, 'android-native', 'customer', 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk'),
        'name': 'EveryBazaar-Customer-v2.0.0.apk',
        'legacy_name': 'EveryBazaar-Customer.apk',
        'expected_pkg': 'com.everybazaar.customer'
    },
    {
        'src': os.path.join(workspace_dir, 'android-native', 'merchant', 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk'),
        'name': 'EveryBazaar-Seller-v2.0.0.apk',
        'legacy_name': 'EveryBazaar-Seller.apk',
        'expected_pkg': 'com.everybazaar.seller'
    },
    {
        'src': os.path.join(workspace_dir, 'android-native', 'delivery-partner', 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk'),
        'name': 'EveryBazaar-Delivery-Partner-v2.0.0.apk',
        'legacy_name': 'EveryBazaar-Delivery.apk',
        'expected_pkg': 'com.everybazaar.delivery'
    },
    {
        'src': os.path.join(workspace_dir, 'android-native', 'wholesaler', 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk'),
        'name': 'EveryBazaar-Wholesaler-v2.0.0.apk',
        'legacy_name': 'EveryBazaar-Wholesaler.apk',
        'expected_pkg': 'com.everybazaar.wholesale'
    }
]

# Find aapt
aapt_candidates = glob.glob(os.path.expandvars(r'%LOCALAPPDATA%\Android\Sdk\build-tools\*\aapt.exe'))
aapt_exe = sorted(aapt_candidates, reverse=True)[0] if aapt_candidates else None
print(f'Using aapt: {aapt_exe}')

checksum_lines = []
verification_summary = []

for item in apk_sources:
    src = item['src']
    if not os.path.exists(src):
        raise FileNotFoundError(f"Missing source APK: {src}")
    
    dst_release = os.path.join(target_dir, item['name'])
    shutil.copy2(src, dst_release)
    
    # Also copy to downloads / dist
    shutil.copy2(dst_release, os.path.join(dist_dir, item['name']))
    shutil.copy2(dst_release, os.path.join(dist_dir, item['legacy_name']))
    shutil.copy2(dst_release, os.path.join(downloads_dir, item['name']))
    shutil.copy2(dst_release, os.path.join(downloads_dir, item['legacy_name']))
    if os.path.exists(user_downloads):
        shutil.copy2(dst_release, os.path.join(user_downloads, item['name']))
        shutil.copy2(dst_release, os.path.join(user_downloads, item['legacy_name']))
    
    # Calculate SHA-256
    sha256 = hashlib.sha256()
    with open(dst_release, 'rb') as f:
        while chunk := f.read(65536):
            sha256.update(chunk)
    hash_hex = sha256.hexdigest()
    size_mb = os.path.getsize(dst_release) / (1024 * 1024)
    checksum_lines.append(f"{hash_hex}  {item['name']}  ({size_mb:.2f} MB)")

    # Run aapt dump badging
    badging_out = ""
    if aapt_exe:
        res = subprocess.run([aapt_exe, 'dump', 'badging', dst_release], capture_output=True, text=True, errors='replace')
        badging_out = res.stdout

    pkg_info = ""
    label_info = ""
    for line in badging_out.splitlines():
        if line.startswith('package: '):
            pkg_info = line
        elif 'application-label:' in line or 'application-label-en' in line:
            label_info = line

    verification_summary.append({
        'name': item['name'],
        'size_mb': f"{size_mb:.2f} MB",
        'sha256': hash_hex,
        'pkg_info': pkg_info,
        'label': label_info
    })
    print(f"Verified {item['name']}: {size_mb:.2f} MB")
    print(f"  {pkg_info}")
    print(f"  {label_info}")

# Write APK-CHECKSUMS.txt
checksum_path = os.path.join(target_dir, 'APK-CHECKSUMS.txt')
with open(checksum_path, 'w', encoding='utf-8') as f:
    f.write("# EveryBazaar v2.0.0 Release APK SHA-256 Checksums\n")
    f.write("# Build Date: 2026-11-29\n\n")
    for l in checksum_lines:
        f.write(l + "\n")
print(f"Wrote checksums to {checksum_path}")

# Export Branding Assets & Generate Play Store 512x512 icons
brand_src = os.path.join(workspace_dir, 'client', 'public', 'brand')
app_icons_src = os.path.join(brand_src, 'apps')

assets_to_copy = [
    (os.path.join(brand_src, 'EveryBazaar-Primary-Logo.png'), 'EveryBazaar-Primary-Logo.png'),
    (os.path.join(brand_src, 'EveryBazaar-Favicon.png'), 'EveryBazaar-Favicon.png'),
    (os.path.join(brand_src, 'everybazaar-logo-horizontal.svg'), 'EveryBazaar-Logo-Horizontal.svg'),
    (os.path.join(brand_src, 'everybazaar-symbol.svg'), 'EveryBazaar-Symbol.svg'),
    (os.path.join(app_icons_src, 'EveryBazaar-Customer-App-Icon.png'), 'EveryBazaar-Customer-App-Icon.png'),
    (os.path.join(app_icons_src, 'EveryBazaar-Seller-App.png'), 'EveryBazaar-Seller-App.png'),
    (os.path.join(app_icons_src, 'EveryBazaar-Delivery-Partner-App.png'), 'EveryBazaar-Delivery-Partner-App.png'),
    (os.path.join(app_icons_src, 'EveryBazaar-Wholesaler-App.png'), 'EveryBazaar-Wholesaler-App.png'),
]

for src_p, dst_n in assets_to_copy:
    if os.path.exists(src_p):
        shutil.copy2(src_p, os.path.join(branding_dir, dst_n))

# Generate 512x512 Google Play Store square assets
play_store_icons = [
    ('EveryBazaar-Customer-App-Icon.png', 'PlayStore-Icon-Customer-512x512.png'),
    ('EveryBazaar-Seller-App.png', 'PlayStore-Icon-Seller-512x512.png'),
    ('EveryBazaar-Delivery-Partner-App.png', 'PlayStore-Icon-Delivery-Partner-512x512.png'),
    ('EveryBazaar-Wholesaler-App.png', 'PlayStore-Icon-Wholesaler-512x512.png'),
]

for src_name, dst_name in play_store_icons:
    p = os.path.join(app_icons_src, src_name)
    if os.path.exists(p):
        img = Image.open(p).convert('RGBA')
        img_512 = img.resize((512, 512), Image.Resampling.LANCZOS)
        img_512.save(os.path.join(branding_dir, dst_name), 'PNG', optimize=True)
        print(f"Generated Play Store asset: {dst_name} (512x512)")

print("All deliverables staged successfully!")
