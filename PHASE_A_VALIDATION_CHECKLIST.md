# Phase A — Validation Checklist

**Purpose:** Verification gates to execute **after** explicit approval of remediation PRs (do **not** run against production databases or trigger unapproved deploys).  
**Baseline commit:** `d3448bd95206675a6e9054aeb8de9d12589e0433`

---

## 1. Pre-Implementation Check (Read-Only, Human Action Required)

- [ ] Open Cloudflare Dashboard build log for `Workers Builds: everybazar`:  
  `https://dash.cloudflare.com/6ab31e6d677b2f74c2b27f217c2f4c9c/workers/services/view/everybazar/production/builds/7e316f1f-ca44-45c8-8fa7-5558de225a78`
- [ ] Record the **exact build command** configured for `everybazar` (confirm whether it runs `npm run build` or `npm run build:client`).
- [ ] Record the **exact failing stderr lines** from build `7e316f1f-ca44-45c8-8fa7-5558de225a78` to confirm no separate Wrangler/assets/auth error exists.
- [ ] Open GitHub Actions console log for Run `52759693254` / Job `163296991846` (requires authenticated GitHub access) to verify no extra Step 8 warnings or hidden errors beyond the 3 `deliveryPartner.ts` annotations.
- [ ] Confirm with stakeholders whether **production** (`wrangler.toml:39-41`) still intentionally requires `ENABLE_DEMO_ACCOUNTS = "true"` (decision gate for Option B).

---

## 2. Option A Validation Gates (Minimal `Bindings` Type Fix)

Run in a clean, full clone of the repo on a dedicated fix branch (PR only — do **not** push directly to `main`):

| Step | Command | Expected Result |
|---|---|---|
| 1 | `npm ci` | Exit `0` |
| 2 | `npx prisma generate` | Exit `0` |
| 3 | `npm run validate:environments` | Exit `0` (isolation intact) |
| 4 | `npm run validate:secrets` | Exit `0` (no new secret hygiene violations) |
| 5 | `npm run build:server` | **Exit `0`** — zero TypeScript errors in `server/src/workerRoutes/deliveryPartner.ts` |
| 6 | `npm run build:client` | Exit `0` — emits `./dist/client` cleanly |
| 7 | `git diff --stat` | **Only** `server/src/worker.ts` modified (3 optional `Bindings` properties added) |

---

## 3. Track C Validation Gates (Pre-Existing Vitest Suite & Mobile Checks)

*(Expected to require separate test-harness fixes matching Run `#8` findings before passing.)*

| Step | Command | Expected Result |
|---|---|---|
| 1 | `DATABASE_URL=file:./test.db npm test` *(using isolated ephemeral SQLite test DB, never prod/staging)* | Exit `0` — `catalogue-500-environment.test.ts`, `cart-quantity-controls.test.ts`, and `api-integration.test.ts` all pass without weakening assertions |
| 2 | `npm ci --prefix mobile` | Exit `0` |
| 3 | `npm run typecheck --prefix mobile` | Exit `0` |
| 4 | `npm run test --prefix mobile` | Exit `0` |

---

## 4. Option B Validation Gates (Only If Security Hardening Is Approved)

- [ ] `wrangler.toml` production `[vars]` no longer sets `ENABLE_DEMO_ACCOUNTS = "true"`, `DEMO_RIDER_PHONE`, or `DEMO_RIDER_OTP`.
- [ ] Staging/development demo settings (if retained) are scoped strictly under `[env.development]` / `[env.staging]` or Wrangler secrets.
- [ ] `server/src/workerRoutes/deliveryPartner.ts` has no hardcoded default phone/OTP fallbacks, guards `process.env` safely (or removes it in Workers code), and never echoes OTP in production responses.
- [ ] `npm run validate:environments`, `npm run validate:secrets`, and `npm run build:server` all exit `0`.
- [ ] Non-demo OTP generation and rate-limiting behavior verified via unit/integration tests.
- [ ] Staging smoke test confirms legitimate rider OTP flow still succeeds; production demo bypass returns closed behavior when flag is absent/false.

---

## 5. Cloudflare Preview & Merge Gate

- [ ] GitHub PR check `EveryBazaar CI & Release Protection` completes with **all steps green** (no skipped steps 9–13).
- [ ] Cloudflare preview/branch build for `everybazar` completes **SUCCESS** (verify exact build log in Dashboard).
- [ ] If Track D is approved, verify `everybazar` Cloudflare Dashboard build command matches `npm run build:client` (`deploy:web` semantics) and confirm `everybazar` deploys `./dist/client` + `client/worker.ts` cleanly.
- [ ] No database migrations, no API contract breaks, no force-pushes, and no unintended changes to `android-native/` or existing websites.
- [ ] Obtain explicit code-owner review before merging PR to `main`.
- [ ] After merge, confirm **both** `EveryBazaar CI & Release Protection` and `Workers Builds: everybazar` report **SUCCESS** on the new `main` SHA before resuming Phase 3 device QA or branch reconciliation.
