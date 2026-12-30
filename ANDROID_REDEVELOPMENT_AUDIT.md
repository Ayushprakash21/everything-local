# EveryBazaar — Phase 1 Android Redevelopment Audit

**Phase:** Phase 1 (Read-Only Inspection)  
**Scope:** Four native Android applications (`android-native/`) only. Existing websites, Admin portal, Cloudflare Workers, APIs, D1 databases, schemas, and migrations are strictly untouched.

---

## 1. Repository & Git Verification Status (Limitation)

| Check | Status | Verified Evidence |
| :--- | :--- | :--- |
| **Local `.git` metadata** | **BLOCKED (Missing)** | No `.git` directory exists in the workspace. Active branch, starting commit, and working tree diff cannot be verified from disk. |
| **Imported file completeness** | **PARTIAL (1,001 files)** | Import truncated alphabetically at `client/src/views/customer/CartCheckoutDrawer.tsx` (1,000 imported files + environment-generated `debug.keystore`). |
| **Present directories** | **AVAILABLE** | `android-native/` (complete — 64 Kotlin files across 4 apps + 6 core modules), `assets/branding/`, `client/public/` (525 product WebP images + brand assets), `client/src/` (partial), `.github/workflows/ci.yml`, `.env.example`, `.gitignore`, and 4 root markdown docs. |
| **Missing directories/files** | **NOT IN WORKSPACE** | `package.json`, `README.md`, `client/package.json`, `client/vite.config.ts`, `client/tsconfig.json`, `client/src/views/customer/*` (after `CartCheckoutDrawer.tsx`), `client/src/views/{merchant,pharmacy,rider,services,wholesale}/`, `server/`, `worker/`, `wrangler.toml`, `drizzle.config.ts`, and DB/migration files. |

> **Impact on Phase 1:** Android source inspection is **complete**. Web UI and backend contract verification is **complete for all present files** (`client/src/api/client.ts`, `types.ts`, `theme/tokens.ts`, `context/*`, `components/*`, `CartCheckoutDrawer.tsx`, `admin/*`, `about/*`, `apps/*`, `auth/*`), and **blocked** for missing web view folders and Worker route handlers until the full repository is imported or synchronized.

---

## 2. Existing Android Multi-Module Inventory

`android-native/settings.gradle.kts` (`rootProject.name = "everything-local-native"`) declares **10 modules**:

### 2.1 Four Application Modules

| App Module | `applicationId` | `namespace` | `app_name` (`strings.xml`) | Kotlin Files | Entry Point | Navigation Approach |
| :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| `:customer:app` | `com.everybazaar.customer` | `com.ayushp0021.everythinglocal` | `EveryBazaar Customer` | 10 | `MainActivity.kt` | Navigation Compose (`home`, `search`, `cart`, `orders`, `wholesale`, `profile`) |
| `:merchant:app` | `com.everybazaar.seller` | `com.ayushp0021.everythinglocal.merchant` | `EveryBazaar Seller` | 18 | `MainActivity.kt` | Navigation Compose (10 routes + `tracking/{ref}`) |
| `:delivery-partner:app` | `com.everybazaar.delivery` | `com.ayushp0021.everythinglocal.delivery` | `EveryBazaar Delivery Partner` | 13 | `MainActivity.kt` + `DeliveryApplication.kt` | Manual enum state switch (`DeliveryScreen`) — **missing `BackHandler`** |
| `:wholesaler:app` | `com.everybazaar.wholesale` | `com.ayushp0021.everythinglocal.wholesaler` | `EveryBazaar Wholesaler` | 10 | `MainActivity.kt` | Manual `selectedTab: Int` switch (0–4) inside `WholesalerDashboardScaffold` |

### 2.2 Six Shared Core Modules

