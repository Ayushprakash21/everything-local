# EveryBazaar — Environment Security Remediation Report

**Date:** 2026-12-30  
**Status:** Remediated in `android-native/` and verified across all 4 compiled staging APKs.  
**Note:** No credential values, passwords, or private signing keys are printed in this report.

---

## 1. Summary of Vulnerabilities Resolved

| # | Issue | Affected Locations | Remediation Applied | Verification |
|---|---|---|---|---|
| 1 | Silent production fallback in `NetworkClient` | `core/network/.../NetworkClient.kt` | Removed all hardcoded production/staging URL constants. `NetworkClient` now requires an explicit `EnvironmentConfig` injected from the app's `BuildConfig`. | Code inspection + unit tests (`EnvironmentConfigTest`) |
| 2 | Merchant `staging` build pointed to production API | `merchant/app/build.gradle.kts:54` | Changed `staging` `API_BASE_URL` to `https://everybazaar-api-dev.everything-local.workers.dev/api/` and `IMAGE_BASE_URL` to `https://everybazaar-api-dev.everything-local.workers.dev`. | Generated `BuildConfig.java` + staging APK binary scan |
| 3 | All 4 `debug` builds pointed to production API | `customer/app/build.gradle.kts:47`, `merchant/app/build.gradle.kts:47`, `delivery-partner/app/build.gradle.kts:47`, `wholesaler/app/build.gradle.kts:47` | Changed `debug` `API_BASE_URL` and `IMAGE_BASE_URL` to the staging Worker host (`everybazaar-api-dev.everything-local.workers.dev`). Enabled dynamic URL override strictly in `DEBUG`. | Build config inspection |
| 4 | Hardcoded keystore signing fallback passwords | All 4 `*/app/build.gradle.kts` lines 37, 39 | Removed all literal fallback password/alias strings. Signing now checks `hasReleaseSigning` strictly from `keystore/keystore.properties` or environment variables (`EL_KEYSTORE_PASSWORD`, `EL_KEY_ALIAS`, `EL_KEY_PASSWORD`). `release` leaves `signingConfig` unset when missing (fails closed, never falls back to hardcoded passwords or debug keys). | Grep + `build.gradle.kts` inspection |
| 5 | Pre-filled demo credentials in source code | `customer/.../ProfileScreen.kt:445-446,477`, `customer/.../CustomerViewModel.kt:49,57`, `merchant/.../MerchantLoginScreen.kt:34-35`, `wholesaler/.../MainActivity.kt:76-77` | Cleared all pre-filled emails, passwords, demo placeholders, and fallback phone/email strings to empty strings. | Grep + staging APK binary scan |
| 6 | Hardcoded legacy Worker & emulator URLs | `core/designsystem/.../ImageUrlResolver.kt:10`, `wholesaler/.../screens/ProductsScreen.kt:190`, `wholesaler/.../screens/RfqsScreen.kt:158` | Removed hardcoded `10.0.2.2:4000` default and legacy `ayushprakash21.workers.dev` strings. All relative image URLs now resolve via `ImageUrlResolver.configure(BuildConfig.IMAGE_BASE_URL)`. | Grep + staging APK binary scan |
| 7 | Over-permissive debug/main `network_security_config.xml` | All 4 apps `src/main` and `src/debug` XML configs | Standardized `src/main/res/xml/network_security_config.xml` across all 4 apps to strict HTTPS (`cleartextTrafficPermitted="false"`, system CAs only) using `everything-local.workers.dev` (covers staging/prod without embedding prod subdomain literal). Added missing `wholesaler/app/src/debug/res/xml/network_security_config.xml`. Restricted all 4 `src/debug` configs so `<base-config cleartextTrafficPermitted="false">` and cleartext is allowed solely for `10.0.2.2`, `localhost`, and `127.0.0.1` (removed global user-CA trust). | XML inspection + staging APK scan |
| 8 | Dynamic URL override & misleading label in Merchant dialog | `merchant/.../ui/ServerConfigDialog.kt` | Replaced `BuildConfig.IS_DEBUG_NETWORK` gate with `BuildConfig.ALLOW_DEBUG_URL_OVERRIDE`; reset button restores `BuildConfig.API_BASE_URL`; non-debug copy dynamically reports `${BuildConfig.ENVIRONMENT}` instead of claiming "Production" on staging builds. | Code inspection |
| 9 | Unencrypted auth token storage in DataStore | `core/authentication/.../SessionManager.kt` | Added `AndroidKeystoreTokenCipher` (AES-256-GCM). Legacy plaintext or undecryptable tokens are purged immediately and emit session reset requiring fresh sign-in. | Code inspection |
| 10 | Missing log redaction on HTTP interceptor | `core/network/.../NetworkClient.kt`, `core/common/.../AppLogger.kt` | Redacted `Authorization`, `Cookie`, and `Set-Cookie` headers; downgraded logging to `Level.BASIC` (and `Level.NONE` in `PRODUCTION`); piped log output through `AppLogger.redact`. | Unit test (`ValidatorsAndLoggerTest`) |
| 11 | Inconsistent `ENVIRONMENT` literal in `release` | All 4 `*/app/build.gradle.kts:62` | Changed `"RELEASE"` to `"PRODUCTION"` to match `AppEnvironment.fromBuildConfig`. | Unit test + `build.gradle.kts` inspection |
| 12 | Production host literal inside shared validation | `core/common/.../AppEnvironment.kt:56` | Updated staging guard to check host prefix `everything-local-api.` without embedding the full production API URL string in `:core:common` bytecode. | Unit test + staging APK DEX scan |

