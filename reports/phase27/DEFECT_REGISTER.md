# Phase 27 — Defect Register

| ID | Severity | Module | Root Cause | Fix | Retest Result |
| :--- | :---: | :--- | :--- | :--- | :--- |
| P27-01 | **Medium** | `android-native` (`CartScreen.kt`, `Models.kt`) & `client` (`CartCheckoutDrawer.tsx`) | Hardcoded `29900` (`₹299`) MOV instead of authoritative `19900` (`₹199`) | Updated Kotlin `CartScreen.kt`, `Models.kt`, and web `CartCheckoutDrawer.tsx` to `19900` / `₹199` | **Closed (PASS)** |
| P27-02 | **High** | `android-native/core/network/NetworkClient.kt` & `WholesaleBuyerScreen.kt` | `NetworkClient` defaulted `isDebug=false` -> `PRODUCTION_BASE_URL` fallback, and `WholesaleBuyerScreen` omitted `isDebug`, routing staging Wholesale traffic to production | Removed `PRODUCTION_BASE_URL`/`DEFAULT_BASE_URL` constants, required `baseUrlProvider` with fail-fast validation, passed `BuildConfig.DEBUG` in `WholesaleBuyerScreen` | **Closed (PASS — `DEX_HAS_PROD_URL=False`)** |
| P27-03 | **Low** | `server/src/worker.ts` & Phase 26 probe | `GET /api/customer/orders` returned `{ orders }` without pagination metadata; Phase 26 script checked `parentOrders` only | Added optional `?limit=&offset=` pagination + deterministic sort tie-breaker; fixed probe check | **Closed (PASS — `step11=true`)** |

Zero Critical, High, Medium, or Low Phase 27 defects remain open.