| Core Module | Namespace | Kotlin Files | Purpose & Current State |
| :--- | :--- | :---: | :--- |
| `:core:common` | `com.ayushp0021.everythinglocal.core.common` | 2 | `Formatters.kt` (INR paise + distance formatting) and `NetworkResult.kt` (sealed interface, largely unused by repos). |
| `:core:models` | `com.ayushp0021.everythinglocal.core.models` | 1 | Monolithic `Models.kt` (691 lines) holding all retail, onboarding, rider, and wholesale `@Serializable` DTOs. |
| `:core:network` | `com.ayushp0021.everythinglocal.core.network` | 2 | `EverythingLocalApi.kt` (Retrofit interface, 240 lines) and `NetworkClient.kt` (OkHttp + interceptors, 142 lines). |
| `:core:database` | `com.ayushp0021.everythinglocal.core.database` | **0** | Declares Room 2.6.1 runtime/ktx dependencies in `build.gradle.kts`, but contains **no source files** and no KSP/compiler plugin. |
| `:core:authentication` | `com.ayushp0021.everythinglocal.core.authentication` | 1 | `SessionManager.kt` using **unencrypted** Preferences DataStore (`everything_local_session`). |
| `:core:designsystem` | `com.ayushp0021.everythinglocal.core.designsystem` | 7 | `Theme.kt`, `BrandLogos.kt`, `CategoryTile.kt`, `ProductCard.kt`, `EveryBazaarSplashScreen.kt`, `AboutEveryBazaarDialog.kt`, `ImageUrlResolver.kt`. |

---

## 3. Gradle Toolchain & Dependency Audit

Root `android-native/build.gradle.kts`:
- **AGP:** `8.6.0` (application & library plugins)
- **Kotlin:** `2.0.0` (Android, Compose plugin, Serialization plugin)
- **SDK targets (all 4 apps):** `compileSdk = 35`, `targetSdk = 35`, `minSdk = 24`, `versionCode = 200`, `versionName = "2.0.0"`
- **JVM:** Java 17 (`sourceCompatibility` / `targetCompatibility` / `jvmTarget = "17"`)
- **Gradle flags:** `android.useAndroidX=true`, `android.nonTransitiveRClass=true`, `-Xmx2048m`
- **No Version Catalog (`libs.versions.toml`):** versions are duplicated inline across all 10 `build.gradle.kts` files.

Key Dependencies:
- **Compose BOM:** `2024.09.00` (Material 3, `material-icons-extended`, UI tooling)
- **Navigation Compose:** `2.8.0` (present in all 4 app Gradle files, unused in Delivery & Wholesaler)
- **Lifecycle:** `lifecycle-viewmodel-compose:2.8.5`, `lifecycle-runtime-compose:2.8.5`
- **Activity Compose:** `1.9.2`
- **Networking:** Retrofit `2.11.0`, OkHttp `4.12.0`, `logging-interceptor:4.12.0`, `retrofit2-kotlinx-serialization-converter:1.0.0`, `kotlinx-serialization-json:1.6.3`
- **Coroutines:** `1.8.1`
- **Images:** Coil Compose `2.6.0`
- **Storage:** DataStore Preferences `1.1.1`; Room `2.6.1` (unused)
- **Scanning (`:merchant:app` only):** CameraX `1.3.4` (`core`, `camera2`, `lifecycle`, `view`) + ML Kit Barcode Scanning `17.3.0` (note: older docs incorrectly mention ZXing — actual code uses ML Kit).
- **Missing:** No DI framework/AppContainer, no Android Keystore / Encrypted storage for tokens, no `kotlinx.serialization` type-safe routes, no bundled `Inter`/`Manrope` fonts, no unit/Robolectric tests under `android-native/`.

---

## 4. Critical Findings: Environment Isolation, Security & Business Rules

### 4.1 Environment Isolation Violations (CRITICAL)

