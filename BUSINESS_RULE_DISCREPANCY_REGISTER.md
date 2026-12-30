# EveryBazaar — Business Rule Discrepancy Register

**Date:** 2026-12-30  
**Policy for Phase 2:** Do **not** silently alter backend business logic or override server-generated totals/quotes. All discrepancies below require authoritative verification against the missing `worker/` / `server/` source code and product owner sign-off before Phase 3 enforcement.

---

## 1. Retail Minimum Order Value (MOV)

| Source | Value | Evidence |
|---|---|---|
| Intended Retail Specification | **₹199** (`19900` paise) | User brief / Phase 2 approval prompt |
| Web Customer App (`CartContext.tsx`) | **₹299** (`29900` paise) | `client/src/context/CartContext.tsx` lines 39, 55–56, 60, 224 |
| Web Customer App (`CartCheckoutDrawer.tsx`) | **₹299** (`29900` paise) | `client/src/views/customer/CartCheckoutDrawer.tsx` lines 282, 289, 297 |
| Android Models (`Models.kt`) | **₹299** (`29900` paise) | `android-native/core/models/src/main/java/com/ayushp0021/everythinglocal/core/models/Models.kt` line 110 |
| Android Customer Cart (`CartScreen.kt`) | **₹299** (`29900` paise) | `android-native/customer/app/src/main/java/com/ayushp0021/everythinglocal/ui/CartScreen.kt` lines 30, 157 |
| Backend Worker (`worker/`) | **UNVERIFIABLE** | Missing due to 1,000-file repository import truncation |

**Phase 2 Action:** Recorded both intended (`19900`) and observed (`29900`) markers in `core/common/.../BusinessRuleConstants.kt` (`RetailRuleDefaults`) with explicit guidance that UIs must render server-returned `subtotalPaise`, `shortfallPaise`, and `meetsMinimumOrderValue`. Existing Android UI logic was left untouched pending backend verification.

---

## 2. Retail Delivery Charge & Pricing Tiers

| Source | Rule | Evidence |
|---|---|---|
| Intended Retail Specification | **₹25** (`2500` paise) | User brief / Phase 2 approval prompt |
| Web Customer App (`CartCheckoutDrawer.tsx`) | **Dynamic 4-tier server quote** (`EXPRESS_20`, `PRIORITY_40`, `STANDARD_60`, `SCHEDULED_120`) via `POST /customer/delivery/quote` | `client/src/views/customer/CartCheckoutDrawer.tsx` lines 109, 141 |
| Android Customer Cart (`CartScreen.kt`) | **Flat ₹25** (`2500` paise) below ₹299 (`29900` paise) | `android-native/customer/app/src/main/java/com/ayushp0021/everythinglocal/ui/CartScreen.kt` line 32 |
| Backend Worker (`worker/`) | **UNVERIFIABLE** | Missing due to 1,000-file repository import truncation |

**Phase 2 Action:** Preserved existing server-generated delivery quote approach. Did **not** replace tiered delivery pricing with a flat fee. `POST /customer/delivery/quote` Retrofit contract verification is deferred to Phase 3 once the full repo/backend spec is available.

---

## 3. Merchant Commission Rate

| Source | Rate | Evidence |
|---|---|---|
| Intended Retail Specification | **5%** | User brief / Phase 2 approval prompt |
| Web Implementation | Server-driven `commissionRatePct` / `commissionPaise` (observed in model/contract audit) | Missing merchant web views prevent full cross-check |
| Android Models (`Models.kt`) | **3.5%** | `android-native/core/models/src/main/java/com/ayushp0021/everythinglocal/core/models/Models.kt` line 206 |
| Android Merchant Onboarding | **3.5%** | `android-native/merchant/app/src/main/java/com/ayushp0021/everythinglocal/merchant/ui/MerchantOnboardingScreen.kt` line 979 |
| Android Store Settings | **3.5%** | `android-native/merchant/app/src/main/java/com/ayushp0021/everythinglocal/merchant/ui/StoreSettingsScreen.kt` line 90 |
| Android Sales Analytics | **3.5%** | `android-native/merchant/app/src/main/java/com/ayushp0021/everythinglocal/merchant/ui/SalesAnalyticsScreen.kt` line 260 |
| Backend Worker (`worker/`) | **UNVERIFIABLE** | Missing due to 1,000-file repository import truncation |

**Phase 2 Action:** Documented discrepancy without rewriting backend or existing merchant screen copy. In Phase 3, Android merchant screens must display server-returned `commissionRatePct` and `commissionPaise` instead of hardcoded client percentages.

---

## 4. API Contract Discrepancies (Observed, Not Modified)

| Endpoint | Discrepancy | Impact |
|---|---|---|
| `GET /auth/me` | Android DTO expects non-null `token`; backend session check may omit `token` | Verify before enforcing token refresh / session validation |
| `GET /customer/cart` | Android model misses top-level server fields (`subtotalPaise`, `shortfallPaise`, `meetsMinimumOrderValue`) | Causes client-side MOV recomputation instead of server authority |
| `POST /customer/cart/items` | Android sends `Map<String, String>` (quantity encoded as string) vs numeric JSON | Risk of strict schema validation failure on Worker |
| Missing Retrofit definitions | `/auth/register-merchant`, `/categories/homepage`, `/location/*`, `/customer/addresses/*`, `/customer/delivery/quote`, `/customer/orders/multi-store` | Cannot be finalized until backend contracts are verified |

---

## 5. Required Sign-Off Before Phase 3

1. Confirm authoritative retail MOV from Worker source or staging API response (`₹199` vs `₹299`).
2. Confirm whether `POST /customer/delivery/quote` 4-tier pricing supersedes the flat `₹25` rule.
3. Confirm authoritative merchant commission rate (`5%` vs `3.5%` vs per-store override).
4. Restore full GitHub import (or supply OpenAPI/Worker contracts) to resolve unverified API schemas.
