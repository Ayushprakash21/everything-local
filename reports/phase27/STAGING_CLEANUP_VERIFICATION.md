# Phase 27 — Staging Cleanup Verification

**Script:** `scripts/clean-demo-qa-records.ts` (staging-only, `everybazaar-staging-db`)

| Metric | Before Run 1 | After Run 1 | Run 2 (Idempotency) |
| :--- | :---: | :---: | :---: |
| `demo_products` | 1050 | 1050 | 1050 |
| `live_products` | 1 | 1 | 1 |
| `demo_stores` | 20 | 20 | 20 |
| `live_stores` | 51 | 51 | 51 |
| `demo_merchants` | 20 | 20 | 20 |
| `demo_customers` | 5 | 5 | 5 |
| `demo_riders` | 5 | 5 | 5 |
| `seeded_demo_orders` | 100 | 100 | 100 |
| `qa_demo_orders` | **1** | **0** | **0** |
| `demo_addresses` | 1 | 1 | 1 |
| `demo_carts` | **1** | **0** | **0** |

**Result:** **PASS** — Removed only the 1 QA-generated order and 1 QA cart; second run identified `0` QA orders (100% idempotent).
