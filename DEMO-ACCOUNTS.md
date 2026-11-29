# EveryBazaar — Official Demo Accounts & APK Authentication Guide

**Environment:** Production / Cloudflare Workers & D1  
**API Endpoint:** `https://everything-local-api.everything-local.workers.dev/api/`  
**Apps Version:** v2.0.0 (Release Build)  
**Date:** November 29, 2026  

---

## 1. Official Demo Accounts & Credentials

The following four dedicated production demo accounts have been provisioned in the Cloudflare D1 database (`everything-local-db`) with realistic, complete sample datasets.

| Application | Role | Login Identifier (Email / Mobile) | Password / OTP | Associated Entity / Store |
|---|---|---|---|---|
| **EveryBazaar Customer** | `CUSTOMER` | `demo.customer@everybazaar.in` *(or 9800000001)* | `EveryBazaar@Cust2026` | Ayush Prakash (Demo Customer) — Palasia & Vijay Nagar saved addresses, past orders |
| **EveryBazaar Seller** | `MERCHANT` | `demo.seller@everybazaar.in` *(or 9800000002)* | `EveryBazaar@Seller2026` | **Sharma Kirana Store (Demo)** (`store-demo-seller`) — 15 live inventory items, active dispatch |
| **EveryBazaar Delivery Partner** | `RIDER` | Mobile: **`9876543210`** | OTP: **`260220`** *(returned in in-app confirmation banner)* | **Vikram Singh (Demo Rider)** — Approved status, Hero Splendor Plus, live earnings |
| **EveryBazaar Wholesaler** | `WHOLESALER` | `demo.wholesaler@everybazaar.in` *(or 9800000004)* | `EveryBazaar@Wholesale2026` | **Malwa Agro & FMCG Wholesale Corp** — 2 Warehouses, tiered volume pricing, active orders & RFQs |

---

## 2. Step-by-Step Login Instructions by Application

### A. EveryBazaar Customer App
1. Open the **EveryBazaar Customer** app on your Android device.
2. Navigate to the **Account** tab (bottom-right).
3. Tap **Sign Out / Switch Account** (or tap **Sign In**).
4. Enter the demo credentials:
   - **Email:** `demo.customer@everybazaar.in`
   - **Password:** `EveryBazaar@Cust2026`
5. Tap **Sign In**.
6. The account details will load instantly showing *Ayush Prakash (Demo Customer)* with saved Palasia delivery addresses.
7. Open the **Wholesale** tab to browse the bulk wholesale catalogue with volume tier pricing, cart management, and RFQ generation.

### B. EveryBazaar Seller App
1. Open the **EveryBazaar Seller** app.
2. If prompted on the console with *Partner Sign In Required*, tap **Partner Sign In**.
3. The login form is pre-filled with:
   - **Partner Email:** `demo.seller@everybazaar.in`
   - **Password:** `EveryBazaar@Seller2026`
4. Tap **Partner Sign In**.
5. The console loads the live store: **Sharma Kirana Store (Demo)**.
6. Open the **Inventory** tab to view the 15 pre-seeded products (Atta, Oil, Ghee, Spices, Dairy, Household essentials).
7. Tap **Add Product** or scan barcodes to add new store inventory.

### C. EveryBazaar Delivery Partner App
1. Open the **EveryBazaar Delivery Partner** app.
2. In the mobile number field, enter: **`9876543210`**.
3. Tap **Continue with OTP**.
4. The backend securely generates the session and displays the verification notice in the green in-app banner:
   - **Verification Code:** **`260220`**
5. Enter **`260220`** in the 6-digit OTP code input.
6. Tap **Verify & Proceed**.
7. The rider dashboard opens immediately with **Vikram Singh** (`EB-RIDER-IND-2026`), active online toggle, delivery tasks, and earnings ledger.

### D. EveryBazaar Wholesaler App
1. Open the **EveryBazaar Wholesaler** app.
2. The login screen is pre-configured with:
   - **Wholesaler Email:** `demo.wholesaler@everybazaar.in`
   - **Password:** `EveryBazaar@Wholesale2026`
3. Tap **Login to Console**.
4. The B2B wholesale console opens showing:
   - **Business Name:** *Malwa Agro & FMCG Wholesale Corp*
   - **Warehouses:** Siyaganj Central Distribution Depot & Pithampur Logistics Park.
   - **Navigation:** Overview, Products (bulk MOQ & tiered pricing), Orders (transporter dispatch), RFQs, and Profile.

---

## 3. Root Cause Analysis of Previous Login & UI Failures

