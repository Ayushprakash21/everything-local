# Phase 27 — Order Lifecycle Reconciliation Report

## Root Cause Analysis
- `server/src/workerRoutes/deliveryPartner.ts:938-957` correctly computes `ParentOrder.status`:
  - `DELIVERED` (+ `paymentStatus: 'PAID'`) only when all non-cancelled, non-rejected `MerchantChildOrder`s have `status === 'DELIVERED'`.
  - `PARTIALLY_FULFILLED` when at least one child is `DELIVERED` while another child remains pending.
- `server/src/worker.ts:2071-2145` (`GET /api/customer/orders`) returns `{ orders, total, hasMore }` (not `{ parentOrders }`). Phase 26's script `step11` failed because it read `custFinal.json?.parentOrders` without falling back to `orders`.

## Enhancements & Regression Coverage
- Added deterministic `id` tie-breaking to `createdAt DESC` sorting and optional `?limit=&offset=` pagination (`total`, `limit`, `offset`, `hasMore`) in `GET /api/customer/orders`.
- Verified in `tests/phase27-remediation.test.ts`:
  - Single-store & multi-store completed orders (`DELIVERED`).
  - Multi-store order with 1 of 2 children delivered remains `PARTIALLY_FULFILLED` (never prematurely `DELIVERED`).
  - Duplicate delivery OTP submission rejected (`409`).
  - Pagination (`?limit=2&offset=0`, `?limit=2&offset=2`), deterministic ordering, repeated refresh consistency, and Customer B ownership isolation.
- Verified live on Staging (`phase26_staging_suite.mjs`): `step11_customerSeesDelivered: true`.
