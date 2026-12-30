# EveryBazaar — Android API Integration Map

**Backend Source of Truth:** Existing Cloudflare Workers API  
- **Production URL:** `https://everything-local-api.everything-local.workers.dev/api/`
- **Staging URL:** `https://everybazaar-api-dev.everything-local.workers.dev/api/`
- **Backend Source Status:** `server/`, `worker/`, `wrangler.toml`, `drizzle.config.ts`, and D1 migrations are **not present** in the imported workspace. Endpoints below are verified solely from `android-native/core/network/.../EverythingLocalApi.kt` and present `client/src/` files. **No backend changes are permitted.**

---

## 1. Environment Base URL Resolution (Web vs. Android)

- **Web (`client/src/api/client.ts`):** Uses `VITE_API_BASE_URL`, or switches automatically to `everybazaar-api-dev.everything-local.workers.dev` on dev hosts and `everything-local-api.everything-local.workers.dev` in production. Attaches `Authorization: Bearer <token>`.
- **Android (`NetworkClient.kt`):**
  - **Defect 1:** `dynamicUrlInterceptor` hard-forces `PRODUCTION_BASE_URL` whenever `!isDebug`, breaking `staging` builds.
  - **Defect 2:** All 4 `debug` variants point to `PRODUCTION_BASE_URL`.
  - **Defect 3:** `merchant/app/build.gradle.kts:54` sets `staging` `API_BASE_URL` to `PRODUCTION_BASE_URL`.
  - **Defect 4:** No `401`/`403` session-expiry handler or structured error-envelope parser (`{ error, message }`).

---

## 2. Authentication Endpoints

| Method | Endpoint | Android `EverythingLocalApi` | Web Caller (Present) | Used By | Notes |
| :---: | :--- | :---: | :--- | :--- | :--- |
| `POST` | `/auth/login` | `login()` | `AuthContext.tsx:60` | Customer, Merchant, Wholesale | Returns `{ token, user }`. |
| `POST` | `/auth/register` | `register()` | `AuthContext.tsx:72` | Customer | **Not wired** in Android Customer UI yet. |
| `POST` | `/auth/register-merchant` | **MISSING** | `AuthContext.tsx:95` | Merchant | Referenced in web & docs; add only after backend verification. |
| `GET` | `/auth/me` | `getProfile()` | `AuthContext.tsx:43` | All (email/pass) | **Type mismatch risk:** Web expects `{ user }`; Android declares `AuthResponse` with required non-null `token: String`! |

---

## 3. Customer & Location Endpoints

| Method | Endpoint | Android `EverythingLocalApi` | Web Caller (Present) | Status / Gap |
| :---: | :--- | :---: | :--- | :--- |
| `GET` | `/categories/homepage` | **MISSING** | `HomepageCategoryGrid.tsx:49` | Needed for homepage category tiles matching web. |
| `GET` | `/location/serviceability?lat&lng` | **MISSING** | `LocationContext.tsx:131` | Needed for ETA pill & serviceability banner. |
| `GET` | `/location/search?q` | **MISSING** | `LocationModal.tsx:275` | Needed for locality search. |
| `GET` | `/location/reverse?lat&lng` | **MISSING** | `LocationContext.tsx:254`, `LocationModal.tsx:351,385` | Needed for GPS reverse geocoding. |
| `GET` | `/location/pincode/{pin}` | **MISSING** | `LocationContext.tsx:440`, `LocationModal.tsx:321` | Needed for pincode verification. |
| `POST` | `/location/validate-cart` | **MISSING** | `LocationContext.tsx:180` | Preserves cart across location change & warns on unserviceable items. |
| `GET` | `/customer/addresses` | **MISSING** | `LocationContext.tsx:319` | Saved address list (currently hardcoded in Android `ProfileScreen.kt`). |
| `POST` | `/customer/addresses` | **MISSING** | `LocationContext.tsx:347,392` | Save new delivery address. |
| `DELETE` | `/customer/addresses/{id}` | **MISSING** | `LocationContext.tsx:414` | Delete saved address. |
| `PUT` | `/customer/addresses/{id}/default` | **MISSING** | `LocationContext.tsx:424` | Set default address. |
| `GET` | `/customer/stores?lat&lng&category` | `getNearbyStores()` | *(view missing)* | Present in Android. |
| `GET` | `/customer/stores/{storeId}?lat&lng` | `getStoreDetail()` | *(view missing)* | Present in Android. |
| `GET` | `/customer/products/search?q&category&lat&lng` | `searchProducts()` | *(view missing)* | Present; check filter/sort query params when backend is available. |
| `GET` | `/customer/cart` | `getCart()` | `CartContext.tsx:76` | **Schema mismatch:** Web reads top-level `subtotalPaise`, `shortfallPaise`, `meetsMinimumOrderValue` alongside `cart`; Android only parses `cart`. |
| `POST` | `/customer/cart/items` | `addToCart()` | `CartContext.tsx:141,190` | **Type mismatch:** Android sends `Map<String, String>` (`quantity` as string); web sends numeric `quantity` (0 removes). |
| `DELETE` | `/customer/cart/items/{itemId}` | `removeCartItem()` | `CartContext.tsx:211` | Present in Android. |
| `DELETE` | `/customer/cart` | `clearCart()` | `CartContext.tsx:230` | Present in Android. |
| `POST` | `/customer/delivery/quote` | **MISSING** | `CartCheckoutDrawer.tsx:109` | 4-tier delivery quote (`EXPRESS_20`, `PRIORITY_40`, `STANDARD_60`, `SCHEDULED_120`). |
| `POST` | `/customer/orders/checkout` | `checkout()` | *(legacy single-store?)* | Present in Android; verify against backend contract (COD / MOV). |
| `POST` | `/customer/orders/multi-store` | **MISSING** | `CartCheckoutDrawer.tsx:164` | Atomic multi-store parent/child order creation with `idempotencyKey`. |
| `GET` | `/customer/orders` | `getCustomerOrders()` | *(view missing)* | Present in Android. |
| `GET` | `/customer/orders/{id}` | `getOrderDetail()` | *(view missing)* | Present in Android. |
| `POST` | `/ai/optimize-basket`, `/ai/chat` | **MISSING** | `AIAssistantModal.tsx:104,145` | Optional / out of core Android requirement unless requested. |

