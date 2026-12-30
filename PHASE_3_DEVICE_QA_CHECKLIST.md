# EveryBazaar Phase 3 — Physical Device QA Checklist (Customer App)

**Primary Test Device:** OnePlus 10 Pro (Android 14/15 — record exact OS version & screen density)  
**Target Artifact:** `android-native/customer/app/build/outputs/apk/staging/app-staging.apk`  
**Expected SHA256:** `d12f1f834cea9618277b04a4e87abf707494c792ffa5c7fdc12e571bcac54fbe`  
**Backend:** **Staging ONLY** (`https://everybazaar-api-dev.everything-local.workers.dev/api/`)  
**Important:** Do **NOT** test with production accounts or real payment data. Record screenshots and HTTP error payloads for any failure.

---

## 1. Installation & Startup
- [ ] **INST-01:** Verify downloaded APK SHA256 matches `d12f1f834cea9618277b04a4e87abf707494c792ffa5c7fdc12e571bcac54fbe`.
- [ ] **INST-02:** Install staging APK (`adb install -r app-staging.apk` or manual sideload); confirm app label `EveryBazaar Customer` and package `com.everybazaar.customer`.
- [ ] **INST-03:** Confirm non-production `STAGING` environment banner renders cleanly below status bar (edge-to-edge, no overlap with punch-hole camera).
- [ ] **INST-04:** Verify animated splash screen transitions smoothly to 3-slide onboarding on fresh install.
- [ ] **INST-05:** Test Skip and Next/Get Started; force-stop and relaunch to confirm onboarding does **not** reappear.
- [ ] **INST-06:** Confirm encrypted session persistence across app restart after login.

## 2. Authentication (Staging Accounts Only)
- [ ] **AUTH-01:** Register a brand-new staging test customer account; verify validation rejects bad email / invalid 10-digit phone / short password.
- [ ] **AUTH-02:** Log out and sign back in with the staging test account; confirm password visibility toggle works.
- [ ] **AUTH-03:** Attempt login with wrong password; confirm real server error banner displays (no crash or silent failure).
- [ ] **AUTH-04:** Confirm `auth/me` populates Profile name/email cleanly without missing-token crash.
- [ ] **AUTH-05:** Simulate expired/invalid token (or revoke on staging) and verify `AuthEvent.SessionExpired` clears session and shows re-login banner.
- [ ] **AUTH-06:** Confirm zero pre-filled demo credentials and zero production account usage.

## 3. Location & Serviceability
- [ ] **LOC-01:** Tap location pill → trigger GPS permission dialog (`ACCESS_FINE_LOCATION` / `ACCESS_COARSE_LOCATION`).
- [ ] **LOC-02:** Grant permission outdoors/with GPS enabled → verify real coordinates reverse-geocode via `GET /location/reverse`.
- [ ] **LOC-03:** Deny permission → verify clean error message and recovery path via manual PIN entry (no crash, no mock coordinates).
- [ ] **LOC-04:** Test PIN code validation (`GET /location/pincode/{pin}`) with valid Indore PIN (e.g., `452010`) and invalid/unserviceable PIN.
- [ ] **LOC-05:** Verify `GET /location/serviceability` ETA renders on Home header.
- [ ] **LOC-06:** Change location with items in cart → verify `POST /location/validate-cart` displays safety notice if unserviceable without deleting cart items.

