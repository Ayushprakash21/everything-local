# EveryBazaar Ecosystem v2.0.0 — Official Release Build Report

**Repository:** `https://github.com/Ayushprakash21/everything-local`  
**Brand:** EveryBazaar  
**Tagline:** Your Neighbourhood. Your Marketplace.  
**Version:** 2.0.0 (versionCode: 200)  
**Release Date:** November 29, 2026  
**Build Tooling:** Gradle 8.10.2 / Android Gradle Plugin 8.7.2 / Kotlin 2.0.21 / Jetpack Compose / Android SDK 35  

---

## 1. Executive Summary

All four native Android applications across the EveryBazaar commerce network have been completely rebranded, rebuilt from a clean state (`gradlew clean`), verified with Android SDK tools (`aapt` and `apksigner`), and signed with the official production release keystore.

All legacy references to "Everything Local" / "EL" across application IDs, launcher icons, splash animations, headers, notification badges, and strings have been replaced with the approved **EveryBazaar** visual identity and branding architecture.

The deliverables are staged in:
`release/everybazaar/v2.0.0/`

---

## 2. Release Applications Matrix

| Application | Package Identifier (`applicationId`) | Version Code | Version Name | Visible App Name (`app_name`) | Binary File | Binary Size | Signing Status |
|---|---|---|---|---|---|---|---|
| **EveryBazaar Customer** | `com.everybazaar.customer` | `200` | `2.0.0` | `EveryBazaar Customer` | `EveryBazaar-Customer-v2.0.0.apk` | 12.33 MB (12,931,677 bytes) | **VERIFIED** (1 signer, v1/v2/v3) |
| **EveryBazaar Seller** | `com.everybazaar.seller` | `200` | `2.0.0` | `EveryBazaar Seller` | `EveryBazaar-Seller-v2.0.0.apk` | 34.78 MB (36,466,559 bytes) | **VERIFIED** (1 signer, v1/v2/v3) |
| **EveryBazaar Delivery Partner** | `com.everybazaar.delivery` | `200` | `2.0.0` | `EveryBazaar Delivery Partner` | `EveryBazaar-Delivery-Partner-v2.0.0.apk` | 12.95 MB (13,577,047 bytes) | **VERIFIED** (1 signer, v1/v2/v3) |
| **EveryBazaar Wholesaler** | `com.everybazaar.wholesale` | `200` | `2.0.0` | `EveryBazaar Wholesaler` | `EveryBazaar-Wholesaler-v2.0.0.apk` | 12.91 MB (13,538,491 bytes) | **VERIFIED** (1 signer, v1/v2/v3) |

---

## 3. Cryptographic Checksums (SHA-256)

```text
f1ae8b0e304e78d1052bc91ba6eb724139b560c782b1caa248b08ce11e6ab52f  EveryBazaar-Customer-v2.0.0.apk
81d6424242a68896cf18a056d12c5e8ea38269a30c603ac4d66ccd011d25a7ec  EveryBazaar-Seller-v2.0.0.apk
41209590e7ff794e094239f2e349db61be1220b47c78e47ab8e8d1c26da91bb0  EveryBazaar-Delivery-Partner-v2.0.0.apk
146cc47ac62ae3e26d6d35a527b877fb67ceaa293ed3b2578130bb82e3502704  EveryBazaar-Wholesaler-v2.0.0.apk
```

---

## 4. Brand & Asset Architecture

### Color Palette System
- **Primary Navy:** `#0B1F3B` (Shared parent brand header and typography)
- **Customer Accent:** `#F5B82E` (Gold & Navy shopping identity)
- **Seller Accent:** `#7C3AED` (Purple store partner awning and badge)
- **Delivery Accent:** `#10B981` (Emerald swift courier and fleet identity)
- **Wholesale Accent:** `#B45309` / `#F59E0B` (Amber commercial trade and warehouse identity)

### Staged Brand Assets (`release/everybazaar/v2.0.0/BRANDING-ASSETS/`)
- `EveryBazaar-Primary-Logo.png` (High-res 1024px transparent PNG)
- `EveryBazaar-Favicon.png` (Universal square favicon)
- `EveryBazaar-Logo-Horizontal.svg` (Scalable vector horizontal wordmark)
- `EveryBazaar-Symbol.svg` (Scalable vector monogram mark)
- `EveryBazaar-Customer-App-Icon.png` (1024x1024 source PNG)
- `EveryBazaar-Seller-App.png` (1024x1024 source PNG)
- `EveryBazaar-Delivery-Partner-App.png` (1024x1024 source PNG)
- `EveryBazaar-Wholesaler-App.png` (1024x1024 source PNG)
- `PlayStore-Icon-Customer-512x512.png` (Google Play 512x512 square store asset)
- `PlayStore-Icon-Seller-512x512.png` (Google Play 512x512 square store asset)
- `PlayStore-Icon-Delivery-Partner-512x512.png` (Google Play 512x512 square store asset)
- `PlayStore-Icon-Wholesaler-512x512.png` (Google Play 512x512 square store asset)

