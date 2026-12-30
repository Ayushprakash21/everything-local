# EveryBazaar Phase 3 — Physical Device QA Results

**Device:** OnePlus 10 Pro (pending execution)  
**APK Path:** `android-native/customer/app/build/outputs/apk/staging/app-staging.apk`  
**APK SHA256:** `d12f1f834cea9618277b04a4e87abf707494c792ffa5c7fdc12e571bcac54fbe`  
**Environment:** Staging (`https://everybazaar-api-dev.everything-local.workers.dev/api/`)  
**Execution Context:** Cloud build container has **NO Android Emulator, NO ADB, and NO physical device attached**.

---

## Overall Device QA Status: `NOT TESTED`

Per strict QA policy, no runtime/device test is marked PASS without actual device execution.

| Category | Test IDs | Status | Evidence / Notes |
|----------|----------|--------|------------------|
| Installation & Startup | `INST-01` | **PASS** (host hash check) | Verified via `sha256sum`: exact match `d12f1f834cea9618277b04a4e87abf707494c792ffa5c7fdc12e571bcac54fbe`. |
| Installation & Startup | `INST-02` – `INST-06` | **NOT TESTED** | Requires OnePlus 10 Pro / Android device. |
| Authentication (live staging) | `AUTH-01` – `AUTH-06` | **NOT TESTED** | Requires live staging Worker calls from device. |
| Location & GPS | `LOC-01` – `LOC-06` | **NOT TESTED** | Requires device GPS hardware & runtime permission dialog. |
| Shopping & Checkout (live staging) | `SHOP-01` – `SHOP-15` | **NOT TESTED** | JVM unit tests cover client logic/DTO parsing only; live API execution pending on device. |
| Account & Secondary | `ACCT-01` – `ACCT-04` | **NOT TESTED** | Requires physical device. |
| Device Quality & Accessibility | `DEV-01` – `DEV-09` | **NOT TESTED** | Requires physical device (screenshots, IME, rotation, TalkBack, font scaling). |

---

## Defect Log Template (Fill During Device QA)
| Defect ID | Test ID | Severity | Description | Screenshot / API Response | Status |
|-----------|---------|----------|-------------|---------------------------|--------|
| — | — | — | *No device defects logged yet (QA pending)* | — | — |
