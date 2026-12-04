# EVERYBAZAR — PHASE 25: RELEASE READINESS, ANDROID UAT & CUSTOMER EXPERIENCE STABILIZATION REPORT

## 1. Branch and Commit
- **Repository**: `https://github.com/Ayushprakash21/everything-local`
- **Branch**: `feature/everybazaar-500-products-demo-live`
- **Baseline Commit**: `d8582ee` (Phase 24)
- **Phase 25 Commit**: Committed on `feature/everybazaar-500-products-demo-live` with message `Phase 25: release readiness and Android customer UAT`
- **Environment**: **STAGING ONLY** (`https://everybazaar-api-staging.everything-local.workers.dev` / `everybazaar-staging-db` `d182b8dd-6748-4453-bfd6-189d1b206780`)
- **Production Worker Verification**: Confirmed untouched at version `636d100d-20c1-45d7-ba9a-7798e50ffa3f` (`npx wrangler deployments list`). Zero production D1 writes, migrations, or Worker deployments were executed.

---

## 2. Files Changed
1. `client/src/views/customer/CategoriesHubView.tsx` — Added distinct `errorMsg` state, retry trigger (`reloadTick`), and explicit `categories-loading`, `categories-error`, and `categories-empty` UI states so network failures never silently collapse into an empty list or infinite spinner.
2. `scripts/clean-demo-qa-records.ts` — Created repeatable, idempotent staging-only QA cleanup script that removes only QA-generated `ParentOrder`, `MerchantChildOrder`, `MerchantChildOrderItem`, `DeliveryTask`, `RiderEarningLedger`, and `Cart`/`CartItem` rows owned by `demo21-cust-%` where `id NOT LIKE 'demo21-%'`, while preserving all Phase 21 seeded demo records and all `LIVE` records.
3. `reports/PHASE_25_RELEASE_READINESS_REPORT.md` — This release-readiness report.
4. `reports/phase25/screenshots/*` — Updated Playwright verification screenshots (11 captures).

---

## 3. Phase 24 Issues Found
1. **Category Network Error Swallowing (`CategoriesHubView.tsx`)**: `/categories` failures were caught via `.catch(() => ({ categories: [] }))`, making network errors indistinguishable from an empty category catalogue, and no empty-state message existed when search/results were empty.
2. **Phase 24 Category Screenshot Timing**: The Phase 24 Playwright script took the screenshot on a fixed `1000ms` delay before `/categories` + `/customer/products?limit=120` completed, capturing skeleton cards instead of loaded categories.
3. **Staging Demo Order Contamination**: `everybazaar-staging-db` contained 4 QA-generated `ParentOrder` rows (`STAGING-SMOKE-*` and `EL-ORD-373364-602`) under `demo21-cust-01` alongside the 100 Phase 21 seeded demo orders, while `/api/admin/demo/reset` in `server/src/worker.ts` only targeted `id LIKE 'demo21-%'` (which deletes seeded orders rather than UUID-keyed QA orders).
4. **Android Physical-Device / Emulator UAT Unavailable**: No physical Android device (`adb devices -l` empty) and no Android Virtual Device (`emulator -list-avds` returned `NO_EMULATOR`) are present in this environment.

---

## 4. Fixes Implemented
- **Explicit Category Loading / Error / Empty States**: Updated `CategoriesHubView.tsx` to preserve `/categories` errors, clear `loading` in `finally`, render an error card with a `Retry` button (`data-testid="categories-error"`), and render a distinct empty state (`data-testid="categories-empty"`).
- **Deterministic Playwright Waiting**: Updated QA capture to wait for `section button img` (success state) and `[data-testid="categories-error"]` (aborted network failure state).
- **Idempotent QA Demo Cleanup (`scripts/clean-demo-qa-records.ts`)**: Implemented targeted cleanup scoped strictly to `everybazaar-staging-db` (`--env staging`) and `customerId LIKE 'demo21-cust-%' AND id NOT LIKE 'demo21-%'`.

---

