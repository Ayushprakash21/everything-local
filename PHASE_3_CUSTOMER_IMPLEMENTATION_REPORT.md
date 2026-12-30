# EveryBazaar Phase 3 — Customer Android Implementation Report

## 1. Scope & Non-Negotiable Boundaries
- **Target module:** `android-native/customer/app/` (`com.everybazaar.customer`, v2.0.0 build 200)
- **Additive shared contract updates only:**
  - `android-native/core/models/src/main/java/com/ayushp0021/everythinglocal/core/models/Models.kt`
  - `android-native/core/network/src/main/java/com/ayushp0021/everythinglocal/core/network/EverythingLocalApi.kt`
- **Unchanged components (preserved intact):**
  - Existing Customer, Merchant, Rider, Wholesale, and Admin websites (`client/`)
  - Cloudflare Workers, D1 schemas, backend API contracts, and business logic
  - Preserved Supplier Console (`:wholesaler:app`), Merchant app (`:merchant:app`), and Rider app (`:delivery-partner:app`)
- **Environment:** Staging API exclusively (`https://everybazaar-api-dev.everything-local.workers.dev/api/`).

## 2. Implemented Functional Areas (17 / 17)
| # | Area | Implementation | Backend / Storage |
|---|------|----------------|-------------------|
| 1 | Splash & onboarding | `EveryBazaarSplashScreen(CUSTOMER)` → 3-slide `OnboardingScreen` (Skip + Get Started) | Local DataStore (`onboarding_done`) |
| 2 | Login & registration | `AuthScreen` (Sign In / Register tabs, `Validators`, password visibility toggle, zero demo creds, `SessionManager` `AuthEventBus` expiry banner) | `POST auth/login`, `POST auth/register`, `GET auth/me` |
| 3 | Location permissions & selection | `LocationPickerSheet` with `RequestMultiplePermissions` GPS flow via real `LocationManager` (no mock coords), PIN code check, saved & recent locations | `GET location/reverse`, `GET location/pincode/{pin}`, `GET location/serviceability`, `POST location/validate-cart` |
| 4 | Home & store discovery | `HomeScreen` (compact brand header, location/ETA pill, wishlist/notification/cart badges, hero banner, category chips, recently viewed rail, nearby stores, popular product grid) | `GET customer/stores` |
| 5 | Categories & product search | `SearchScreen` (320 ms debounced query, category chips, sort controls: Relevance / Price ↑ / Price ↓ / In Stock First) | `GET customer/products/search` |
| 6 | Product details & gallery | `ProductDetailScreen` (`HorizontalPager` gallery + fullscreen zoom dialog, `% OFF`/savings box, stock pill, store link, similar products, sticky quantity footer) | Store/search `Product` model (no multi-image array in backend model; single real `imageUrl` shown with category fallback) |
| 7 | Wishlist & recently viewed | `WishlistAndRecentScreen` (tabbed, clear actions, local-only disclosure banner) | Local DataStore (no backend API exists) |
| 8 | Cart management | `CartScreen` & `CustomerQuantityStepper` (add, update numeric quantity, `0` removes, delete item, clear cart) | `GET customer/cart`, `POST customer/cart/items`, `DELETE customer/cart/items/{id}`, `DELETE customer/cart` |
| 9 | Multi-store cart | Groups items by `storeId`, consolidated multi-store banner, unserviceable cart-safety notice, 4-tier delivery quote selector (`EXPRESS_20`, `PRIORITY_40`, `STANDARD_60`, `SCHEDULED_120`), server-authoritative MOV progress bar | `POST customer/delivery/quote` + server `subtotalPaise`/`shortfallPaise`/`meetsMinimumOrderValue` |
| 10 | Checkout & COD | Multi-store checkout (`POST customer/orders/multi-store`) & single-store pickup/delivery (`POST customer/orders/checkout`), idempotency key, transparent fee breakdown, COD/Pay-at-Store notice, strict error banner on rejection (no simulated success) | `POST customer/orders/multi-store`, `POST customer/orders/checkout` |
| 11 | Order confirmation | `OrderConfirmationScreen` showing real server-returned `orderNumber` / `parentOrder`, child store sub-orders, delivery tier, address, totals | Real checkout response |
| 12 | Order history | `OrdersScreen` (filter chips: All / Active / Delivered / Cancelled, refresh, auth gate) | `GET customer/orders` |
| 13 | Order details & tracking | `OrderDetailScreen` (`OrderEventTimeline`, itemized receipt, subtotal/delivery/tax/discount/total breakdown) | `GET customer/orders/{id}` |
| 14 | Customer profile | `ProfileScreen` (guest/authenticated header, Sign In/Out, menu shortcuts to all secondary screens, Wholesale Buyer preserved, About dialog) | `GET auth/me` + `SessionManager` |
| 15 | Address management | `AddressesScreen` (list, add form with validation, delete, set default, select for active location) | `GET/POST customer/addresses`, `DELETE customer/addresses/{id}`, `PUT customer/addresses/{id}/default` |
| 16 | Notifications | `NotificationsScreen` (real order updates derived from `Order`/`OrderEvent`, local preference toggles; zero fake promotional notifications; honest push-not-configured disclosure) | Derived from `GET customer/orders` + DataStore prefs |
| 17 | Support & settings | `SupportSettingsScreen` (FAQ accordion, clear local wishlist/history, version `2.0.0`, environment & staging API readout) | Local DataStore |

## 3. Known Architecture & Contract Disclosures
- **No fabricated endpoints:** Wishlist, Recently Viewed, and Push Notifications have no verified backend APIs in the available repository; they are implemented honestly with local DataStore persistence or derived from real server orders.
- **No mock order successes:** On checkout HTTP 4xx/5xx or network error, `CustomerRepository` returns `RepoResult.Failure` and `CartScreen` displays the exact parsed server error message.
- **MOV display fallback:** Server-returned `meetsMinimumOrderValue` / `shortfallPaise` always take precedence. If omitted by the server, `₹299` (`29900` paise) is shown purely as a labelled `"Est."` fallback mirroring `client/src/context/CartContext.tsx`.
- **COD payment parameter:** `client/src/views/customer/CartCheckoutDrawer.tsx` does not send a `paymentMethod` field to `POST customer/orders/multi-store`; the Android app mirrors the exact verified payload so strict Worker validation is not broken.

## 4. Defect Register
| ID | Severity | Area | Status | Notes |
|----|----------|------|--------|-------|
| C3-01 | Low | Product gallery | Open (Backend limitation) | `Product` DTO has only a single `imageUrl: String?`; pager gracefully displays 1 image or category fallback without fabricating URLs. |
| C3-02 | Low | Wishlist / Recent sync | Open (Backend limitation) | Stored device-locally via DataStore because no backend endpoints exist. |
| C3-03 | Low | Push notifications | Open (Backend/Infra limitation) | FCM is not provisioned; in-app notifications are derived from live `GET customer/orders` events. |
| C3-04 | Medium | Emulator / live staging QA | Deferred (Environment limitation) | Container has no Android emulator/ADB; UI rendering, GPS hardware, and live staging API calls must be verified on a physical device or emulator. |
| C3-05 | Low | `MOV` / delivery fee discrepancy | Tracked in Phase 2 register | Backend remains authoritative; do not hardcode conflicting retail fees in client code. |
