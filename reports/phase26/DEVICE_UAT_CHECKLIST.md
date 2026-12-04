# EveryBazaar Customer Android App — Physical Device UAT Checklist

**Target APK:** `android-native/customer/app/build/outputs/apk/staging/app-staging.apk`  
**Package ID:** `com.everybazaar.customer`  
**Version:** `2.1.0` (`versionCode: 210`, `STAGING` variant)  
**API Environment:** Staging (`https://everybazaar-api-staging.everything-local.workers.dev/api/`)  
**SHA256:** `C07653E38BDE3F5E946CD3CCFBC627CA2C875AB4333DF8FDA7C57F1A1C9BC30A`

---

## Pre-Test Setup (For Tester)
1. **Enable Developer Options on the Android Phone:**
   - Open **Settings -> About phone**.
   - Tap **Build number** 7 times until "You are now a developer!" appears.
2. **Enable USB Debugging:**
   - Open **Settings -> System -> Developer options**.
   - Turn on **USB debugging**.
3. **Connect Phone to PC via USB:**
   - Plug in the USB cable and tap **Allow** on the "Allow USB debugging?" prompt on the phone.
   - Verify on PC: `adb devices -l` should show your device as `device` (not `unauthorized`).
4. **Install the Staging APK:**
   - Run: `adb install -r "android-native/customer/app/build/outputs/apk/staging/app-staging.apk"`
   - Launch **EveryBazaar Customer** from the app drawer.

---

## Test Account (Staging Sandbox Only)
- Use the fictional staging demo customer account (`demo-cust-01@demo.everybazaar.local`) from your local staging test configuration.
- **Never** enter real personal card numbers, CVVs, UPI PINs, or real bank credentials.

---

## UAT Checklist

### 1. Installation & Launch
- [ ] App installs without error.
- [ ] Cold start opens the Home screen without crashing.
- [ ] Backgrounding the app (Home button) and resuming works smoothly.
- [ ] Force-stopping and reopening preserves login session (when logged in).
- [ ] Android system Back button navigates back cleanly without closing unexpectedly.

### 2. Authentication
- [ ] Entering an invalid password shows a clear error message and does not log in.
- [ ] Logging in with the staging demo customer account succeeds.
- [ ] Logging out clears the session; re-logging in works.

### 3. Home, Discovery & Search
- [ ] Home screen loads nearby Indore demo stores.
- [ ] Switching neighborhoods updates store list.
- [ ] Searching for `"Rice"` or `"Atta"` returns relevant `[DEMO]` products.
- [ ] No broken images or frozen screens occur while scrolling.

### 4. Cart & Checkout (Cash on Delivery Only)
- [ ] Adding a product updates the floating Cart bar.
- [ ] Increasing/decreasing item quantity updates subtotal immediately.
- [ ] Attempting to check out below ₹199 (or minimum order value) is blocked with a clear notice.
- [ ] Placing a **Cash on Delivery (COD)** order above ₹199 succeeds and navigates to Orders.
- [ ] Online payment gateways / wallet top-ups remain disabled (no real money charged).

### 5. Orders & Account
- [ ] Newly placed order appears in **Orders** with the correct order number and total.
- [ ] Opening **Account** displays the logged-in demo customer name and email.
- [ ] Saved Delivery Addresses dialog opens and allows selecting a neighborhood.

### 6. Permissions & Network Failure Handling
- [ ] **Location Denied:** Denying location permission does not crash the app; manual neighborhood selection still works.
- [ ] **Location Granted:** Granting location permission works cleanly.
- [ ] **Airplane Mode / Offline:** Turning off internet shows a clear error/retry state without crashing; turning internet back on allows recovery.
- [ ] **No Duplicate Orders:** Backgrounding or losing connection during checkout does not create duplicate orders.

---

## Sign-Off
- **Tester Name:** _______________________
- **Device Model & Android Version:** _______________________
- **Date:** _______________________
- **Result:** [ ] PASS  [ ] FAIL (attach screenshots & `adb logcat -d` output)
