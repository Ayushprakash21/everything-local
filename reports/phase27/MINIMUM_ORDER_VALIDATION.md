# Phase 27 — Minimum Order Value Validation Report

## Authoritative Rule
- **Minimum Order Value (MOV):** `₹199.00` (`19900` paise)
- **Calculation Basis:** Eligible merchandise subtotal (`itemsSubtotalPaise`) **excluding** delivery charges.
- **Server-Side Enforcement:** `server/src/worker.ts` enforces `MIN_MOV_PAISE = 19900` in `/api/customer/cart` (line 739) and `itemsSubtotalPaise < 19900` in `/api/customer/orders/multi-store` (line 1633), using canonical DB prices (ignoring client-supplied prices).

## Files Updated
- `android-native/customer/app/src/main/java/com/ayushp0021/everythinglocal/ui/CartScreen.kt` (`minOrderPaise = 19900`, `"MOV: ₹199"`)
- `android-native/core/models/src/main/java/com/ayushp0021/everythinglocal/core/models/Models.kt` (`minOrderValuePaise = 19900`)
- `client/src/views/customer/CartCheckoutDrawer.tsx` (`₹199` label and `19900` progress bar denominator)

## Acceptance Matrix (`tests/phase27-remediation.test.ts`)
| Merchandise Subtotal | Expected | Actual |
| :--- | :--- | :--- |
| Empty Cart | Rejected (`400`) | **PASS** (`400`) |
| ₹198 (`19800` paise, even with client price spoof) | Rejected (`400`) | **PASS** (`400`) |
| ₹199 (`19900` paise) | Eligible (`201`) | **PASS** (`201`) |
| ₹200 (`20000` paise) | Eligible (`201`) | **PASS** (`201`) |
| ₹298 (`29800` paise, proving ₹299 no longer required) | Eligible (`201`) | **PASS** (`201`) |
| ₹299 (`29900` paise) | Eligible (`201`) | **PASS** (`201`) |
| Quantity Update & Item Removal across 2 stores | Dynamic MOV check | **PASS** (`400` at ₹198, `201` at ₹200) |
