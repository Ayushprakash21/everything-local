# Phase 27 — Initial Repository Audit

**Branch:** `feature/everybazaar-500-products-demo-live`  
**Baseline Commit:** `33c5b0d` (`Phase 26: Android device UAT and release certification`)  
**Protected Production Worker:** `636d100d-20c1-45d7-ba9a-7798e50ffa3f` (verified via `npx wrangler deployments list`)

## Findings Before Source Edits

### 1. Workstream A — Minimum Order Value Consistency
- **Worker API (`server/src/worker.ts`)**: Enforces `19900` paise (`₹199.00`) on merchandise `itemsSubtotalPaise` (excluding delivery charges) in both `GET /api/customer/cart` (`MIN_MOV_PAISE = 19900`, line 739) and `POST /api/customer/orders/multi-store` (`itemsSubtotalPaise < 19900`, line 1633).
- **Web Client (`client/src/context/CartContext.tsx`)**: Uses `19900` paise (`₹199`), **except** `client/src/views/customer/CartCheckoutDrawer.tsx:331` still computes progress bar width against `29900` (`(subtotalPaise / 29900) * 100`).
- **Kotlin Customer App**:
  - `android-native/customer/app/.../ui/CartScreen.kt:30` hardcodes `val minOrderPaise = 29900 // ₹299`.
  - `android-native/core/models/.../Models.kt:110` defaults `minOrderValuePaise: Int = 29900`.

### 2. Workstream B — Android Staging Environment Hardening (`NetworkClient.kt`)
- `android-native/core/network/.../NetworkClient.kt` defines:
  - `DEFAULT_BASE_URL = "https://everything-local-api.everything-local.workers.dev/api/"`
  - `PRODUCTION_BASE_URL = "https://everything-local-api.everything-local.workers.dev/api/"`
  - `STAGING_BASE_URL = "https://everybazaar-api-dev.everything-local.workers.dev/api/"`
- Line 44 (`if (isDebug) baseUrlProvider() else PRODUCTION_BASE_URL`) silently falls back to production whenever `isDebug == false`, and line 130 initializes Retrofit with `DEFAULT_BASE_URL`.
- Although `CustomerRepository.kt:18` overrides `baseUrlProvider` with `BuildConfig.API_BASE_URL` (staging) and `BuildConfig.DEBUG` is `true` for the `staging` buildType (`initWith(debug)`), the production URL constants remain compiled into staging DEX and any non-debug caller would silently hit production.

### 3. Workstream C — Customer Order-History Reconciliation
- `server/src/workerRoutes/deliveryPartner.ts:938-957` recalculates `ParentOrder.status` from non-cancelled/non-rejected `MerchantChildOrder`s: sets `DELIVERED` + `paymentStatus = 'PAID'` when all required children are `DELIVERED`, or `PARTIALLY_FULFILLED` when some are `DELIVERED`.
- `server/src/worker.ts:2071-2130` (`GET /api/customer/orders`) queries all `parentOrder` and legacy `order` rows for `customerId = user.id`, sorts descending by `createdAt`, and returns `{ orders }`.
- Phase 26 `step11_customerSeesDelivered` failed in the probe script because the script checked `custFinal.json?.parentOrders` instead of `custFinal.json?.orders`. Additionally, `GET /api/customer/orders` currently lacks explicit `limit`/`offset` pagination metadata (`total`, `hasMore`).