| Location | Finding | Impact |
| :--- | :--- | :--- |
| `core/network/.../NetworkClient.kt:45` | `val rawBaseUrl = if (isDebug) baseUrlProvider() else PRODUCTION_BASE_URL` | **All non-debug builds — including `staging` — silently rewrite requests to PRODUCTION.** |
| All 4 `*/app/build.gradle.kts:47` | `debug` build type sets `API_BASE_URL` to `https://everything-local-api.everything-local.workers.dev/api/` | Debug builds hit **live production** by default. |
| `merchant/app/build.gradle.kts:54` | `staging` build type sets `API_BASE_URL` to the **production** Worker URL (unlike Customer, Delivery, Wholesaler which use `everybazaar-api-dev.everything-local.workers.dev`). | Merchant staging builds talk directly to **production**. |
| `core/designsystem/.../ImageUrlResolver.kt:10` | Defaults `baseServerUrl` to `http://10.0.2.2:4000` | Relative image paths break on real devices and in staging/release. |
| `wholesaler/app/.../ProductsScreen.kt:190` & `RfqsScreen.kt:158` | Hardcodes `https://everything-local.ayushprakash21.workers.dev` for image URLs | Ignores environment config and mixes environments. |
| `wholesaler/app/src/main/res/xml/network_security_config.xml` | Lists `everythinglocal.in` / `staging-api.everythinglocal.in` (missing `workers.dev`), and has no `src/debug/res/xml/network_security_config.xml`. | Config drift versus the other 3 apps. |
| `ANDROID_RELEASE_READINESS.md` vs actual Gradle files | Doc claims `10.0.2.2:4000`, `staging-api.everythinglocal.in`, `api.everythinglocal.in` and says "no plain-text passwords in build scripts" — **out of sync with actual files**. | Stale verification documentation cannot be relied upon. |

### 4.2 Security & Credential Hygiene Violations (HIGH)

- **Hardcoded signing password fallbacks:** All 4 `*/app/build.gradle.kts` files (lines 37, 39) contain literal fallback strings for `storePassword` and `keyPassword`. Remove fallbacks and fail closed when `keystore.properties` / env vars are absent.
- **Pre-filled demo credentials in source code:**
  - `customer/app/.../ui/ProfileScreen.kt:445-446` pre-fills demo email and password in the login dialog.
  - `customer/app/.../ui/CustomerViewModel.kt:49` falls back to `demo.customer@everybazaar.in`.
  - `merchant/app/.../ui/MerchantLoginScreen.kt:34-35` pre-fills demo merchant email and password.
  - `wholesaler/app/.../MainActivity.kt:76-77` pre-fills demo wholesaler email and password.
- **Unencrypted session token storage:** `SessionManager.kt` stores `auth_token` in plain Preferences DataStore (though `data_extraction_rules.xml` and `backup_rules.xml` correctly exclude it from cloud/device backup).
- **Minification disabled:** All 4 apps set `isMinifyEnabled = false` in `release`.
- **Cleartext debug config:** `src/debug/res/xml/network_security_config.xml` in Customer, Merchant, and Delivery sets `<base-config cleartextTrafficPermitted="true">` and trusts user CAs globally instead of limiting cleartext to local loopback/LAN domains.
- **Release `NetworkClient` missing 401/403 session expiration handling:** Expired JWTs fail silently or show raw exceptions instead of clearing session and routing to auth.

### 4.3 Business Rule Discrepancies (HIGH)

Target business rules for ordinary retail checkout (per specification):
- **Minimum order value (MOV):** ₹199 (`19900` paise), eligible merchandise only (excluding delivery fee)
- **Delivery fee:** ₹25 (`2500` paise)
- **Merchant commission:** 5%

Actual values found in the codebase:
| Rule | Specification | Actual Android Code | Actual Web Code (Present) |
| :--- | :---: | :--- | :--- |
| **Retail MOV** | ₹199 (`19900`) | **₹299 (`29900`)** — `Models.kt:110`, `CartScreen.kt:30, 157` | **₹299 (`29900`)** — `CartContext.tsx:39,55-56,60,224`, `CartCheckoutDrawer.tsx:282,289,297` |
| **Delivery Fee** | ₹25 (`2500`) | `2500` paise when `< 29900`, else `0` (`CartScreen.kt:32`) | Dynamic 4-tier quote via `POST /customer/delivery/quote` (fallback `3500` in `CartCheckoutDrawer.tsx:141`; `STANDARD_60` label `₹25.00`) |
| **Merchant Commission** | 5% | **3.5%** — `Models.kt:206`, `MerchantOnboardingScreen.kt:979`, `StoreSettingsScreen.kt:90`, `SalesAnalyticsScreen.kt:260` | Server-driven (`commissionRatePct` / `commissionPaise` in `types.ts`) — **Worker source missing from workspace** |

