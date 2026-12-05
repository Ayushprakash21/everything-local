# PHASE 28 — DEVICE CONFIGURATION & AVAILABILITY

## Discovery Command Output
- **ADB Version:** `Android Debug Bridge version 1.0.41` (`Version 37.0.1-15733141`)
- **`adb devices -l`:** `List of devices attached` (**Empty — 0 physical Android devices connected**)
- **`emulator -list-avds`:** `NO_EMULATOR_BIN` (no Android Emulator binary or AVD image configured on host)
- **Evidence File:** `docs/phase-28/evidence/adb_devices_check.txt`

## Device Specifications
- **Status:** **BLOCKED** (No physical device or emulator attached; manufacturer, model, Android version, API level, resolution, RAM, storage, and battery could not be observed.)

## Manual Connection Instructions for Physical Device UAT
1. On the Android test phone, open **Settings -> About phone** and tap **Build number** 7 times to enable **Developer options**.
2. Open **Settings -> System -> Developer options** and enable **USB debugging**.
3. Connect the phone via USB cable and tap **Allow** on the **Allow USB debugging?** RSA dialog.
4. Verify authorization on the host:
   ```powershell
   & "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" devices -l
   ```
   Confirm the device appears as `device` (not `unauthorized`).
5. Install the verified Phase 27/28 staging APK:
   ```powershell
   & "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" install -r "android-native/customer/app/build/outputs/apk/staging/app-staging.apk"
   ```
6. Launch the app and execute `reports/phase26/DEVICE_UAT_CHECKLIST.md`, capturing screenshots and sanitized `adb logcat -d -t 5000` logs into `docs/phase-28/evidence/`.