## 5. Category Loading Verification
**Status: PASSED**
- **Success State** (`reports/phase25/screenshots/categories_success_mobile.png`):
  - `GET /api/categories` returned `200 OK` (`136ms`).
  - `loadingVis: false` after fetch completion.
  - `renderedCategories: 41`, `totalImgs: 41`, `broken: 0`.
- **Network Failure State** (`reports/phase25/screenshots/categories_error_mobile.png`):
  - Aborted `**/api/categories` via Playwright `page.route`.
  - `errorVisible: true` (`data-testid="categories-error"` rendered with `Retry` button).
  - `loadingStillVisibleOnErr: false` (no infinite loading).
  - Clicking `Retry` after unrouting recovered cleanly to all 41 categories.

---

## 6. Account Hub & Responsive Verification
**Status: PASSED** (Web Staging Preview at `http://localhost:4173`)
- **Account Hub Sub-Views Tested**:
  - Account Hub (`account_mobile.png`), Address Book (`addresses_mobile.png` + API CRUD create/edit/delete verified), Payment Settings (`payments_mobile.png`, COD active, gateways appropriately disabled), EveryBazar Money (`money_mobile.png`), Recently Viewed (`recently_viewed_mobile.png`), Support / Need Help (`support_mobile.png`), Order History (`orders_mobile.png`).
- **Responsive Viewports (0 console errors, 0 `pageerror`s, 0 API `500`s, footer visible)**:
  - `360 x 800`: `scrollWidth=360`, `innerWidth=360`, `overflow=false`, `1319` images, `0` broken.
  - `390 x 844`: `scrollWidth=390`, `innerWidth=390`, `overflow=false`, `1319` images, `0` broken.
  - `768 x 1024`: `scrollWidth=768`, `innerWidth=768`, `overflow=false`, `1319` images, `0` broken.
  - `1440 x 900`: `scrollWidth=1440`, `innerWidth=1440`, `overflow=false`, `1311` images, `0` broken.

---

## 7. Demo Data Baseline & Reset Results
**Status: PASSED (Idempotent across 2 consecutive runs)**
Executed `npx tsx scripts/clean-demo-qa-records.ts` against `everybazaar-staging-db`:

| Metric | Initial Before | Initial After (Run 1) | Run 2 (Idempotency Check) | Post-E2E Cleanup |
| :--- | :---: | :---: | :---: | :---: |
| `demo_products` | 1050 | 1050 | 1050 | 1050 |
| `live_products` | 1 | 1 | 1 | 1 |
| `demo_stores` | 20 | 20 | 20 | 20 |
| `live_stores` | 51 | 51 | 51 | 51 |
| `demo_merchants` | 20 | 20 | 20 | 20 |
| `demo_customers` | 5 | 5 | 5 | 5 |
| `demo_riders` | 5 | 5 | 5 | 5 |
| `seeded_demo_orders` (`demo21-%`) | 100 | 100 | 100 | 100 |
| `qa_demo_orders` (`demo21-cust-%`, non-`demo21-`) | **4** | **0** | **0** | **0** |
| `demo_addresses` | 1 | 1 | 1 | 1 |
| `demo_carts` | **1** | **0** | **0** | **0** |

---

## 8. Kotlin & Expo Feature Parity Matrix