> **Action required before Phase 3/4:** Confirm with backend owner whether the live Cloudflare Worker enforces ₹199 / ₹25 / 5% or ₹299 / dynamic tiers / 3.5%, because the Android apps must match server-side validation without silently changing backend rules.

### 4.4 Role Scope Mismatch: Wholesale App

- **Prompt requirement (Section 5.D):** *EveryBazaar Wholesale* must be the **Wholesale Buyer** application (bulk catalogue, search, MOQ, tiered pricing, cart, order placement, history, tracking, supplier info).
- **Actual current `:wholesaler:app`:** Implements the **Wholesaler Seller Console** (`overview`, `products`, `orders`, `rfqs`, `profile`, dispatch, quote submission, warehouse creation).
- **Actual Wholesale Buyer UI:** Lives as a secondary tab (`WholesaleBuyerScreen.kt`) **inside `:customer:app`**.
- Phase 6 / architecture plan must resolve whether `:wholesaler:app` becomes a buyer-first app (or dual-role buyer + supplier portal behind backend role checks).

### 4.5 Reliability & UX Code Issues

- **`runBlocking` on OkHttp / ViewModel init:** Used in `CustomerRepository.kt`, `MerchantRepository.kt`, `DeliveryRepository.kt`, `WholesalerViewModel.kt`, and `CustomerNavGraph.kt:164` — risks ANRs and deadlocks.
- **Silent exception swallowing:** `CustomerRepository.kt` (`getCart`, `clearCart`, `getOrders`) and `MerchantRepository.kt` (`getProducts`, `deleteProduct`, `getOrders`) swallow all exceptions and return empty results, masking 401/500/offline states.
- **Hardcoded fallback UI data:** `wholesaler/MainActivity.kt:293-294` falls back to `"Malwa Agro & FMCG Distributors"` and `isVerified = true` when profile is null.
- **No `enableEdgeToEdge()`:** Zero occurrences across all 4 apps.
- **Small touch targets:** e.g., `CartScreen.kt:208,218` uses `.size(24.dp)` on `IconButton` (violates 48.dp minimum touch target).
- **Duplicate `SessionManager` instance:** `CustomerNavGraph.kt:162` instantiates a new `SessionManager` inside the `wholesale` composable.
- **Manifest permissions note:**
  - Customer: `INTERNET`, `ACCESS_NETWORK_STATE`, `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`.
  - Merchant: adds `CAMERA` (`required="false"`).
  - Delivery Partner: adds `CAMERA`, `POST_NOTIFICATIONS`.
  - Wholesaler: `INTERNET`, `ACCESS_NETWORK_STATE`.
  - None request prohibited broad storage permissions (`READ_MEDIA_IMAGES` / `READ_EXTERNAL_STORAGE`).

---

## 5. Manifest & Readiness Gap Summary

- **Customer app:** Missing onboarding, registration UI, GPS location permission/address picker, multi-store cart & delivery tier quote, product image galleries, wishlist, recently viewed, notifications center, real saved-address CRUD, support & settings wired to backend.
- **Merchant app:** Missing multi-store selector (if backend returns `user.stores`), real sales reports & commission ledger statements, notifications center, rejection reasons, store availability toggle wired to backend (verify endpoint when backend source is available).
- **Rider app:** Missing `BackHandler`, real GPS location tracking service/permission flow, delivery history screen, notifications center, and strict server-side confirmation checks for every state transition.
- **Wholesaler app:** Currently Seller-only; missing dedicated Wholesale Buyer flow (catalogue browse/search/filter, bulk MOQ selector, cart, order placement/tracking, supplier view) and real notifications.
