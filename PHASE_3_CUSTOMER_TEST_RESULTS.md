# EveryBazaar Phase 3 — Customer Android Test Results

## 1. Build & Compilation Verification
Command executed:
```
android-native/gradlew -p android-native \
  :core:common:testDebugUnitTest \
  :core:network:testDebugUnitTest \
  :customer:app:testStagingUnitTest \
  :customer:app:assembleStaging \
  :customer:app:compileDebugKotlin \
  --no-daemon
```
- **Result:** `BUILD SUCCESSFUL` (exit code `0`, 180 tasks executed/up-to-date, zero Kotlin compiler warnings on new Customer source files).

## 2. Staging APK Artifact & Integrity
- **Path:** `android-native/customer/app/build/outputs/apk/staging/app-staging.apk`
- **Size:** `19,621,954` bytes (`18.71 MB`)
- **SHA256:** `d12f1f834cea9618277b04a4e87abf707494c792ffa5c7fdc12e571bcac54fbe`

## 3. Binary DEX & XML Security Scan
Scanned all `.dex` and `.xml` entries inside `app-staging.apk`:
- `everybazaar-api-dev.everything-local.workers.dev` present: **`True`**
- Production API host (`everything-local-api.everything-local.workers.dev`): **0 hits**
- Legacy/demo strings (`ayushprakash21`, `EveryBazaar@`, `EverythingLocal@`, `demo.customer@`, `demo.merchant@`, `demo.rider@`, `demo.wholesaler@`, `storePassword`): **0 hits**

## 4. JVM Unit Test Results (28 / 28 Passed)
| Suite | Tests | Failures | Errors |
|-------|-------|----------|--------|
| `com.ayushp0021.everythinglocal.core.common.EnvironmentConfigTest` | 7 | 0 | 0 |
| `com.ayushp0021.everythinglocal.core.common.ValidatorsAndLoggerTest` | 3 | 0 | 0 |
| `com.ayushp0021.everythinglocal.core.network.ApiErrorParserTest` | 4 | 0 | 0 |
| `com.ayushp0021.everythinglocal.CustomerLogicTest` | 8 | 0 | 0 |
| `com.ayushp0021.everythinglocal.CustomerRepositoryTest` | 6 | 0 | 0 |
| **Total** | **28** | **0** | **0** |

Covered Customer scenarios:
- Multi-store cart grouping and per-store subtotal calculation
- Server-authoritative MOV vs labelled client display fallback
- Delivery tier selection skipping unfeasible tiers (e.g., `EXPRESS_20` disabled when beyond radius)
- Discount percentage and savings edge cases
- Real order-derived notifications preferring `OrderEvent` entries and sorting newest first
- Auth login/register/me session persistence and logout clearing
- Numeric cart upsert including `quantity = 0` removal
- Multi-store checkout returning real server parent/child order confirmation
- Multi-store checkout HTTP 400 rejection returning `RepoResult.Failure` (explicitly verifying no simulated success)
- Network `IOException` error propagation
- Orders, order detail events, address CRUD, PIN check, and serviceability API mappings

## 5. Untested Runtime Matrix (Environment Limitation)
> **This cloud build container has NO Android Emulator, NO ADB, and cannot run instrumented UI tests or install APKs.**

The following must be executed manually on a physical Android device or emulator against the staging Worker:
- Visual rendering & responsive layout inspection on compact phone and tablet widths
- Live staging HTTPS API calls (`auth/*`, `customer/*`, `location/*`) with real staging accounts
- Runtime GPS permission dialog (`ACCESS_FINE_LOCATION` / `ACCESS_COARSE_LOCATION`) and hardware GPS acquisition
- Keyboard/IME handling on Auth, Search, PIN code, and Address forms
- Image loading and fullscreen zoom via Coil against live staging image URLs
- Cold start splash timing, onboarding persistence across app restarts, and DataStore wishlist retention
- End-to-end TalkBack accessibility and 48.dp touch target verification on device
