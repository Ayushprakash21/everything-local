# PHASE 28 — SECURITY AND ENVIRONMENT AUDIT

## 1. Staging APK Binary & DEX Verification
- **Artifact:** `android-native/customer/app/build/outputs/apk/staging/app-staging.apk`
- **Size:** `19,053,619` bytes
- **SHA256:** `4DCF0218EFAA0701CAB8B90D43A6CDD28CA6CE5267E4FD45A8DD176E07BCF5AF` (exact match to Phase 27 baseline)
- **Package / Version:** `com.everybazaar.customer` / `2.1.0` (`versionCode: 210`)
- **SDK:** `minSdkVersion: 24`, `targetSdkVersion: 35`, `compileSdkVersion: 35`
- **Signer:** `CN=Everything Local, OU=Mobile Engineering, O=Everything Local Hyperlocal Commerce, L=Indore, ST=Madhya Pradesh, C=IN` (`SHA-256: dcbea1b05d023cade17d552e3c5a07115797eead846576d24834eaa2b91d5a81`)
- **DEX URL Isolation (`docs/phase-28/evidence/dex_url_check.txt`):**
  - `DEX_HAS_STAGING_URL=True` (`https://everybazaar-api-staging.everything-local.workers.dev/api/`)
  - `DEX_HAS_PROD_URL=False` (zero production URL strings in compiled DEX)

## 2. Production Preservation
- Verified via `npx wrangler deployments list` that production Worker `everything-local-api` remains untouched at version **`636d100d-20c1-45d7-ba9a-7798e50ffa3f`**.
- Zero production D1 writes, migrations, or Worker deployments were executed.

## 3. Staging API Authorization & Isolation (`docs/phase-28/evidence/staging_api_and_security_probe.json`)
- Unauthenticated `/api/customer/orders` & `/api/customer/addresses`: `401`
- Cross-customer address delete & order read: Blocked (`403`/`404`)
- Cross-merchant product patch & order status update: Blocked (`403`/`404`)
- Non-admin demo reset: Blocked (`403`)
- Spoofed pilot/demo headers (`x-pilot-access`, `x-demo-mode`) without auth: No DEMO data leaked
- DEMO customer blocked from LIVE products: `403`

## 4. On-Device Logcat & Permission Security
- **Status:** **BLOCKED** (no physical device or emulator attached to observe runtime `adb logcat` or Android permission prompts).
