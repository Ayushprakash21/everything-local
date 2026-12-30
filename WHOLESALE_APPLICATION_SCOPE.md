# EveryBazaar Wholesale — Application Scope & Supplier Console Placement

**Date:** 2026-12-30  
**Target Scope Decision (Phase 2 Approved):** `EveryBazaar Wholesale` (`:wholesaler:app`, `com.everybazaar.wholesale`) is designated as **Wholesale Buyer only** for the redevelopment target.

---

## 1. Current State in Repository (Preserved Unchanged)

The existing Android module `:wholesaler:app` (`applicationId = "com.everybazaar.wholesale"`) currently implements the **Wholesaler Supplier Console** (`AppRole.WHOLESALER_SELLER`), NOT the Wholesale Buyer experience:

- **Current Screens Preserved Intact:**
  - `OverviewScreen.kt` (supplier KPI metrics, warehouse switcher)
  - `ProductsScreen.kt` (supplier catalog management, MOQ/pricing)
  - `OrdersScreen.kt` (incoming B2B orders & fulfillment)
  - `RfqsScreen.kt` (incoming quote requests & responses)
  - `ProfileScreen.kt` (supplier profile, verification status, warehouses)
  - `WholesalerOnboardingScreen` inside `MainActivity.kt`
- **Meanwhile, Wholesale Buyer UI currently lives inside `:customer:app`:**
  - `android-native/customer/app/src/main/java/com/ayushp0021/everythinglocal/ui/WholesaleBuyerScreen.kt` (tabs: Catalogue, Cart, Orders, RFQs)
  - Linked as the `"wholesale"` bottom navigation tab inside `CustomerNavGraph.kt`.

---

## 2. Phase 2 Actions Taken

Per Phase 2 instructions:
- **Zero Supplier Console code was deleted, renamed, or silently converted.**
- `:wholesaler:app` received only shared foundation and security remediation:
  - Wired to `EnvironmentConfig` (`DEBUG`/`STAGING`/`PRODUCTION`), `NetworkClient`, `SessionManager` (encrypted token storage, no `runBlocking`), `AuthEventBus` session expiry handling, `ImageUrlResolver.configure(...)`, `enableEdgeToEdge()`, and `EnvironmentBanner`.
  - Removed pre-filled demo wholesaler credentials from `MainActivity.kt`.
  - Replaced hardcoded legacy `ayushprakash21.workers.dev` image URLs in `ProductsScreen.kt` and `RfqsScreen.kt` with `ImageUrlResolver.resolve(...)`.
  - Replaced hardcoded fallback supplier business name and `isVerified = true` default in `MainActivity.kt:293-294` with neutral `"Supplier Console"` / `false`.
  - Added strict HTTPS `everything-local.workers.dev` to `src/main/res/xml/network_security_config.xml` and created restricted `src/debug/res/xml/network_security_config.xml`.
- Inside `:customer:app`, `WholesaleBuyerScreen` was cleaned up to reuse the shared `EverythingLocalApi` / `SessionManager` instead of instantiating a duplicate `SessionManager` and `NetworkClient` with `runBlocking`.

---

## 3. Recommended Future Placement (Decision Required Before Phase 3)

Because `client/src/views/wholesale/` is missing from the truncated GitHub import, we cannot verify every web Wholesale Buyer or Supplier Console workflow yet. Three clean architectural options exist for Phase 3+:

| Option | Placement | Trade-Offs |
|---|---|---|
| **A (Recommended)** | Move `WholesaleBuyerScreen` workflows into `:wholesaler:app` (`com.everybazaar.wholesale`) and archive/move the existing Supplier Console into a separate internal/partner module (e.g., `:supplier:app` or feature module `com.everybazaar.supplier`) | Cleanly honors the "Wholesale Buyer only" target for `EveryBazaar Wholesale` while preserving 100% of existing Supplier Console work |
| **B** | Keep Supplier Console in `:wholesaler:app` and build a new dedicated Gradle app module `:wholesale-buyer:app` | Zero disruption to any existing Play Store track currently using `com.everybazaar.wholesale` for suppliers |
| **C** | Retain Supplier Console on web/Android and expose Wholesale Buyer solely as a tab inside `:customer:app` (current live state) | Minimal app footprint, but does not satisfy the goal of four independent Android apps with a dedicated Wholesale Buyer app |

**Key Question Before Implementation:** Confirm whether `com.everybazaar.wholesale` is already published/assigned to supplier users on Google Play. That determines whether Option A or Option B is safer for release compatibility.
