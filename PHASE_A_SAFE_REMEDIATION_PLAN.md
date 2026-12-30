# Phase A — Safe Remediation Plan

**Status:** **PLAN ONLY — AWAITING EXPLICIT APPROVAL**  
**No source files, workflows, tests, configs, branches, or deployments have been modified.**  
**Target commit investigated:** `d3448bd95206675a6e9054aeb8de9d12589e0433`

---

## 1. Guiding Principles

1. **Zero unapproved changes to auth, pricing, or production flags.**
2. **Separate CI unblock from security hardening** so reviewers can approve minimal type safety independently from changing production demo-account behavior.
3. **Never weaken, skip, or disable CI checks or tests.**
4. **Never deploy directly from a broken `main`; validate via feature branch + PR.**
5. **Confirm Cloudflare Dashboard build command/log before changing `wrangler.web.toml` or build settings.**

---

## 2. Confirmed Defects vs. Unverified Hypotheses

| Item | Status | Remediation Scope |
|---|---|---|
| `Bindings` missing `ENABLE_DEMO_ACCOUNTS`, `DEMO_RIDER_PHONE`, `DEMO_RIDER_OTP` (`server/src/worker.ts:18-25`) | **Confirmed defect** | Option A (minimal type-only unblock) |
| `wrangler.toml:39-41` sets `ENABLE_DEMO_ACCOUNTS = "true"` + demo rider phone/OTP in production `[vars]`; `deliveryPartner.ts:161-166,192-205` has hardcoded fallbacks, unguarded `process.env`, and returns OTP in response | **Confirmed security/runtime hygiene findings** | Option B (separate security-hardening PR — **requires explicit product/security approval**) |
| Step 10 Vitest failures (`catalogue-500-environment.test.ts`, `cart-quantity-controls.test.ts`, `api-integration.test.ts`) seen in Run `#8` (`1b9409d2`) | **Confirmed pre-existing CI failures** | Track C (separate test/env remediation PR) |
| Node.js 20 deprecation warning in `actions/checkout@v4` & `actions/setup-node@v4` (`.github/workflows/ci.yml:21,24`) | **Confirmed warning** | Track D (low-risk workflow maintenance) |
| Cloudflare `everybazar` build fails because it invokes `npm run build` (`build:server && build:client`) instead of `npm run build:client` | **Hypothesis — unverified** | Confirm in Cloudflare Dashboard before editing build config |
| `e8426bf9` deleted the 23-line `.env.example` template | **Confirmed repository hygiene regression** | Optional Track E (restore sanitized `.env.example` template) |

---

## 3. Remediation Options (Choose Explicitly)

### Option A — Minimal Type-Only CI Unblock *(Recommended First PR)*

**Goal:** Resolve the exact 3 TypeScript compiler errors in Step 8 (`npm run build:server`) **without changing any runtime behavior, auth rules, or production config**.

- **Branch:** Create a short-lived fix branch (e.g., `fix/worker-bindings-demo-types`) from `main` (PR-only, no force-push).
- **File touched (1 file):** `server/src/worker.ts` lines `18-25`.
- **Change:** Add the three optional string properties to `Bindings`:
  ```ts
  export type Bindings = {
    DB: D1Database;
    MEDIA_BUCKET: R2Bucket;
    CACHE_KV: KVNamespace;
    ENVIRONMENT?: string;
    JWT_SECRET?: string;
    CORS_ORIGIN?: string;
    ENABLE_DEMO_ACCOUNTS?: string;
    DEMO_RIDER_PHONE?: string;
    DEMO_RIDER_OTP?: string;
  };
  ```
- **Runtime impact:** **None** (TypeScript compile-time type declaration only; compiled JS behavior is unchanged).
- **Risk:** Very Low.
- **Limitation:** Does **not** fix the pre-existing Step 10 Vitest failures, does **not** remove demo accounts from production `[vars]`, and only fixes `Workers Builds: everybazar` **if** Cloudflare's build step fails on `build:server` (must verify in Cloudflare Dashboard).

### Option B — Security Hardening Follow-Up *(Separate PR — Requires Explicit Approval)*

**Goal:** Remove demo-account bypass exposure from production configuration and harden `deliveryPartner.ts`.

