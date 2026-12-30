# EveryBazaar — Phase 2 Implementation Report (Shared Android Foundation)

**Date:** 2026-12-30  
**Scope:** `android-native/` shared foundation & environment security remediation across the four independent Android applications.  
**Unchanged Scope:** Existing websites (`client/`), Admin web portal, Cloudflare Workers, backend API contracts, D1 schemas/migrations, and deployment configurations were not modified.

---

## 1. Repository & Import Baseline (Known Limitations)

- No local `.git` directory is present in the workspace; branch (`feature/everybazaar-500-products-demo-live`) and commit (`8302399`) remain **unverifiable** locally.
- Workspace import is truncated at 1,000 imported files (stopping alphabetically at `client/src/views/customer/CartCheckoutDrawer.tsx`). Missing directories include `server/`, `worker/`, `wrangler.toml`, `drizzle.config.ts`, `package.json`, `client/package.json`, and web views for merchant, pharmacy, rider, services, and wholesale.
- Only files and API contracts physically present in the workspace were used. No missing Worker behavior, database schemas, or backend API contracts were fabricated.

---

## 2. Applications Maintained

| Application | Gradle Module | Application ID | Target Role | Phase 2 Status |
|---|---|---|---|---|
| EveryBazaar Customer | `:customer:app` | `com.everybazaar.customer` | Customer retail buyer | Wired to shared foundation & hardened |
| EveryBazaar Merchant | `:merchant:app` | `com.everybazaar.seller` | Merchant / store partner | Wired to shared foundation, staging URL fixed |
| EveryBazaar Rider | `:delivery-partner:app` | `com.everybazaar.delivery` | Delivery partner / rider | Wired to shared foundation & hardened |
| EveryBazaar Wholesale | `:wholesaler:app` | `com.everybazaar.wholesale` | Wholesale Buyer (target); Supplier Console currently preserved | Wired to shared foundation; Supplier Console preserved unchanged |

All existing `applicationId`s, `namespace`s, `versionCode = 200`, and `versionName = "2.0.0"` are preserved.

---

## 3. Shared Foundation Implemented

### `:core:common`
- `AppEnvironment.kt` — `AppEnvironment` (`DEBUG`, `STAGING`, `PRODUCTION`), `AppRole`, and fail-fast validated `EnvironmentConfig` (enforces HTTPS outside local debug hosts, rejects staging pointing to `everything-local-api.*`, rejects production pointing to `api-dev`/`staging`, rejects dynamic URL override outside `DEBUG`). Avoids embedding the full production URL literal inside shared code.
- `AppError.kt` — Sealed `AppError` hierarchy (`Network`, `Timeout`, `Unauthorized`, `Forbidden`, `Validation`, `NotFound`, `RateLimited`, `Server`, `Unknown`).
- `Validators.kt` — Shared validation helpers (`isValidEmail`, `isValidIndianMobile`, `isValidEmailOrMobile`, `isValidOtp`, `isValidPincode`, `isValidGstin`, `isValidPassword`, `isValidWholesaleQuantity`, `normalizePhoneDigits`).
- `AppLogger.kt` — Secret-safe log redaction (`redact`, `maskPhone`, `maskEmail`) masking Bearer tokens, JSON secret fields (`password`, `token`, `auth_token`, `otp`, `devOtp`, `secret`, `jwt`), and query/header values.
- `BusinessRuleConstants.kt` — Non-authoritative documentation markers (`RetailRuleDefaults`) separating intended spec values from observed client values without overriding server responses.

### `:core:authentication`
- `AuthEventBus.kt` — Shared event bus emitting `AuthEvent.SessionExpired` and `AuthEvent.LoggedOut`.
- `TokenCipher.kt` — `TokenCipher` interface and `AndroidKeystoreTokenCipher` (AES-256-GCM via Android Keystore). Legacy unencrypted or corrupted tokens return `null` on decrypt, triggering purge and fresh sign-in.
- `SessionManager.kt` — Keystore-encrypted token storage, non-blocking `cachedToken`/`cachedStoreId`/`cachedCustomBaseUrl`, `sessionStateFlow`, `hydrate()`, `handleSessionExpired()`, and automatic cleanup of legacy plaintext tokens.