**Unverified / Potentially Missing Customer Endpoints (Document for Backend Review — Do NOT Fabricate):**
- Wishlist CRUD (no endpoint observed in present files).
- Recently viewed products sync (typically client-local or unverified).
- Customer notifications feed (web `Navbar.tsx:125` currently uses `sampleNotifications` — static client array!).
- Payment methods management / support ticket submission.
- Order cancellation / rating endpoints.

---

## 4. Merchant & Onboarding Endpoints

| Method | Endpoint | Android `EverythingLocalApi` | Notes / Gaps |
| :---: | :--- | :---: | :--- |
| `GET` | `/merchant/store` | `getMerchantStore()` | Sends `x-store-id` header via `NetworkClient.kt:80`. |
| `GET` | `/merchant/products` | `getMerchantProducts()` | Current repo falls back to public `getStoreDetail()` on error — **risk of showing stale/wrong data**. |
| `GET` | `/merchant/catalogue/lookup?barcode` | `lookupBarcode()` | Used by ML Kit scanner. |
| `GET` | `/merchant/catalogue/search?q` | `searchCatalogue()` | Present. |
| `POST` | `/merchant/products` | `createProduct()` | Present. |
| `PUT` | `/merchant/products/{id}` | `updateProduct()` | Sends `Map<String, String>` — replace with typed request DTO (numeric price/MRP/stock). |
| `DELETE` | `/merchant/products/{id}` | `deleteProduct()` | Present. |
| `GET` | `/merchant/orders` | `getMerchantOrders()` | Repo currently swallows exceptions and returns `emptyList()`. |
| `POST` | `/merchant/orders/{id}/status` | `updateOrderStatus()` | Sends `{ status }`; check if rejection reason field is supported by backend. |
| `POST` | `/upload/image` | `uploadImage()` | Multipart upload. |
| `POST` | `/onboarding/start` | `startOnboarding()` | Present. |
| `POST` | `/onboarding/verify-phone-otp` | `verifyPhoneOtp()` | Present. |
| `GET` | `/onboarding/application/{ref}` | `getApplication()` | Present. |
| `PUT` | `/onboarding/application/{ref}/step/{stepNum}` | `updateOnboardingStep()` | Sends `Map<String, String>` — should be typed DTOs. |
| `POST` | `/onboarding/application/{ref}/documents` | `uploadOnboardingDocument()` | Multipart upload. |
| `POST` | `/onboarding/application/{ref}/submit` | `submitOnboardingApplication()` | Present. |

**Unverified / Potentially Missing Merchant Endpoints (Verify Against `server/` Once Imported):**
- Store availability open/close toggle & store profile update (`PUT/PATCH /merchant/store`).
- Sales reports, financial ledger (`FinancialLedgerEntry` exists in `client/src/types.ts:131`), and commission statements.
- Merchant notifications feed.
- Multi-store switching (`user.stores` is modeled in `Models.kt:14`, verify backend support).

---

## 5. Delivery Partner (Rider) Endpoints