---

## 2. Explicit Build Variant Matrix

| Field | `debug` | `staging` | `release` |
|---|---|---|---|
| `ENVIRONMENT` | `"DEBUG"` | `"STAGING"` | `"PRODUCTION"` |
| `API_BASE_URL` | `https://everybazaar-api-dev.everything-local.workers.dev/api/` | `https://everybazaar-api-dev.everything-local.workers.dev/api/` | `https://everything-local-api.everything-local.workers.dev/api/` |
| `IMAGE_BASE_URL` | `https://everybazaar-api-dev.everything-local.workers.dev` | `https://everybazaar-api-dev.everything-local.workers.dev` | `https://everything-local-api.everything-local.workers.dev` |
| `ENABLE_HTTP_LOGS` | `true` (`BASIC`, redacted) | `true` (`BASIC`, redacted) | `false` (`NONE`) |
| `ALLOW_DEBUG_URL_OVERRIDE` | `true` | `false` | `false` |
| Signing config | `debug` | `release` if configured, else `debug` (for local QA) | `release` only if `hasReleaseSigning`, else unset (fails closed) |

---

## 3. Compiled Staging APK Artifact Scan Results

All four compiled staging APKs (`customer`, `merchant`, `delivery-partner`, `wholesaler`) were scanned across every `.dex` and `.xml` file inside the ZIP archive:

- Staging API host (`everybazaar-api-dev.everything-local.workers.dev`): **PRESENT (4/4 APKs)**
- Production API host (`everything-local-api.everything-local.workers.dev`): **0 hits (4/4 APKs)**
- Legacy password prefixes (`EveryBazaar@`, `EverythingLocal@`): **0 hits (4/4 APKs)**
- Demo email prefixes (`demo.customer`, `demo.seller`, `demo.wholesaler`): **0 hits (4/4 APKs)**
- Legacy Worker host (`ayushprakash21.workers.dev`): **0 hits (4/4 APKs)**

---

## 4. Residual Security Notes / Follow-Up Actions

1. **Keystore Provisioning:** `android-native/keystore/` contains only `keystore.properties.example`. Production release signing requires supplying a valid `.jks` keystore and credentials via CI secrets or untracked `keystore.properties`.
2. **Legacy `IS_DEBUG_NETWORK` field:** Retained temporarily in `build.gradle.kts` for compatibility; zero Kotlin call sites remain and it can be removed in Phase 3 cleanup.
3. **Hardcoded placeholder example in `ServerConfigDialog.kt:70`:** Hint string `"https://... or http://10.0.2.2:4000/api/"` is shown only when `BuildConfig.ALLOW_DEBUG_URL_OVERRIDE == true` (`DEBUG` builds only).
4. **Hardcoded fallback city/store defaults:** Existing screens (e.g., `WholesaleBuyerScreen.kt`, `CustomerViewModel.kt`) still contain default Indore coordinates/addresses from Phase 1; these should be replaced with live user location/address selection in Phase 3.
5. **Backend/Worker Security Audit:** Deferred because `server/` and `worker/` are missing from the truncated workspace import.
