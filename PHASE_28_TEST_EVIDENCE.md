# PHASE 28 — TEST EVIDENCE

## 1. Evidence Artifacts (`docs/phase-28/evidence/`)
- `docs/phase-28/evidence/adb_devices_check.txt` — `adb version` (`1.0.41`) and `adb devices -l` (empty)
- `docs/phase-28/evidence/dex_url_check.txt` — `APK_SHA256=4DCF0218EFAA0701CAB8B90D43A6CDD28CA6CE5267E4FD45A8DD176E07BCF5AF`, `DEX_HAS_STAGING_URL=True`, `DEX_HAS_PROD_URL=False`
- `docs/phase-28/evidence/staging_api_and_security_probe.json` — Live staging probe results (`28/28` checks passed)
- `docs/phase-28/evidence/staging_cleanup_run1.txt` — Run 1 cleanup (`qa_demo_orders: 2 -> 0`, `demo_carts: 1 -> 0`)
- `docs/phase-28/evidence/staging_cleanup_run2.txt` — Run 2 cleanup (`QA_ORDERS_IDENTIFIED: 0`, idempotent)

## 2. Live Staging Probe Summary (`28 / 28` Passed)
- **Authentication (`2/2`):** Invalid credentials rejected (`401`/`403`), demo customer login (`200`)
- **Customer Discovery & Cart (`6/6`):** Stores loaded (`200`), categories loaded (`200`), product detail (`200`), MOV `< ₹199` rejected (`400`), multi-store cart (`200`), seeded address `demo21-addr-01` loaded (`200`)
- **Order Lifecycle (`11/11`):** Customer COD checkout (`201`) -> Merchant sees order -> `ACCEPTED` -> `PREPARING` -> `READY_FOR_PICKUP` -> Rider sees task -> Accepts -> Arrives -> Pickup OTP -> Deliver OTP -> Customer sees `DELIVERED`
- **Security & Isolation (`9/9`):** Unauth `/orders` & `/addresses` (`401`), cross-customer address delete & order read blocked, cross-merchant product patch & order status update blocked, non-admin demo reset blocked (`403`), spoofed headers do not leak DEMO, DEMO customer blocked from LIVE (`403`)

## 3. Physical Android Device Tests (Section 5, 6, 7)
- **Status:** **BLOCKED** (0/0 executed on device — no physical Android device or emulator attached). No device screenshots or `adb logcat` dumps exist.
