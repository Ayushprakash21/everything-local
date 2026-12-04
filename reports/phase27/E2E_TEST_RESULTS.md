# Phase 27 — Staging E2E & Security Test Results

**Target:** `https://everybazaar-api-staging.everything-local.workers.dev`

## Lifecycle & E2E Steps (`11/11` Lifecycle + `6/6` Customer UAT + `2/2` Auth)
- Invalid credentials rejected: **PASS** (`401`/`403`)
- Demo customer login (`demo-cust-01`): **PASS** (`200`, `1208 ms`)
- Stores, Categories, Product Detail, Multi-store Cart, MOV Enforcement, Seeded Address (`demo21-addr-01`): **PASS** (`6/6`)
- Step 1–11 Order Lifecycle (`COD checkout` -> `merchant sees` -> `ACCEPTED` -> `PREPARING` -> `READY_FOR_PICKUP` -> `rider sees` -> `accept` -> `arrive` -> `pickup OTP` -> `deliver OTP` -> `customer sees DELIVERED`): **PASS (`11/11`)**

## Security & Isolation (`9/9`)
- Unauthenticated `/api/customer/orders` & `/api/customer/addresses`: **PASS (`401`)**
- Cross-customer address delete & order read: **PASS (`403`/`404`)**
- Cross-merchant product patch & order status change: **PASS (`403`/`404`)**
- Non-admin demo reset: **PASS (`403`)**
- Unauthenticated spoofing headers (`x-pilot-access`, `x-demo-mode`): **PASS (no DEMO leak)**
- DEMO customer blocked from LIVE product: **PASS (`403`)**

## Measured Staging API Latencies
- Login: `1208 ms` | Home: `1080 ms` | Categories: `505 ms` | Product Listing: `334 ms` | Product Detail: `319 ms` | Cart: `913 ms` | Checkout: `1713 ms` | Order History: `136 ms`