- **Files touched:** `wrangler.toml:39-41`, `server/src/workerRoutes/deliveryPartner.ts:161-205` (and mirrored Express route `server/src/routes/deliveryPartner.ts` if applicable — audit before editing).
- **Proposed changes (each requires explicit approval):**
  1. Remove `ENABLE_DEMO_ACCOUNTS = "true"`, `DEMO_RIDER_PHONE`, and `DEMO_RIDER_OTP` from production `[vars]` in `wrangler.toml:39-41`; scope demo flags strictly to `[env.development]` / `[env.staging]` (or Wrangler secrets) only if demo login is still desired in non-production.
  2. Guard `process.env` access with `typeof process !== 'undefined'` (or remove `process.env` fallback in the Workers route, relying solely on `c.env`).
  3. Remove hardcoded default demo phone/OTP fallbacks in `deliveryPartner.ts:162,166` (fail closed when env vars are missing).
  4. Never include OTP values in `userMessage` / `devOtp` outside explicit non-production environments (`ENVIRONMENT !== 'production'`).
- **Warning:** Disabling `ENABLE_DEMO_ACCOUNTS` in production will break demo rider login on production if QA/reviewers rely on it. **Do NOT apply Option B without explicit sign-off.**

### Track C — Pre-Existing Vitest Failures (Separate PR — Required for Green CI)

After Option A unblocks Step 8, Step 9 (`build:client`) is expected to run and Step 10 (`npm test`) is expected to reproduce Run `#8`'s failures:

1. **`tests/catalogue-500-environment.test.ts:9,16`:** Provide an isolated ephemeral SQLite/test `DATABASE_URL` (and schema push/seed) or mock boundary in CI — **do not** point CI at staging or production D1/DB.
2. **`tests/api-integration.test.ts` & `tests/cart-quantity-controls.test.ts`:** Diagnose why endpoints returned `500`, `403`, and `undefined` in Run `#8` (inspect local output with `DATABASE_URL` set and check whether test auth/env setup matches current fail-closed auth rules). Fix root cause in test harness or fixtures **without** weakening assertions or production auth checks.

### Track D — Cloudflare `everybazar` Build Configuration Check

1. Open Cloudflare Dashboard build log for `7e316f1f-ca44-45c8-8fa7-5558de225a78`.
2. Verify the exact failing command and error message.
3. If it confirms `npm run build` is executed for the web-only `everybazar` worker (`wrangler.web.toml`), consider **separately approving** updating the Cloudflare Dashboard build command for `everybazar` to `npm run build:client` (matching `package.json`'s `deploy:web` script) so future API server builds and Customer website builds remain cleanly decoupled.

### Track E — Repository Hygiene & Maintenance *(Optional, Approval Required)*

- Upgrade `actions/checkout@v4` → latest Node 24-compatible major and `actions/setup-node@v4` → latest Node 24-compatible major (with `node-version: 22` or `24` after compatibility verification) to clear deprecation warnings.
- Restore a **sanitized, placeholder-only** `.env.example` (9 keys deleted in `e8426bf9`) only after verifying no real secrets are included.
- Handle `main` vs `feature/everybazaar-500-products-demo-live` divergence (`ahead_by: 3, behind_by: 60`, merge-base `c69688bf`) in a separate approved Git reconciliation plan — do **not** mix branch reconciliation with CI remediation.

---

## 4. Recommended Execution Sequence (Once Approved)

1. **Human check (read-only):** Inspect Cloudflare build log `7e316f1f-ca44-45c8-8fa7-5558de225a78` and share/confirm the failing step & build command.
2. **PR 1 (Option A):** Type-only `Bindings` fix in `server/src/worker.ts` → verify Step 8 passes and observe Step 9 + Step 10 + Cloudflare preview outcome.
3. **PR 2 (Track C):** Fix CI Vitest test environment / `DATABASE_URL` + diagnose `api-integration` and `cart-quantity-controls` failures → achieve full green CI (including mobile steps 11–13).
4. **PR 3 (Option B, if approved):** Production demo-flag hardening & OTP response safety.
5. **PR 4 (Track D/E, if approved):** Cloudflare web build decoupling (`npm run build:client`), Node 24 action versions, and `.env.example` restoration.

---

## 5. Approval Gate

No changes will be executed until you explicitly approve which tracks to run:

- [ ] Approve **Option A** (minimal `Bindings` type fix in `server/src/worker.ts`)
- [ ] Approve **Option B** (production demo-account & OTP security hardening)
- [ ] Approve **Track C** (Vitest CI test-harness investigation & fix)
- [ ] Approve **Track D** (Cloudflare `everybazar` build command review/decoupling)
- [ ] Approve **Track E** (Actions Node 24 bump & sanitized `.env.example` restore)
