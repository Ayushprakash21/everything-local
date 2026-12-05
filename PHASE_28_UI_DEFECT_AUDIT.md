# PHASE 28 — ANDROID UI DEFECT AUDIT

**App:** `com.everybazaar.customer` (`v2.1.0` / `versionCode: 210`)  
**Target Device:** OnePlus 10 Pro (`NE2211`, Android 16 / API 36)

## Audited Source Files & Root Causes
1. **Wholesale Screen (`WholesaleBuyerScreen.kt`)**
   - `FilterChip` row lacked `horizontalScroll`, risking horizontal clipping across 4 tabs.
   - Network failures only wrote `statusMsg` above the `LazyColumn` without a dedicated retryable error card, and `isLoading` lacked an explicit error state separate from `products.isEmpty()`.
   - Missing `Surface` top header and `SurfaceOffWhite` background separation.
   - Note: Staging `GET /api/wholesale/products` currently returns `200 {"products":[]}` (confirmed via `Invoke-WebRequest`), so an empty-catalogue state is expected on staging until wholesale SKUs are listed/seeded.
2. **Bottom Navigation (`CustomerNavGraph.kt`)**
   - Standard Material 3 `NavigationBar` with 6 `NavigationBarItem`s caused `"Wholesale"` to wrap onto 2 lines and compete for horizontal space.
3. **Founder/About Modal (`AboutEveryBazaarDialog.kt`)**
   - Placed `verticalScroll` on the outer `Column` including the top header & close `X` icon, and used default dialog sizing without `systemBarsPadding()`, causing tall content to overflow toward system bars and scroll the close control out of view.
4. **Account Dialogs (`ProfileScreen.kt`)**
   - `Payment Methods` allowed selecting `UPI` and `Net Banking` radios even though online payment gateways are pending activation.
   - `Saved Delivery Addresses` lacked a scrollable bounded container and explicit `"Default"` badge.
   - `Notification Preferences` used `Arrangement.SpaceBetween` without horizontal spacing between long subtitles and `Switch`.
   - Version footer hardcoded `v2.0.0` instead of `BuildConfig.VERSION_NAME` (`2.1.0`).
5. **System Bars (`MainActivity.kt`)**
   - Missing `enableEdgeToEdge(statusBarStyle = SystemBarStyle.light(...), navigationBarStyle = SystemBarStyle.light(...))`, leading to low-contrast status-bar icons on Android 16 (API 36).