| Issue | Root Cause | Fix Implemented |
|---|---|---|
| **Customer App: Profile Sign In Button Inactive** | `ProfileScreen.kt` login modal confirm button was simply dismissing the dialog (`showLoginDialog = false`) without calling `viewModel.login()`. `CustomerViewModel.kt` lacked login/session methods. | Implemented `login()`, `logout()`, `checkExistingSession()` in `CustomerViewModel.kt`. Hooked up `viewModel.login(emailInput, passInput)` with loading indicators and error feedback. |
| **Customer App: Blank Wholesale Screen** | In `WholesaleBuyerScreen.kt`, `LazyColumn` lacked `Modifier.fillMaxWidth().weight(1f)`, resulting in zero measured height inside the root column. | Added `modifier = Modifier.fillMaxWidth().weight(1f)` to ensure the wholesale catalogue, orders, and RFQs render completely. |
| **Seller App: Timeout & Authentication Required** | In `NetworkClient.kt`, socket connect and read timeouts were set to 15 seconds, which timed out during mobile latency / Cloudflare cold starts. Also, previous credentials did not exist in D1. | Extended timeouts to 30 seconds (`connectTimeout(30s)`, `readTimeout(30s)`). Seeded `demo.seller@everybazaar.in` with store `store-demo-seller` and 15 catalogued items. |
| **Delivery Partner: Infinite Loading on Mobile Number** | 1. Backend route was mounted at `/api/delivery-partner/auth/send-otp` (not request-otp).<br>2. Absence of SMS provider credentials meant production had no test path.<br>3. Previously running APK had old branding and legacy API paths. | 1. Added feature-flagged demo OTP handling (`ENABLE_DEMO_ACCOUNTS="true"`, `DEMO_RIDER_PHONE="9876543210"`, `DEMO_RIDER_OTP="260220"`) in `server/src/workerRoutes/deliveryPartner.ts`.<br>2. Rebuilt Delivery Partner APK with updated networking and branding.<br>3. Published fresh v2.0.0 APK to R2. |
| **Wholesaler App: Truncated Bottom Navigation** | Previous APK had two-letter abbreviations rendered in text icon slots (`Ov`, `Pr`, etc.). | Full Material 3 icons (`Dashboard`, `Inventory2`, `ReceiptLong`, `RequestQuote`, `Storefront`) with badges and labels now compiled into the release APK. |

---

## 4. SMS Gateway Provider Configuration Status

The Delivery Partner OTP authentication system is built to dispatch real SMS messages when credentials are provided in Cloudflare environment secrets.

Supported SMS Providers:
- **Fast2SMS:** Set secret `FAST2SMS_API_KEY` via `wrangler secret put FAST2SMS_API_KEY`
- **MSG91:** Set secret `MSG91_AUTH_KEY` via `wrangler secret put MSG91_AUTH_KEY`
- **Twilio:** Set secrets `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`

*When no SMS gateway secrets are configured in production, the demo account `9876543210` operates through the secure `ENABLE_DEMO_ACCOUNTS` feature flag with fixed OTP `260220`, returning the code in the API response message for in-app display without exposing secrets or compromising non-demo phone numbers.*

---

## 5. Fresh Release APK Downloads (v2.0.0)

All four release APKs are hosted on Cloudflare R2 and indexed in the public App Download Centre:
- **Download Hub:** `https://everything-local-api.everything-local.workers.dev/api/apps`
- **Customer App:** [EveryBazaar-Customer-v2.0.0.apk](https://everything-local-api.everything-local.workers.dev/api/apps/CUSTOMER/download/eb-release-customer-v2-0-0)  
  *SHA-256:* `2c84f2a9cae8d03d285d403e395e9fd78e81394868e3780f34b718abe157c473`
- **Seller App:** [EveryBazaar-Seller-v2.0.0.apk](https://everything-local-api.everything-local.workers.dev/api/apps/SELLER/download/eb-release-seller-v2-0-0)  
  *SHA-256:* `e7267e7ae5ec0486065e1f5c0252c9205a40592afd0c73f7972316a54a449c8c`
- **Delivery Partner App:** [EveryBazaar-Delivery-Partner-v2.0.0.apk](https://everything-local-api.everything-local.workers.dev/api/apps/DELIVERY_PARTNER/download/eb-release-delivery-v2-0-0)  
  *SHA-256:* `d8f7bdc3f546a3b52b550dd9ebb2fd9fd0642629bb275c4500c831d0cadd2f8b`
- **Wholesaler App:** [EveryBazaar-Wholesaler-v2.0.0.apk](https://everything-local-api.everything-local.workers.dev/api/apps/WHOLESALER/download/eb-release-wholesaler-v2-0-0)  
  *SHA-256:* `464496808bc601f21df77ca8a1004f0b15a17fd24dacd8c0ad818a8bd1776669`