| Method | Endpoint | Android `EverythingLocalApi` | Notes |
| :---: | :--- | :---: | :--- |
| `POST` | `/delivery-partner/auth/send-otp` | `sendDeliveryOtp()` | Send `{ phone }`. Note `DEMO-ACCOUNTS.md` documents `devOtp` flag only when SMS secrets absent & demo flag enabled. |
| `POST` | `/delivery-partner/auth/verify-otp` | `verifyDeliveryOtp()` | Returns `DeliveryAuthResponse` (`token`, `user`, `partnerProfile`). |
| `GET` | `/delivery-partner/profile` | `getDeliveryProfile()` | Present. |
| `POST` | `/delivery-partner/onboarding/apply` | `applyDeliveryOnboarding()` | Present. |
| `POST` | `/delivery-partner/availability` | `updateDeliveryAvailability()` | Sends `Map<String, String>` (`isOnline`, `latitude`, `longitude`) — replace with typed boolean/double DTO. |
| `POST` | `/delivery-partner/location` | `updateDeliveryLocation()` | Sends `Map<String, String>` — replace with typed DTO. |
| `GET` | `/delivery-partner/tasks/requests` | `getDeliveryTaskOffers()` | Present. |
| `POST` | `/delivery-partner/tasks/{id}/accept` | `acceptDeliveryTask()` | Server-authoritative. |
| `POST` | `/delivery-partner/tasks/{id}/reject` | `rejectDeliveryTask()` | Server-authoritative. |
| `POST` | `/delivery-partner/tasks/{id}/at-store` | `arriveAtStore()` | Server-authoritative. |
| `POST` | `/delivery-partner/tasks/{id}/pickup` | `confirmPickup()` | Requires pickup OTP. |
| `POST` | `/delivery-partner/tasks/{id}/deliver` | `verifyDeliveryAndComplete()` | Requires customer delivery OTP; never mark completed locally without 2xx response. |
| `POST` | `/delivery-partner/tasks/{id}/incident` | `reportDeliveryIncident()` | Present. |
| `GET` | `/delivery-partner/earnings` | `getDeliveryEarnings()` | Present. |
| `GET` | `/delivery-partner/settlements` | `getDeliverySettlements()` | Present. |

**Unverified / Potentially Missing Rider Endpoints:**
- Completed delivery history endpoint (check if derived from `/earnings` or separate `/tasks/history`).
- Active assigned task recovery after cold restart (e.g., `GET /delivery-partner/tasks/active`).
- Rider notifications feed.

---

## 6. Wholesale Endpoints (Buyer & Supplier Console)

| Method | Endpoint | Android `EverythingLocalApi` | Side |
| :---: | :--- | :---: | :--- |
| `GET` | `/wholesale/categories` | `getWholesaleCategories()` | Buyer & Seller |
| `GET` | `/wholesale/products?q&categoryId` | `getWholesaleProducts()` | Buyer |
| `GET` | `/wholesale/cart` | `getWholesaleCart()` | Buyer |
| `POST` | `/wholesale/cart/items` | `addToWholesaleCart()` | Buyer |
| `POST` | `/wholesale/orders/checkout` | `checkoutWholesale()` | Buyer |
| `GET` | `/wholesale/orders` | `getWholesaleBuyerOrders()` | Buyer |
| `POST` | `/wholesale/rfqs` | `submitWholesaleRfq()` | Buyer |
| `GET` | `/wholesale/rfqs` | `getWholesaleBuyerRfqs()` | Buyer |
| `POST` | `/wholesale/quotations/{id}/accept` | `acceptWholesaleQuotation()` | Buyer |
| `POST` | `/wholesale/onboarding/register` | `registerWholesaler()` | Supplier |
| `GET` | `/wholesale/console/overview` | `getWholesalerConsoleOverview()` | Supplier |
| `POST` | `/wholesale/console/products` | `createWholesaleProduct()` | Supplier |
| `PATCH` | `/wholesale/console/products/{id}/inventory` | `updateWholesaleInventory()` | Supplier |
| `PATCH` | `/wholesale/console/orders/{id}/status` | `updateWholesaleOrderStatus()` | Supplier |
| `POST` | `/wholesale/console/rfqs/{id}/quote` | `submitWholesalerQuote()` | Supplier |
| `POST` | `/wholesale/warehouses` | `createWholesaleWarehouse()` | Supplier |

**Unverified / Potentially Missing Wholesale Buyer Endpoints:**
- Cart item quantity update / remove / clear (`DELETE /wholesale/cart/items/{id}`, `DELETE /wholesale/cart`).
- Wholesale buyer business profile CRUD.
- Wholesale order detail & shipment tracking endpoint (`GET /wholesale/orders/{id}`).
- Wholesale notifications feed.
- Product detail endpoint (`GET /wholesale/products/{id}`).

---

## 7. Action Required for `EveryBazaar` Business Rules Alignment

Before writing Phase 3/4 checkout and merchant ledger code, verify the live Worker responses for:
1. `GET /customer/cart` (`shortfallPaise` and `meetsMinimumOrderValue` — is server threshold ₹199 or ₹299?)
2. `POST /customer/orders/checkout` vs `POST /customer/orders/multi-store` (flat ₹25 vs 4-tier quote)
3. `GET /merchant/store` / `Order.commissionPaise` (5% vs 3.5%)
