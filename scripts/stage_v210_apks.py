import shutil, hashlib, os

apks = [
    ('android-native/customer/app/build/outputs/apk/release/app-release.apk', 'dist-apks/EveryBazaar-Customer-v2.1.0.apk', 'dist-apks/EveryBazaar-Customer.apk', 'CUSTOMER', 'EveryBazaar Customer', 'app-releases/customer/v210-2.1.0.apk'),
    ('android-native/merchant/app/build/outputs/apk/release/app-release.apk', 'dist-apks/EveryBazaar-Seller-v2.1.0.apk', 'dist-apks/EveryBazaar-Seller.apk', 'SELLER', 'EveryBazaar Seller', 'app-releases/seller/v210-2.1.0.apk'),
    ('android-native/delivery-partner/app/build/outputs/apk/release/app-release.apk', 'dist-apks/EveryBazaar-Delivery-Partner-v2.1.0.apk', 'dist-apks/EveryBazaar-Delivery-Partner.apk', 'DELIVERY_PARTNER', 'EveryBazaar Delivery Partner', 'app-releases/delivery_partner/v210-2.1.0.apk'),
    ('android-native/wholesaler/app/build/outputs/apk/release/app-release.apk', 'dist-apks/EveryBazaar-Wholesaler-v2.1.0.apk', 'dist-apks/EveryBazaar-Wholesaler.apk', 'WHOLESALER', 'EveryBazaar Wholesaler', 'app-releases/wholesaler/v210-2.1.0.apk'),
]

sql = ['UPDATE AppRelease SET isLatest = 0 WHERE isLatest = 1;']
for src, vdst, ldst, appType, appName, objKey in apks:
    shutil.copy2(src, vdst)
    shutil.copy2(src, ldst)
    size = os.path.getsize(vdst)
    sha = hashlib.sha256(open(vdst, 'rb').read()).hexdigest()
    print(f'{appType}: size={size}, sha256={sha}')
    rid = f"eb-release-{appType.lower().replace('_', '-')}-v2-1-0"
    notes = "v2.1.0 release: Synced with latest EveryBazaar platform, unified checkout, verified catalogue imagery, and production APIs."
    sql.append(
        f"INSERT OR REPLACE INTO AppRelease (id, appType, appName, versionName, versionCode, releaseNotes, objectKey, fileSizeBytes, sha256Checksum, minAndroidVersion, status, isLatest, visibility, downloadCount, publishedAt, uploadedBy, createdAt, updatedAt) "
        f"VALUES ('{rid}', '{appType}', '{appName}', '2.1.0', 210, '{notes}', '{objKey}', {size}, '{sha}', '7.0 (API 24)', 'PUBLISHED', 1, 'PUBLIC', 0, datetime('now'), 'Ayush Prakash', datetime('now'), datetime('now'));"
    )

with open('scripts/publish_v210_releases.sql', 'w', encoding='utf-8') as f:
    f.write('\n'.join(sql))
print('Wrote scripts/publish_v210_releases.sql')
