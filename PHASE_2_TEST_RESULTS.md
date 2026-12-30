# EveryBazaar — Phase 2 Verification & Test Results

**Date:** 2026-12-30  
**Environment:** Linux cloud container, Temurin Java `21.0.13.1`, Gradle `8.10.2`, Android SDK `compileSdk 35` / `buildTools 34.0.0`.  
**Limitation:** No Android emulator, physical device, or ADB is available in this environment. Runtime UI rendering, hardware interactions (CameraX/ML Kit barcode scanner), and live backend network calls were **not** executed.

---

## 1. JVM Unit Tests Executed

Command:
```bash
android-native/gradlew -p android-native :core:common:testDebugUnitTest :core:network:testDebugUnitTest --no-daemon
```

| Test Suite | Tests | Passed | Failed | Errors | Skipped | Time |
|---|---:|---:|---:|---:|---:|---:|
| `com.ayushp0021.everythinglocal.core.common.EnvironmentConfigTest` | 7 | 7 | 0 | 0 | 0 | 0.059s |
| `com.ayushp0021.everythinglocal.core.common.ValidatorsAndLoggerTest` | 3 | 3 | 0 | 0 | 0 | 0.036s |
| `com.ayushp0021.everythinglocal.core.network.ApiErrorParserTest` | 4 | 4 | 0 | 0 | 0 | 0.121s |
| **Total** | **14** | **14** | **0** | **0** | **0** | **0.216s** |

### Covered Assertions
- `EnvironmentConfigTest`: Valid staging config; staging rejects production API host; production rejects staging/dev API host; staging rejects `allowDebugUrlOverride = true`; staging rejects cleartext HTTP; debug allows local emulator HTTP and override; `AppEnvironment.fromBuildConfig` rejects unknown `"RELEASE"`.
- `ValidatorsAndLoggerTest`: `AppLogger.redact` masks Bearer tokens, JSON `password`/`otp` values; `maskPhone` and `maskEmail` hide PII; `Validators` accepts/rejects email, Indian mobile, 6-digit OTP, pincode, and wholesale MOQ quantity.
- `ApiErrorParserTest`: Maps HTTP 401 → `AppError.Unauthorized`, HTTP 403 → `AppError.Forbidden` (extracting JSON `error`/`message`), `SocketTimeoutException` → `AppError.Timeout`, `BackendUnavailableException` → `AppError.Network`.

---

## 2. Staging APK Builds

Command:
```bash
android-native/gradlew -p android-native \
  :customer:app:assembleStaging \
  :merchant:app:assembleStaging \
  :delivery-partner:app:assembleStaging \
  :wholesaler:app:assembleStaging --no-daemon
```

Result: **`BUILD SUCCESSFUL`** (270 actionable tasks).

| App Module | Application ID | Artifact Path | Size | Build Status |
|---|---|---|---|---|
| `:customer:app` | `com.everybazaar.customer` | `android-native/customer/app/build/outputs/apk/staging/app-staging.apk` | 17.77 MB | PASS |
| `:delivery-partner:app` | `com.everybazaar.delivery` | `android-native/delivery-partner/app/build/outputs/apk/staging/app-staging.apk` | 18.57 MB | PASS |
| `:merchant:app` | `com.everybazaar.seller` | `android-native/merchant/app/build/outputs/apk/staging/app-staging.apk` | 40.72 MB | PASS |
| `:wholesaler:app` | `com.everybazaar.wholesale` | `android-native/wholesaler/app/build/outputs/apk/staging/app-staging.apk` | 18.60 MB | PASS |

*(Staging APKs are signed with the default debug signing config because no release keystore exists in `android-native/keystore/`.)*

---

## 3. Generated `BuildConfig` Verification (Staging Variant)

| App | `ENVIRONMENT` | `API_BASE_URL` | `IMAGE_BASE_URL` | `ENABLE_HTTP_LOGS` | `ALLOW_DEBUG_URL_OVERRIDE` |
|---|---|---|---|---|---|
| `:customer:app` | `"STAGING"` | `https://everybazaar-api-dev.everything-local.workers.dev/api/` | `https://everybazaar-api-dev.everything-local.workers.dev` | `true` | `false` |
| `:merchant:app` | `"STAGING"` | `https://everybazaar-api-dev.everything-local.workers.dev/api/` | `https://everybazaar-api-dev.everything-local.workers.dev` | `true` | `false` |
| `:delivery-partner:app` | `"STAGING"` | `https://everybazaar-api-dev.everything-local.workers.dev/api/` | `https://everybazaar-api-dev.everything-local.workers.dev` | `true` | `false` |
| `:wholesaler:app` | `"STAGING"` | `https://everybazaar-api-dev.everything-local.workers.dev/api/` | `https://everybazaar-api-dev.everything-local.workers.dev` | `true` | `false` |

---

## 4. Compiled Staging APK Binary Scan (`.dex` and `.xml` Entries)

| Pattern | Type | Customer | Merchant | Delivery | Wholesaler |
|---|---|---:|---:|---:|---:|
| `everybazaar-api-dev.everything-local.workers.dev` | Required | PRESENT | PRESENT | PRESENT | PRESENT |
| `everything-local-api.everything-local.workers.dev` | Forbidden | 0 | 0 | 0 | 0 |
| `EveryBazaar@` | Forbidden | 0 | 0 | 0 | 0 |
| `EverythingLocal@` | Forbidden | 0 | 0 | 0 | 0 |
| `demo.customer` | Forbidden | 0 | 0 | 0 | 0 |
| `demo.seller` | Forbidden | 0 | 0 | 0 | 0 |
| `demo.wholesaler` | Forbidden | 0 | 0 | 0 | 0 |
| `ayushprakash21.workers.dev` | Forbidden | 0 | 0 | 0 | 0 |

---

## 5. Static Source Audit After Remediation

Grep across `android-native/` excluding `.gradle/` and `build/`:
- `demo.customer` / `demo.seller` / `demo.wholesaler`: **0 matches**
- `EveryBazaar@` / `EverythingLocal@`: **0 matches**
- `ayushprakash21`: **0 matches**
- `runBlocking`: **0 matches**
- `10.0.2.2:4000`: **1 match** — UI placeholder hint inside `if (BuildConfig.ALLOW_DEBUG_URL_OVERRIDE)` in `merchant/.../ui/ServerConfigDialog.kt:70` (disabled in staging and release)
- `IS_DEBUG_NETWORK`: **12 matches** — unused temporary compatibility `buildConfigField` declarations in the four `build.gradle.kts` files (0 Kotlin references)

---

## 6. Issues Encountered & Fixed During Verification

1. `ValidatorsAndLoggerTest.kt`: Initial call used `isValidWholesaleMoq`; corrected to `Validators.isValidWholesaleQuantity`.
2. `ApiErrorParserTest.kt`: Initial call used `ApiErrorParser.parse`; corrected to `ApiErrorParser.fromThrowable`.
3. `wholesaler/MainActivity.kt`: Missing import for `androidx.activity.enableEdgeToEdge`. Added import.
4. `wholesaler/screens/RfqsScreen.kt`: Null-safety check after extracting `imageUrl` required `product?.title`. Updated.

---

## 7. Not Verified (Environment Limitations)

- Physical device / emulator UI verification, splash/font rendering, and accessibility TalkBack pass.
- End-to-end live API testing against staging Worker (`everybazaar-api-dev.everything-local.workers.dev`).
- Production `assembleRelease` signing (no release keystore present in container).
- Full Android Lint (`lintDebug`/`lintStaging`) — not executed in Phase 2.
