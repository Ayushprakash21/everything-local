# PHASE 28 — UI DEFECT REGISTER

| ID | Severity | Component | Root Cause | Fix Applied | Device Verification |
| :--- | :---: | :--- | :--- | :--- | :--- |
| P28-UI-01 | **High** | `WholesaleBuyerScreen.kt` | Unscrollable filter chips, missing distinct retryable error card, missing header/background separation | Added header + refresh, `horizontalScroll` chips, distinct loading/error/empty states | **Code Fixed & Compiled; Device Re-test BLOCKED (ADB disconnected)** |
| P28-UI-02 | **High** | `CustomerNavGraph.kt` | 6-item Material 3 `NavigationBar` wrapped `"Wholesale"` onto 2 lines | Replaced with 6-column `Surface` bar (`maxLines = 1, softWrap = false`, `21.dp` icons, `navigationBarsPadding()`) | **Code Fixed & Compiled; Device Re-test BLOCKED (ADB disconnected)** |
| P28-UI-03 | **Medium** | `AboutEveryBazaarDialog.kt` | Outer `verticalScroll` scrolled header/close button; lacked `systemBarsPadding()` | Fixed header + fixed bottom Close button with bounded `weight(1f)` scrollable body | **Code Fixed & Compiled; Device Re-test BLOCKED (ADB disconnected)** |
| P28-UI-04 | **Medium** | `ProfileScreen.kt` | Payment dialog implied UPI/NetBanking active; Addresses lacked scroll/Default badge; hardcoded `v2.0.0` | Disabled pending PSPs, added scrollable Addresses + Default badge, `spacedBy(12.dp)` switches, `BuildConfig.VERSION_NAME` | **Code Fixed & Compiled; Device Re-test BLOCKED (ADB disconnected)** |
| P28-UI-05 | **Medium** | `MainActivity.kt` | Missing `enableEdgeToEdge` light system bar styling on Android 16 (API 36) | Added `enableEdgeToEdge` with `SystemBarStyle.light(Color.WHITE, Color.WHITE)` | **Code Fixed & Compiled; Device Re-test BLOCKED (ADB disconnected)** |
