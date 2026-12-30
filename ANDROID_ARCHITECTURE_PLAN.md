# EveryBazaar — Android Architecture Plan

**Target Scope:** Four independent native Android apps inside `android-native/`, sharing clean core infrastructure modules while leaving all websites, Admin portal, Cloudflare Workers, and D1 databases unchanged.

---

## 1. Module Structure

Preserve the existing Gradle multi-module root (`android-native/`) and evolve it cleanly into the recommended architecture without unnecessary churn:

```text
android-native/
├── gradle/libs.versions.toml         # NEW: Centralize AGP/Kotlin/Compose/Retrofit versions (no major bump unless verified)
├── core/
│   ├── common/                       # NetworkResult, UiState, Dispatchers, Formatters, BusinessRules constants
│   ├── models/                       # Split monolithic Models.kt into auth/, retail/, merchant/, rider/, wholesale/ DTOs
│   ├── network/                      # Split Retrofit API interfaces per domain; strict env-locked OkHttp; 401 handler; ApiError parser
│   ├── database/                     # Optional Room cache ONLY for non-authoritative local state (recently viewed, local wishlist if no API)
│   ├── authentication/               # Keystore-backed encrypted token storage, SessionManager, AuthEventBus (401/logout)
│   ├── navigation/                   # NEW: Shared type-safe navigation contracts / transition helpers
│   ├── designsystem/                 # Web-faithful EveryBazaarTheme (Navy #0B1F3B, Orange #F5B82E, Green #10B981, Inter/Manrope), shapes, BrandLogos
│   ├── ui/                           # NEW: Shared EveryBazaarTopBar, LocationPill, ProductCard, QuantityStepper, Empty/Error/Loading views, Auth screens
│   └── utilities/                    # NEW: LocationPermissionHelper, ImageUrlResolver (env-injected), validators, date/currency utils
├── customer/app/                     # com.everybazaar.customer (Consumer app)
├── merchant/app/                     # com.everybazaar.seller (Merchant operations app)
├── delivery-partner/app/             # com.everybazaar.delivery (Rider courier app)
└── wholesaler/app/                   # com.everybazaar.wholesale (Wholesale buyer app — confirm dual-role vs buyer-only before Phase 6)
```

---

## 2. Strict Environment Isolation Design

Eliminate all cross-environment fallbacks:

| Build Variant | Allowed `API_BASE_URL` | `IMAGE_BASE_URL` | `ENABLE_HTTP_LOGS` | `ALLOW_DEMO_HINTS` |
| :--- | :--- | :--- | :---: | :---: |
| `staging` | `https://everybazaar-api-dev.everything-local.workers.dev/api/` | Staging web/R2 origin | `true` (redacted Auth headers) | Backend-controlled only |
| `release` (production) | `https://everything-local-api.everything-local.workers.dev/api/` | Production web/R2 origin | `false` (`Level.NONE`) | `false` |
| `debug` | `https://everybazaar-api-dev.everything-local.workers.dev/api/` *(never prod by default!)* | Staging origin | `true` (redacted Auth headers) | `false` in code (no pre-filled passwords) |

**Mandatory Safeguards:**
1. Remove `dynamicUrlInterceptor`'s silent rewrite to `PRODUCTION_BASE_URL`. Each build variant compiles a single immutable `BuildConfig.API_BASE_URL` and `BuildConfig.ENVIRONMENT`.
2. Disable runtime `ServerConfigDialog` host overrides in `staging` and `release` builds (debug-only if kept).
3. Remove all hardcoded `https://everything-local.ayushprakash21.workers.dev` and `http://10.0.2.2:4000` literals from Kotlin code.
4. Remove hardcoded keystore password fallbacks from all 4 `build.gradle.kts` files; fail build closed if signing properties/env vars are missing for release signing.
5. Align `network_security_config.xml` across all 4 apps (strict HTTPS `cleartextTrafficPermitted="false"` in `main`; restrict `debug` cleartext strictly to `10.0.2.2`/`127.0.0.1`/`localhost` — no global `base-config cleartextTrafficPermitted="true"`).
6. Enable R8/ProGuard (`isMinifyEnabled = true`) carefully on `release` with explicit `kotlinx.serialization` & Retrofit keep rules, once staging builds pass.
7. Run a post-build check (scripted APK/DEX inspection) verifying `staging` APKs contain **zero** references to the production API hostname and `release` APKs contain **zero** references to staging hostnames or demo credentials.

---

## 3. Networking, Auth & State Architecture

- **No `runBlocking`:** Maintain an in-memory `AtomicReference<String?>` / `StateFlow` token snapshot inside `SessionManager` (hydrated asynchronously on startup) so OkHttp interceptors read auth tokens and `x-store-id` non-blockingly.
- **Role-Aware Encrypted Storage:** Encrypt session tokens using Android Keystore (AES-GCM encrypting Preferences DataStore or `EncryptedSharedPreferences`). Keep `data_extraction_rules.xml` & `backup_rules.xml` exclusions.
- **Typed Requests & Responses:** Replace all `Map<String, String>` Retrofit bodies with `@Serializable` data classes matching exact JSON types (numbers as `Int`/`Double`, booleans as `Boolean`).
- **Centralized Error Handling:**
  - Parse backend `{ error, message }` envelopes into typed `AppError` (`Network`, `Unauthorized`, `Forbidden`, `Validation`, `NotFound`, `Server`, `Unknown`).
  - Handle HTTP `401` by emitting a session-expired event through `AuthEventBus` -> clearing session -> routing back to Login with a friendly message.
  - Handle HTTP `403` by showing role/permission error without wiping valid credentials unnecessarily.
  - Never swallow repository exceptions into empty lists or empty carts.