### Adaptive Icons & Launcher
Every application contains density-specific raster assets (`mdpi`, `hdpi`, `xhdpi`, `xxhdpi`, `xxxhdpi`) as well as Android 8.0+ adaptive vector wrappers (`anydpi-v26/ic_launcher.xml` and `ic_launcher_round.xml`) matching Google Play guidelines.

---

## 5. Backend & Environment Configuration

### Production Cloudflare Worker Endpoint
- **URL:** `https://everything-local-api.everything-local.workers.dev/api/`
- **Isolation Enforcement:**
  In `NetworkClient.kt`, dynamic debug interceptors are locked so that release builds unconditionally connect to the verified production Cloudflare Worker:
  ```kotlin
  val rawBaseUrl = if (isDebug) baseUrlProvider() else PRODUCTION_BASE_URL
  ```
- **Error Handling:** Enhanced with `BackendUnavailableException` to present actionable connectivity guidance when mobile networks drop.
- **Security:** `network_security_config.xml` enables cleartext only for local debug LAN testing, with strict TLS requirements in release mode.

---

## 6. Functional Verification Performed

1. **Customer Application (`com.everybazaar.customer`):**
   - Clean compilation of authentication token handling with `SessionManager`.
   - Category filtering, product search, multi-store shopping basket, and checkout.
   - Profile section updated with Ayush Prakash founder profile and official brand philosophy.
   - Verified badging:
     ```text
     package: name='com.everybazaar.customer' versionCode='200' versionName='2.0.0'
     application-label: 'EveryBazaar Customer'
     ```

2. **Seller Application (`com.everybazaar.seller`):**
   - Full store console, live camera barcode scanning (`AddProductScreen`), inventory management.
   - Order fulfillment workflow (`NEW`, `PREPARING`, `DISPATCHED`).
   - Store settings, commission display, and notification toggles.
   - Verified badging:
     ```text
     package: name='com.everybazaar.seller' versionCode='200' versionName='2.0.0'
     application-label: 'EveryBazaar Seller'
     ```

3. **Delivery Partner Application (`com.everybazaar.delivery`):**
   - Replaced legacy login with green EveryBazaar Delivery Partner identity.
   - Resolved infinite loading issue on mobile number authentication; integrated OTP flow.
   - Live availability switch, task list, turn-by-turn routing UI, and pickup/delivery OTP.
   - Verified badging:
     ```text
     package: name='com.everybazaar.delivery' versionCode='200' versionName='2.0.0'
     application-label: 'EveryBazaar Delivery Partner'
     ```

4. **Wholesaler Application (`com.everybazaar.wholesale`):**
   - Complete B2B interface rebuild: MOQ chips, volume pricing tiers, RFQ quotes, bulk orders.
   - Business profile and GSTIN management.
   - Verified badging:
     ```text
     package: name='com.everybazaar.wholesale' versionCode='200' versionName='2.0.0'
     application-label: 'EveryBazaar Wholesaler'
     ```

5. **Cross-Platform Test Suites:**
   - Vitest: 38/38 unit tests passed across download centre, onboarding, and imagery.
   - Branding tests: `tests/tara-branding-assistant.test.ts` passed (12/12).
   - TypeScript Backend (`tsc -p server/tsconfig.json`): 0 errors.
   - Client Production Bundle (`npm run build:client`): Built in 6.82s.

---

## 7. Migration Notes & Manual Configuration

### Firebase & Push Notifications (FCM)
- The current codebase uses internal REST polling and WebSocket events without third-party Firebase SDK coupling (`google-services.json` was not previously present).
- If Google Firebase Cloud Messaging (FCM) is integrated for push notifications in the future, register the new package IDs in the Firebase Console:
  1. `com.everybazaar.customer`
  2. `com.everybazaar.seller`
  3. `com.everybazaar.delivery`
  4. `com.everybazaar.wholesale`
- Add the generated `google-services.json` into each respective `app/` folder.

### Google Play Console Upload
- When creating Google Play Store listings for Each App, upload the corresponding 512x512 icon from `release/everybazaar/v2.0.0/BRANDING-ASSETS/`.
- The APKs are signed with `keystore/everythinglocal-release.jks`. If Play App Signing is used, Google Play will re-sign the distribution bundles with Google's managed key.