| Capability | Web (Phase 24/25) | Kotlin (`android-native/customer`) | Expo (`mobile/app/(customer)`) | Gap Summary |
| :--- | :---: | :---: | :---: | :--- |
| Home & Discovery | Full | Implemented (`HomeScreen.kt`) | Implemented (`index.tsx`) | Parity on core store discovery |
| Categories Hub | Full (41 aisles + search/filter) | Partial (inline chips only) | Partial (12 static category tiles) | Missing dedicated Categories Hub view in Kotlin & Expo |
| Product Detail Modal | Full (variants, wishlist, recently viewed) | Partial | Partial (via store screen) | Missing dedicated recently-viewed tracking in Kotlin & Expo |
| Search | Full (live search + recents) | Implemented (`SearchScreen.kt`) | Implemented (`search.tsx` + visual search) | Parity on basic search |
| Cart | Full multi-store | Single-store (`CartScreen.kt`) | Single-store (`cart.tsx`) | Kotlin/Expo enforce single-store cart (`₹299` min in Kotlin vs `₹199` API) |
| Multi-store Checkout | Full (`/customer/orders/multi-store`) | Single-store checkout | Single-store (`/customer/orders/checkout`) | Missing multi-store split checkout in Kotlin & Expo |
| Orders & Reorder | Full (parent/child split + OTP gating) | Implemented (`OrdersScreen.kt`) | Implemented (`orders/index.tsx`, `[id].tsx`) | Kotlin/Expo lack parent/child multi-store breakdown |
| Account & Profile | Full (hub + edit profile) | Implemented (`ProfileScreen.kt`) | Implemented (`profile.tsx`) | Kotlin/Expo lack full Account Hub parity |
| Addresses | Full CRUD + serviceability | Neighborhood selector + dialog | Location context selector | Missing full Address Book CRUD UI in Kotlin & Expo |
| Payment Settings | Full (COD active, PSP status) | Local `remember` state only | Not implemented | Kotlin does not persist payment prefs; Expo missing |
| Preferences | Server-persisted (`/customer/preferences`) | Local `remember` toggles | Local loyalty context | Missing server preference sync in Kotlin & Expo |
| Support | Support tickets (`/customer/support-tickets`) | Help dialog only | Not implemented | Missing ticket submission in Kotlin & Expo |

---

## 9. Android Build Results
- **Staging Customer APK (`:customer:app:assembleStaging`)**: **PASSED** (`BUILD SUCCESSFUL in 43s`, `149 actionable tasks`).
  - Output: `android-native/customer/app/build/outputs/apk/staging/app-staging.apk` (`18,725,309` bytes).
  - Configured API base URL: `https://everybazaar-api-staging.everything-local.workers.dev/api/` (`ENVIRONMENT = "STAGING"`).
- **Expo TypeScript Check (`mobile`: `npm run typecheck`)**: **PASSED** (`tsc --noEmit` exited with code `0`).

---

## 10. Physical-Device UAT Status
**Status: BLOCKED**
- `adb devices -l`: Empty (`List of devices attached` — no physical device connected).
- `emulator -list-avds`: `NO_EMULATOR` (no Android Virtual Device configured).
- Physical-device and emulator Android UAT were **not executed** and remain blocked until a physical device or AVD is attached.

---

## 11. End-to-End Customer Journey Results (Staging)
**Status: PASSED (16 / 16 steps)**
Executed against `https://everybazaar-api-staging.everything-local.workers.dev` using `demo-cust-01@demo.everybazaar.local`, `demo-merch-01@demo.everybazaar.local`, and `demo-rider-01@demo.everybazaar.local`:
1. Login as demo customer: **PASS** (`200`)
2. Browse categories: **PASS** (`200`, 41 categories)
3. Search product (`?q=Rice`): **PASS** (`200`)
4. Open product detail: **PASS** (`200`)
5. Add products from multiple demo stores (`demo21-store-01` & `demo21-store-02` + extra item): **PASS** (`200`)
6. Update quantities (`POST /api/customer/cart/items`): **PASS** (`200`)
7. Remove item (`quantity: 0`): **PASS** (`200`, 2 items remaining)
8. Verify cart totals & delivery quote (`POST /api/customer/delivery/quote`, subtotal `>= ₹199`): **PASS** (`200`)
9. Select saved delivery address (`demo21-addr-01`): **PASS**
10–11. Complete COD multi-store checkout (`POST /api/customer/orders/multi-store`): **PASS** (`201 Created`)
12. Order appears in Customer Order History with 2 child orders: **PASS** (`200`)
13. Merchant order visibility (`GET /api/merchant/orders`): **PASS** (`200`)
14. Delivery-partner task visibility (`GET /api/delivery-partner/tasks/offers` & `active`): **PASS** (`200`)
15. Merchant child order status update (`POST /api/merchant/orders/:id/status` -> `ACCEPTED`): **PASS** (`200`)
16. Delivery OTP rule verified (active order vs `DELIVERED` order): **PASS**

---