- **Dependency Injection:** Lightweight manual `AppContainer` per app (`Application` subclass) passing `SessionManager`, `NetworkClient`, typed API interfaces, and repositories into ViewModels via `ViewModelProvider.Factory` (zero annotation-processor bloat).
- **Navigation:** Standardize all 4 apps on **Navigation Compose** with `@Serializable` type-safe routes (fixing `DeliveryApp` enum state switching and `Wholesaler` tab-int state switching, and guaranteeing system Back works properly everywhere).
- **Edge-to-Edge & Accessibility:** Call `enableEdgeToEdge()` in every `MainActivity`, apply `Scaffold` `contentWindowInsets` and `navigationBarsPadding()` properly, enforce `>= 48.dp` touch targets, meaningful `contentDescription`s, and `widthIn(max = 600.dp)` responsive bounds for larger screens/tablets.

---

## 4. Visual Design System Alignment (`:core:designsystem`)

Align directly with `client/src/theme/tokens.ts`:
- **Color Palette:** Primary Navy `#0B1F3B`, Deep Dark `#071529`, Accent Orange `#F5B82E` (pressed `#E0A31D`), Success Green `#10B981` (`#ECFDF5`), Background `#F3F4F6`, Card `#FFFFFF`, Subtle `#F9FAFB`, Border `#E5E7EB`, Primary Text `#0B1F3B`, Secondary Text `#6B7280`, Muted `#9CA3AF`, Error `#EF4444`, Warning `#F59E0B`, Info `#3B82F6`.
- **Per-App Identity (matching web portal):**
  - Customer: Navy `#0B1F3B` + Orange `#F5B82E` + Emerald `#10B981`
  - Merchant: Navy `#0B1F3B` + Storefront Orange `#EA580C` / `#F5B82E`
  - Rider: Navy `#0B1F3B` + Courier Blue `#0284C7` + Online Green `#10B981`
  - Wholesale: Navy `#0B1F3B` + Gold `#F5B82E`
- **Typography:** Bundle **Manrope** (headings/numbers) and **Inter** (body/UI) locally via `res/font/` (`font-util` — no Downloadable Fonts).
- **Shapes:** `RoundedCornerShape` tokens matching web `6/8/12/16/20/24.dp`.
- **States:** Shared `LoadingSkeleton`, `EmptyStateCard`, `ErrorBannerWithRetry`, `StatusChip` components matching web visual language.

---

## 5. Phased Implementation Plan (After Approval & Full Repo Import)

| Phase | Deliverable | Gate |
| :--- | :--- | :--- |
| **Phase 2** | Shared foundation (`libs.versions.toml`, `:core:designsystem` matching web tokens, encrypted `:core:authentication`, env-isolated `:core:network`, split `:core:models`, `:core:ui`, `:core:utilities`). | Verify `:core:*` and all 4 app shells compile cleanly; DEX/config URL check. |
| **Phase 3** | **EveryBazaar Customer** rebuild (Auth, GPS/Address, Home, Storefront, Search/Filters, Product Detail + Gallery, Multi-Store Cart, Checkout/COD, Orders/Tracking, Account/Profile/Settings, local Wishlist/Recently Viewed clearly documented if backend lacks API). | All Customer unit tests + staging API integration. |
| **Phase 4** | **EveryBazaar Merchant** rebuild (Auth/Onboarding/Tracking, Store selector, Dashboard, Availability/Profile, Catalogue/CRUD/ML Kit Barcode/Image upload, Inventory/Stock/Pricing, Orders/Fulfillment, Analytics/Statements, Settings). | Cross-tenant check + staging API integration. |
| **Phase 5** | **EveryBazaar Rider** rebuild (OTP Auth, Onboarding/Verification status, Dashboard, Online toggle, Offers accept/reject, Pickup + Delivery OTP workflow, Location/Navigation handoff, History, Earnings/Settlements, Profile). | Strict server-confirmed transitions + staging API integration. |
| **Phase 6** | **EveryBazaar Wholesale** rebuild (Resolve Buyer vs Supplier scope; build Buyer catalogue/search/MOQ/tiered pricing/cart/checkout/orders/tracking/suppliers + preserve Supplier console if dual-role). | Independent wholesale workflows on staging. |
| **Phase 7** | Full lifecycle regression testing (Customer -> Merchant -> Rider) + Wholesale E2E against staging API. | Pass with zero DEMO/LIVE mixing. |
| **Phase 8** | Staging APKs certification (package IDs, versions, signing, DEX env audit, cold launch, screen sizes `360x800`, `390x844`, `412x915`, tablet, physical device test checklist). | Physical device testing explicitly required before claiming pass. |
