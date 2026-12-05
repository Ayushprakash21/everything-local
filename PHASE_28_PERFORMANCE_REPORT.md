# PHASE 28 — PERFORMANCE REPORT

## 1. Observed Staging API Response Times (`https://everybazaar-api-staging.everything-local.workers.dev`)
Measured during live Phase 28 staging probe (`docs/phase-28/evidence/staging_api_and_security_probe.json`):

| Operation | Measured Latency | Status |
| :--- | :---: | :---: |
| Login (`POST /api/auth/login`) | `770 ms` | **Observed (Staging API)** |
| Home Stores (`GET /api/customer/stores`) | `243 ms` | **Observed (Staging API)** |
| Categories (`GET /api/categories`) | `136 ms` | **Observed (Staging API)** |
| Product Listing (`GET /api/customer/products`) | `115 ms` | **Observed (Staging API)** |
| Product Detail (`GET /api/customer/products/:id`) | `97 ms` | **Observed (Staging API)** |
| Cart (`GET /api/customer/cart`) | `130 ms` | **Observed (Staging API)** |
| Checkout (`POST /api/customer/orders/multi-store`) | `200 ms` | **Observed (Staging API)** |
| Order History (`GET /api/customer/orders`) | `168 ms` | **Observed (Staging API)** |

## 2. On-Device Android Performance & Stability
- **Cold Launch Time:** **BLOCKED** (no physical device/emulator attached)
- **Warm Launch Time:** **BLOCKED**
- **Memory Usage / Crashes / ANRs:** **BLOCKED**