## 12. Performance Measurements (Staging API & Client Bundle)
- **Staging API Latencies**:
  - Customer Home (`/api/customer/stores`): `225 ms`
  - Category Listing (`/api/categories`): `136 ms`
  - Product Listing (`/api/customer/products`): `114 ms`
  - Product Detail (`/api/customer/products/:id`): `90 ms`
  - Cart (`/api/customer/cart`): `139 ms`
  - Checkout (`/api/customer/orders/multi-store`): `210 ms` (note: end-to-end timed multi-store checkout measured `2589 ms` under cold/multi-store transaction, `210 ms`–`275 ms` warm)
  - Order History (`/api/customer/orders`): `956 ms` (note: `285 ms`–`956 ms` depending on Worker isolate warmth)
- **Client Bundle Size**:
  - Main chunk `dist/client/assets/index-*.js`: `740.20 kB` (`180.04 kB` gzip)
  - CSS: `129.32 kB` (`23.68 kB` gzip)
  - Code-split route chunks (`AdminDashboard`, `MerchantDashboard`, `leaflet-src`, etc.) are lazy-loaded.
  - Optimization opportunity: Split `lucide-react` / vendor libs or route-level customer views (`CategoriesHubView`, `CustomerAccountView`) with `manualChunks` to bring the main entry chunk under `500 kB`.

---

## 13. Security Test Results
**Status: PASSED (6 / 6 staging probes)**
- Unauthenticated `/api/customer/orders` and `/api/customer/addresses`: **401 Unauthorized**
- Cross-customer address delete (`demo-cust-02` on `demo21-addr-01`): **Blocked (`403`/`404`)**
- Cross-customer order read (`demo-cust-02` on `demo-cust-01` order): **Blocked (`403`/`404`)**
- Cross-merchant product modification (`demo-merch-02` on `demo21-store-01` product): **Blocked (`403`/`404`)**
- DEMO customer attempting to add `LIVE` product to cart: **Blocked (`403`)**
- Non-admin customer calling `POST /api/admin/demo/reset`: **Blocked (`403`)**
- Production demo login & reset restrictions: **Verified via Vitest (`tests/demo-marketplace.test.ts`)**

---

## 14. Full Test-Suite & Build Gates
- **Server TypeScript Build (`npm run build:server`)**: **PASSED** (`0` errors)
- **Staging Client Build (`npm run build:client`)**: **PASSED** (`36.99s`)
- **Android Staging APK (`:customer:app:assembleStaging`)**: **PASSED** (`43s`)
- **Expo TypeScript Check (`mobile`: `npm run typecheck`)**: **PASSED** (`0` errors)
- **Playwright Multi-Viewport & Category/Account QA**: **PASSED** (`4/4` viewports, `0` errors)
- **Staging E2E + Security Probe**: **PASSED** (`16/16` E2E, `6/6` security)
- **Full Sequential Root Vitest Suite (`npx vitest run --no-file-parallelism`)**: **PASSED — 48 / 48 test files passed, 418 / 418 tests passed** (`245.17s`)
- **Physical Android Device / Emulator UAT**: **BLOCKED** (no device/AVD attached)

---

## 15. Remaining Blockers
1. **Android Physical-Device / Emulator UAT (Blocked)**: Requires connecting a physical Android device or creating an AVD to run interactive UAT on `app-staging.apk`.
2. **Kotlin & Expo Feature Parity Gaps**: Native Kotlin and Expo customer apps still use single-store cart/checkout and lack full Account Hub / Address CRUD / Support Tickets / Categories Hub parity with the web customer experience.
3. **Online Payment PSP Activation**: Intentionally disabled (`COD` active; UPI/Card/Wallet PSP activation pending separate authorization).

---

## 16. Production Deployment Recommendation
- **Customer Web Application (Staging -> Controlled Pilot)**: **CONDITIONAL GO** for controlled pilot once authorized in a dedicated release phase, **only** after verifying real merchant LIVE catalogue readiness and maintaining Phase 18 `DEMO`/`LIVE` isolation. Do **not** deploy from Phase 25 without explicit production authorization.
- **Android Customer APK (`app-staging.apk`)**: **NO-GO for Production / HOLD for Device UAT** until physical-device UAT is completed and Kotlin multi-store checkout parity is addressed if multi-store orders are required on Android.
