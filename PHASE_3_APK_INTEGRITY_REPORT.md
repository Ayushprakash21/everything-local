# EveryBazaar Phase 3 — Customer Staging APK Integrity Report

**Date:** 2026-12-30  
**Verification Mode:** Read-only inspection using `sha256sum`, `aapt2` (build-tools `37.0.0`), `apksigner`, and Python binary ZIP/DEX/XML scan. APK was **not** modified, rebuilt, or re-signed.

---

## 1. Integrity Verification Table

| # | Check | Expected | Actual Verified Result | Status |
|---|-------|----------|------------------------|--------|
| 1 | File exists | Yes | `android-native/customer/app/build/outputs/apk/staging/app-staging.apk` (mtime `2026-12-30 13:11`) | **PASS** |
| 2 | File size | ~18.71 MB | `19,621,954` bytes (`18.71 MB`) | **PASS** |
| 3 | SHA256 checksum | `d12f1f834cea9618277b04a4e87abf707494c792ffa5c7fdc12e571bcac54fbe` | `d12f1f834cea9618277b04a4e87abf707494c792ffa5c7fdc12e571bcac54fbe` (exact match) | **PASS** |
| 4 | Package name | `com.everybazaar.customer` | `com.everybazaar.customer` | **PASS** |
| 5 | Version name / code | `2.0.0` / `200` | `versionName='2.0.0'`, `versionCode='200'`, `minSdk='24'`, `targetSdk='35'`, `compileSdk='35'`, label `'EveryBazaar Customer'` | **PASS** |
| 6 | Staging API hostname | Present | `everybazaar-api-dev.everything-local.workers.dev` found in `classes9.dex` | **PASS** |
| 7 | Production API hostname | Absent | `everything-local-api.everything-local.workers.dev`: **0 hits** across all `.dex`/`.xml` entries | **PASS** |
| 8 | Demo credentials & signing secrets | Absent | `ayushprakash21`, `EveryBazaar@`, `EverythingLocal@`, `demo.customer@`, `demo.merchant@`, `demo.rider@`, `demo.wholesaler@`, `storePassword`, `EL_KEYSTORE_PASSWORD`, `EL_KEY_PASSWORD`, `keyPassword`, `BEGIN PRIVATE KEY`: **0 hits** | **PASS** |
| 9 | Manifest permissions (least-privilege) | Only network + location | `INTERNET`, `ACCESS_NETWORK_STATE`, `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`, `com.everybazaar.customer.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` | **PASS** |
| 10 | Signing certificate | Verified APK signature | APK Signature Scheme **v2: verified (`true`)**, 1 signer:<br>DN: `C=US, O=Android, CN=Android Debug`<br>Cert SHA-256: `4b39d749be45c03d810d0dabcd389f99061877bac5982b88835fece5ad61bf3a`<br>Cert SHA-1: `a83d4088969ceabf8b33a4a5927c10f8081f2bab`<br>Key: `RSA 2048-bit`<br>Public Key SHA-256: `a12310d993e16f3da98061bff17048941973438a43a80057e65b5ecf0df494e1` | **PASS (Staging Debug-Signed)** |

---

## 2. Network Security Config Verification
- **`src/main/res/xml/network_security_config.xml`:** Strict HTTPS (`cleartextTrafficPermitted="false"`) globally and explicitly for `everything-local.workers.dev`, `everythinglocal.in`, and `everybazaar.in`.
- **`src/debug/res/xml/network_security_config.xml`:** Strict HTTPS globally, cleartext permitted **only** for loopback/emulator hosts (`10.0.2.2`, `localhost`, `127.0.0.1`).
- Packaged `res/xml/network_security_config.xml` inside APK: `1,008 bytes` (compiled binary XML).

## 3. Signing Advisory
- This APK is signed with the **Android Debug** certificate (expected for internal staging builds when release keystore secrets are not provisioned).
- **Do NOT upload this artifact to Google Play or distribute as a production release.** Production releases require a real release keystore provided outside source control.
- Note: `apksigner` reports v1 signing = `false`, v2 signing = `true` (standard for `minSdk 24+`).