### `:core:network`
- `ApiErrorParser.kt` — Maps Retrofit/OkHttp exceptions and HTTP status codes (`400`/`422`, `401`, `403`, `404`, `429`, `5xx`) into `AppError` instances while extracting server `error`/`message` JSON text.
- `NetworkClient.kt` — Eliminated silent production/staging fallback URLs. Requires explicit `EnvironmentConfig`. Honors dynamic base-URL overrides **only** when `environment == DEBUG && allowDebugUrlOverride == true`. Sends `X-App-Environment` header, uses `HttpLoggingInterceptor.Level.BASIC` (disabled in production) with `redactHeader` (`Authorization`, `Cookie`, `Set-Cookie`) plus `AppLogger.redact`, and invokes `onUnauthorized`/`onForbidden` callbacks on HTTP 401/403.

### `:core:designsystem`
- Bundled local Google Fonts in `res/font/`: `manrope.ttf` (`R.font.manrope`) and `inter.ttf` (`R.font.inter`).
- `EveryBazaarColors.kt` — Mirrors `client/src/theme/tokens.ts` palette (Navy `#0B1F3B`, Deep Dark `#071529`, Accent Gold `#F5B82E`, Success `#10B981`, Merchant Orange `#EA580C`, Delivery Blue `#0284C7`, Wholesale Forest `#047857`, Services Purple `#7C3AED`, neutral surfaces/borders/text, semantic statuses).
- `EveryBazaarTypography.kt` — `Manrope` for display/headline/title styles and `Inter` for body/label styles.
- `EveryBazaarShapes.kt` — Web-aligned corner radius scale (`6dp`–`20dp`) and `EveryBazaarSpacing` tokens (`4dp`–`32dp`).
- `Theme.kt` — `EveryBazaarTheme(role: AppRole)` applying role-specific primary color schemes while keeping backward-compatible color aliases and `EverythingLocalTheme` for existing screens.
- `ImageUrlResolver.kt` — Removed hardcoded emulator host default; requires explicit `configure(BuildConfig.IMAGE_BASE_URL)` at app startup and enforces HTTPS (except local debug hosts).
- Reusable shared components under `components/`:
  - `EveryBazaarTopBar.kt`
  - `StateViews.kt` (`LoadingView`, `EmptyStateView`, `ErrorStateView`)
  - `StatusBadge.kt`
  - `EnvironmentBanner.kt` (renders only on `DEBUG` and `STAGING`; hidden on `PRODUCTION`)
- Shared navigation conventions under `navigation/`: `NavigationHelpers.kt` (`EveryBazaarNavTab`, `EveryBazaarRoutes`).

### App Integration (Minimal Phase 2 Wiring)
- All 4 `MainActivity.kt` / `WholesalerViewModel.kt` files construct explicit `EnvironmentConfig` from `BuildConfig`, call `enableEdgeToEdge()`, and initialize `ImageUrlResolver.configure(BuildConfig.IMAGE_BASE_URL)`.
- All 4 repositories/ViewModels switched from `runBlocking` token/URL lookups to non-blocking `sessionManager.cachedToken` / `cachedStoreId` / `cachedCustomBaseUrl` and observe `AuthEventBus` `SessionExpired` events.
- `CustomerNavGraph.kt` and `WholesaleBuyerScreen.kt` now share the app's single `SessionManager` and `EverythingLocalApi` instead of creating a duplicate `SessionManager` + `NetworkClient` with `runBlocking`.
- All 4 apps display `EnvironmentBanner` exclusively in non-production builds.
- Existing app screen UIs were **not** rewritten in Phase 2, and the existing Supplier Console in `:wholesaler:app` was preserved intact.

---

## 4. Known Deferred Items (For Phase 3+)

- Full UI parity rebuild of each app's screens against the web design references once the missing web view directories are restored.
- Verification of unimported backend endpoints (`/auth/register-merchant`, `/categories/homepage`, `/location/*`, `/customer/addresses/*`, `/customer/delivery/quote`, `/customer/orders/multi-store`) and existing DTO mismatches (`GET /auth/me` token nullability, `GET /customer/cart` top-level totals, `POST /customer/cart/items` payload types).
- Standalone `EveryBazaar Wholesale` buyer-only UI migration & Supplier Console placement decision (see `WHOLESALE_APPLICATION_SCOPE.md`).
- Deprecation warnings observed during compilation (`Icons.Filled.ArrowBack`, `Icons.Filled.ReceiptLong`, `Icons.Filled.Logout`, `Divider`, `LocalLifecycleOwner`) are non-blocking and deferred to per-app UI rebuilds.
- Provisioning real release signing keys and store metadata outside source control.