## 4. Shopping Flows
- [ ] **SHOP-01:** Home screen loads nearby stores (`GET /customer/stores`), hero banner, category chips, and popular products grid.
- [ ] **SHOP-02:** Category chips filter nearby stores and handle empty/error states gracefully.
- [ ] **SHOP-03:** Search screen debounces queries (`GET /customer/products/search`), clears query, filters by category, and sorts (Relevance, Price ↑/↓, In Stock).
- [ ] **SHOP-04:** Store Detail (`GET /customer/stores/{id}`) displays rating, verified badge, open/closed status, pickup chip, store categories, and catalog.
- [ ] **SHOP-05:** Product Detail renders `HorizontalPager` image gallery, fullscreen zoom dialog, `% OFF` / savings box, stock status, store link, related items, and sticky stepper footer.
- [ ] **SHOP-06:** Verify Wishlist heart toggles persist locally after restart; verify Recently Viewed updates (max 20) and local-only banner is clear.
- [ ] **SHOP-07:** Add item (`POST /customer/cart/items`), increment/decrement via stepper, decrement to `0` to remove, delete item, and clear cart.
- [ ] **SHOP-08:** Add items from **2+ stores** → confirm consolidated multi-store banner and per-store grouping/subtotals.
- [ ] **SHOP-09:** Verify MOV progress bar shows server-authoritative `meetsMinimumOrderValue` / `shortfallPaise` (check `"Verified"` vs `"Est."` label).
- [ ] **SHOP-10:** Verify 4-tier delivery quote selector (`EXPRESS_20`, `PRIORITY_40`, `STANDARD_60`, `SCHEDULED_120`) renders live server fees and disables unfeasible tiers.
- [ ] **SHOP-11:** Attempt checkout **below MOV** or with invalid state → verify server rejection displays exact error banner (never simulates success).
- [ ] **SHOP-12:** Complete valid multi-store checkout (`POST /customer/orders/multi-store`) & COD notice → verify Order Confirmation displays real parent/child order numbers and totals.
- [ ] **SHOP-13:** Verify single-store Store Pickup option (`POST /customer/orders/checkout` with `PICKUP`) when applicable.
- [ ] **SHOP-14:** Order History (`GET /customer/orders`) filters (`All`, `Active`, `Delivered`, `Cancelled`) and pull/button refresh work.
- [ ] **SHOP-15:** Order Detail (`GET /customer/orders/{id}`) renders `OrderEventTimeline` and itemized subtotal/delivery/tax/discount/total breakdown.

## 5. Account & Secondary Features
- [ ] **ACCT-01:** Profile shows accurate user info, Wholesale Buyer entry works cleanly, About dialog opens/closes.
- [ ] **ACCT-02:** Addresses screen supports list, add (validation checks), set default, delete, and "Use Here" (`GET/POST/DELETE/PUT /customer/addresses`).
- [ ] **ACCT-03:** Notifications screen shows real order-derived events (zero fake promos) and preference toggles persist locally.
- [ ] **ACCT-04:** Support & Settings FAQ accordion expands/collapses; clear wishlist/recently viewed works; version `2.0.0` and `STAGING` API URL display accurately.

## 6. Device Quality & Accessibility (OnePlus 10 Pro)
- [ ] **DEV-01:** Soft keyboard (IME) does not obscure inputs or submit buttons on Auth, Search, PIN, and Address forms.
- [ ] **DEV-02:** Screen rotation / foldable-style resize preserves ViewModel state cleanly without crashes.
- [ ] **DEV-03:** App backgrounding and resume (e.g., switching apps during Cart/Checkout) preserves state safely.
- [ ] **DEV-04:** Slow 3G / throttled network shows loading indicators without ANRs or duplicate checkout submits (idempotency check).
- [ ] **DEV-05:** Airplane mode / disconnected network renders clean error states and Retry recovers once online.
- [ ] **DEV-06:** Empty states render cleanly for empty Search, Wishlist, Cart, Orders, Addresses, and Notifications.
- [ ] **DEV-07:** System font scaling (130% / Largest) causes no clipped prices, overlapping badges, or broken nav bar labels.
- [ ] **DEV-08:** TalkBack & touch-target check: all buttons/icons/heart/stepper controls have meaningful descriptions and comfortable ≥ 48.dp tap zones.
- [ ] **DEV-09:** Coil product images load over HTTPS with crisp aspect ratio, graceful category fallback on missing/404 images, and working zoom dialog.
