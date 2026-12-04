# EveryBazar Staging Android Release Artifacts (v2.1.0)

**Staging API Base URL:** `https://everybazaar-api-staging.everything-local.workers.dev/api/`  
**Environment:** `STAGING` (Isolated from Production; demo accounts enabled on staging only)

## Staging APK Matrix

| Application | Filename | Package ID | Version | Size (Bytes) | SHA256 Checksum |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **EveryBazaar Customer** | `EveryBazaar-Customer-v2.1.0-staging.apk` | `com.everybazaar.customer` | `2.1.0` (`210`) | `18,710,859` | `765693644D00620D0F3C98ADF0BD3511EA2437DD9CE38785550950F7B29AEF7D` |
| **EveryBazaar Seller** | `EveryBazaar-Seller-v2.1.0-staging.apk` | `com.everybazaar.seller` | `2.1.0` (`210`) | `42,660,028` | `EB17CACD7DCB2115089D85BE5A444374B5686C6CCB2BE26E611CDFB5E7F6EF35` |
| **EveryBazaar Delivery Partner** | `EveryBazaar-Delivery-Partner-v2.1.0-staging.apk` | `com.everybazaar.delivery` | `2.1.0` (`210`) | `19,441,491` | `F5D86328685FB01B47992D0EAB0D0E4B9D23B367543933360E037D93030AF733` |
| **EveryBazaar Wholesaler** | `EveryBazaar-Wholesaler-v2.1.0-staging.apk` | `com.everybazaar.wholesale` | `2.1.0` (`210`) | `19,469,563` | `B98249794DA5B1181AF851986BCB0E35BD0068557B8A1783CCC2DCB625E04CBD` |

## Installation Instructions (Android Device / Emulator)

```powershell
# Connect device with USB Debugging enabled, then verify:
adb devices

# Install desired staging APK:
adb install -r dist-apks/staging/EveryBazaar-Customer-v2.1.0-staging.apk
adb install -r dist-apks/staging/EveryBazaar-Seller-v2.1.0-staging.apk
adb install -r dist-apks/staging/EveryBazaar-Delivery-Partner-v2.1.0-staging.apk
adb install -r dist-apks/staging/EveryBazaar-Wholesaler-v2.1.0-staging.apk
```

Or copy the `.apk` directly to an Android device and open it to install (allow "Install unknown apps" when prompted).

## Known Limitations

- Physical device / Android emulator UI verification was blocked in CI because no device or emulator image was attached (`adb devices` returned 0 devices).
- Staging APKs connect exclusively to `everybazaar-api-staging` and must not be distributed as production builds.
