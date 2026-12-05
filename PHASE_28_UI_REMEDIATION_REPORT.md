# PHASE 28 — ANDROID UI REMEDIATION REPORT

## Summary of Fixes Implemented
1. **`MainActivity.kt`**: Configured `enableEdgeToEdge` with `SystemBarStyle.light(Color.WHITE, Color.WHITE)` for both status bar and navigation bar so system icons remain dark and legible on Android 16 (API 36).
2. **`CustomerNavGraph.kt`**: Replaced cramped 6-item `NavigationBar` with a responsive `Surface` bottom bar (`navigationBarsPadding()`, `64.dp` height, equal `weight(1f)` columns, `21.dp` consistent icons, `10.sp` `maxLines = 1, softWrap = false, TextOverflow.Ellipsis` labels) so all 6 destinations (`Home`, `Search`, `Food`, `Wholesale`, `Orders`, `Account`) fit on one line without wrapping.
3. **`WholesaleBuyerScreen.kt`**: Added top `Surface` header with Refresh button, `horizontalScroll` on `FilterChip` tabs, `Loading` indicator with label, distinct retryable `Error` card (`errorMsg != null && products.isEmpty()`), and clean `Empty` card (`products.isEmpty()`).
4. **`AboutEveryBazaarDialog.kt`**: Switched to `DialogProperties(usePlatformDefaultWidth = false)` with `systemBarsPadding()` and `fillMaxHeight(0.88f)`, fixed top header (Logo + Close `X`), scrollable middle body (`weight(1f).verticalScroll`), and fixed bottom `Close` button.
5. **`ProfileScreen.kt`**:
   - Payment Methods: `Cash on Delivery` active/selectable; `UPI` and `Net Banking & Cards` visibly disabled (`enabled = false`) with `"Activation Pending"` labels.
   - Saved Delivery Addresses: Scrollable (`heightIn(max = 320.dp)`), wrapped text, and `"Default"` badge.
   - Notification Preferences: `Arrangement.spacedBy(12.dp)` for clean switch alignment.
   - Footer version: Uses `BuildConfig.VERSION_NAME` (`2.1.0`).

## Updated APK Build & Verification
- **Command:** `.\gradlew.bat :customer:app:assembleStaging` -> **BUILD SUCCESSFUL in 1m 14s**
- **Updated APK:** `android-native/customer/app/build/outputs/apk/staging/app-staging.apk` (`19,065,007` bytes)
- **Updated SHA256:** `595A2D23F70038918D8A0F75698E8348250C2BF2FA771F94C957D9CFF6BB832C`
- **DEX URL Isolation:** `DEX_HAS_STAGING_URL=True`, `DEX_HAS_PROD_URL=False`

## Physical Device Verification Status
- **Status:** **BLOCKED** — `adb devices -l` returned empty (`device 'c407a063' not found`) after the code fixes, so installing the rebuilt APK (`595A2D23...`) and capturing post-fix screenshots on the OnePlus 10 Pro could not be executed yet.
