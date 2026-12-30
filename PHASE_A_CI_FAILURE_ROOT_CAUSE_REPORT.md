# Phase A — CI Failure Root Cause Report

**Repository:** `https://github.com/Ayushprakash21/everything-local`  
**Target branch:** `main`  
**Latest investigated commit:** `d3448bd95206675a6e9054aeb8de9d12589e0433` (`docs: add Phase 3 git forensic and hygiene audit reports`)  
**Previous Android commit:** `fad702039a431e5b175d839c16b0044b3b9c7a3b` (`refactor(core): enhance authentication session management and image resolver`)  
**Mode:** Strictly Read-Only Investigation (zero source, workflow, database, branch, or deployment changes made)  
**Date:** 2026-12-30

---

## 1. Executive Summary

| Check | Commit | Status | Root Cause Classification |
|---|---|---|---|
| **GitHub Actions:** `EveryBazaar CI & Release Protection` (Run `52759693254`, Job `163296991846`) | `d3448bd9` | **FAILURE** at Step 8 (`Server TypeScript Build Check`) | **Pre-existing** TypeScript defect introduced in commit **`e89e61a7`** (Run `#9`, `2026-11-29T12:44:30Z`). **NOT** caused by `fad70203` or `d3448bd9`. |
| **Cloudflare:** `Workers Builds: everybazar` (Check `163297085425`, Build `7e316f1f-ca44-45c8-8fa7-5558de225a78`) | `d3448bd9` | **FAILURE** | **Pre-existing** inflection at **`e89e61a7`** (`1b9409d2` passed; `e89e61a7`–`d3448bd9` all failed). Exact build command/log requires Cloudflare Dashboard auth (unverified directly — see Section 4). |
| **Secondary pre-existing CI failure (masked downstream)** | `1b9409d2` (Run `#8`, `46259462539`) | **FAILURE** at Step 10 (`Execute Full Platform Vitest Suite`) | Runs `#1`–`#14` have all failed overall. Once Step 8 is fixed, Step 10 is expected to surface pre-existing Vitest failures (Section 5). |

**Bottom line:** Neither the Phase 3 Android commit (`fad70203`) nor the Phase 3 docs commit (`d3448bd9`) caused the CI or Cloudflare failures.

---

## 2. Evidence & Visibility Limitations

| Evidence Source | Status | Notes |
|---|---|---|
| GitHub REST API (`api.github.com/repos/Ayushprakash21/everything-local`) | **Accessible (read-only)** | Verified run metadata, job steps, check-run annotations, commit diffs, branch comparison, and source files at `d3448bd9`. |
| Raw GitHub Actions full console log (`GET /actions/jobs/163296991846/logs`) | **Blocked (HTTP 403)** | Requires authenticated GitHub session. Exact compiler errors were retrieved from public `check-runs/163296991846/annotations`. |
| Cloudflare Workers Build logs (`dash.cloudflare.com/.../7e316f1f-ca44-45c8-8fa7-5558de225a78`) | **Blocked (private auth)** | GitHub check-run annotations for Cloudflare returned `[]`. Exact Cloudflare build command and stderr remain **unverified** and are clearly separated from confirmed facts below. |
| Local workspace (`/app/applet`) | **Truncated import** | Contains `.github/workflows/ci.yml` and `.env.example`, plus `android-native/` and docs. Missing `.git`, `server/`, `worker/`, `prisma/`, `wrangler.toml`, `package.json`, `mobile/`, `scripts/`. All server/config findings were read directly from GitHub at `d3448bd9`. |

---

## 3. Exact GitHub Actions Failure (Run `52759693254`)

- **Workflow:** `EveryBazaar CI & Release Protection` (`.github/workflows/ci.yml`)
- **Run Number:** `#14`
- **Event / Branch:** `push` / `main`
- **SHA:** `d3448bd95206675a6e9054aeb8de9d12589e0433`
- **Window:** `2026-12-30T13:27:22Z` – `2026-12-30T13:28:22Z`
- **Job ID:** `163296991846` (`Build, Validate Isolation & Regression Test`)

### 3.1 Step-by-Step Outcome

| # | Step (`.github/workflows/ci.yml`) | Command | Result |
|---|---|---|---|
| 1 | Set up job | — | `success` |
| 2 | Checkout Repository | `actions/checkout@v4` | `success` (Node 20 deprecation warning) |
| 3 | Setup Node.js | `actions/setup-node@v4` (`node-version: 20`) | `success` (Node 20 deprecation warning) |
| 4 | Install Root Dependencies | `npm ci` | `success` |
| 5 | Generate Prisma Client | `npx prisma generate` | `success` |
| 6 | Validate Cloudflare Environment Isolation | `npm run validate:environments` | `success` |
| 7 | Validate Secret Hygiene & Fail-Closed Auth | `npm run validate:secrets` | `success` |
| **8** | **Server TypeScript Build Check** | **`npm run build:server` (`tsc -p server/tsconfig.json`, `strict: true`)** | **`failure` (exit code 2)** |
| 9 | Client Vite Production Build | `npm run build:client` | `skipped` |
| 10 | Execute Full Platform Vitest Suite | `npm test` | `skipped` |
| 11 | Install Mobile Dependencies | `npm ci --prefix mobile` | `skipped` |
| 12 | Mobile TypeScript Strict Check | `npm run typecheck --prefix mobile` | `skipped` |
| 13 | Mobile Vitest Suite | `npm run test --prefix mobile` | `skipped` |

### 3.2 Exact Compiler Output (from Check-Run Annotations)

All three errors are in `server/src/workerRoutes/deliveryPartner.ts`:

1. **`server/src/workerRoutes/deliveryPartner.ts:161:33`**  
   `Property 'ENABLE_DEMO_ACCOUNTS' does not exist on type 'Bindings'.`
2. **`server/src/workerRoutes/deliveryPartner.ts:162:34`**  
   `Property 'DEMO_RIDER_PHONE' does not exist on type 'Bindings'.`
3. **`server/src/workerRoutes/deliveryPartner.ts:166:16`**  
   `Property 'DEMO_RIDER_OTP' does not exist on type 'Bindings'.`

### 3.3 Non-Fatal Warning Annotation

- `.github:2` — `Node.js 20 is deprecated. The following actions target Node.js 20 but are being forced to run on Node.js 24: actions/checkout@v4, actions/setup-node@v4.`

### 3.4 Exact Code Root Cause

In `server/src/worker.ts:18-25`, the Worker `Bindings` type declares only six properties:

```ts
export type Bindings = {
  DB: D1Database;
  MEDIA_BUCKET: R2Bucket;
  CACHE_KV: KVNamespace;
  ENVIRONMENT?: string;
  JWT_SECRET?: string;
  CORS_ORIGIN?: string;
};
```

In `server/src/workerRoutes/deliveryPartner.ts:161-167`, the code reads three undeclared fields from `c.env`:

```ts
const isDemoEnabled = c.env.ENABLE_DEMO_ACCOUNTS === 'true' || process.env.ENABLE_DEMO_ACCOUNTS === 'true';
const demoRiderPhone = c.env.DEMO_RIDER_PHONE || /* fallback redacted */;
const isDemoRider = isDemoEnabled && normalizedPhone === demoRiderPhone;

const otp = isDemoRider
  ? (c.env.DEMO_RIDER_OTP || /* fallback redacted */)
  : generateSecureOtp();
```

### 3.5 Introducing Commit Proof

- **Commit:** `e89e61a7d5a52b5b3c201cdf177831dab03ca08b` (`2026-11-29T12:44:30Z`)
- **Message:** `fix(auth-demo): provision verified demo accounts, resolve login failures, fix customer login & wholesale layout, and publish fresh v2.0.0 APKs to R2`
- **Relevant files changed (out of 18 total):**
  - `server/src/workerRoutes/deliveryPartner.ts` (`+15/-5`) — added `c.env.ENABLE_DEMO_ACCOUNTS`, `c.env.DEMO_RIDER_PHONE`, and `c.env.DEMO_RIDER_OTP` reads.
  - `wrangler.toml` (`+3/-0`) — added `ENABLE_DEMO_ACCOUNTS = "true"`, `DEMO_RIDER_PHONE`, and `DEMO_RIDER_OTP` under production `[vars]` (lines `39-41`).
  - `server/src/worker.ts` (`+4/-3`) — did **not** add those three properties to `Bindings`.
- **Commit-by-commit timeline:**
  - `1b9409d2` (Run `#8`, `2026-11-29T11:53Z`): Step 8 **PASSED**; Cloudflare **SUCCESS**.
  - `e89e61a7` (Run `#9`, `2026-11-29T12:44Z`): Step 8 **FAILED** (`deliveryPartner.ts:161,162,166`); Cloudflare **FAILURE**.
  - `0049dd7d` (Run `#10`): Step 8 **FAILED** (same 3 errors); Cloudflare **FAILURE**.
  - `c69688bf` (Run `#11`): Step 8 **FAILED** (same 3 errors); Cloudflare **FAILURE**.
  - `e8426bf9` (Run `#12`): Step 8 **FAILED** (same 3 errors); Cloudflare **FAILURE**.
  - `fad70203` (Run `#13`): Step 8 **FAILED** (same 3 errors); Cloudflare **FAILURE**.
  - `d3448bd9` (Run `#14`): Step 8 **FAILED** (same 3 errors); Cloudflare **FAILURE**.

*(Note: Literal fallback/demo values in `wrangler.toml:40-41`, `deliveryPartner.ts:162,166`, and `server/src/worker.ts` are intentionally omitted from this report.)*

### 3.6 Additional Findings in `deliveryPartner.ts` & `wrangler.toml`

1. **Production demo flag enabled in `wrangler.toml:39-41`:** `[vars]` applies to the production worker (`name = "everything-local-api"`) and sets `ENABLE_DEMO_ACCOUNTS = "true"` plus committed `DEMO_RIDER_PHONE` and `DEMO_RIDER_OTP` entries (values redacted).
2. **OTP exposure in API response (`deliveryPartner.ts:192-205`):** When `isDemoRider` is true, `userMessage` embeds the OTP value directly in the response text, and a `devOtp` field comment states it is exposed in development or demo rider mode.
3. **Hardcoded fallbacks (`deliveryPartner.ts:162,166`):** If env vars are unset, the route falls back to hardcoded defaults instead of failing closed.
4. **Workers runtime risk (`deliveryPartner.ts:161`):** Reads `process.env.ENABLE_DEMO_ACCOUNTS` directly without guarding `typeof process !== 'undefined'`.
5. **Security-policy context:** A separate `COMPROMISED_FALLBACK_SECRET` guard exists in `server/src/worker.ts` (value intentionally omitted). This was not the cause of Step 8 failure (`validate:secrets` in Step 7 passed).

---

## 4. Cloudflare Build Failure Analysis (`Workers Builds: everybazar`)

- **Check ID:** `163297085425`
- **Build ID:** `7e316f1f-ca44-45c8-8fa7-5558de225a78`
- **Cloudflare App / Target Worker:** `everybazar` (production build trigger)
- **Dashboard URL:** `https://dash.cloudflare.com/6ab31e6d677b2f74c2b27f217c2f4c9c/workers/services/view/everybazar/production/builds/7e316f1f-ca44-45c8-8fa7-5558de225a78`

### 4.1 Confirmed Facts

- **`wrangler.web.toml` defines `everybazar`:**
  - `name = "everybazar"`
  - `main = "client/worker.ts"` (5-line static asset fetcher calling `env.ASSETS.fetch(request)`)
  - `[assets] directory = "./dist/client"`, `not_found_handling = "single-page-application"`, `binding = "ASSETS"`
- **`wrangler.toml` defines the API worker separately:**
  - Production API worker: `everything-local-api`
  - Development API worker: `everybazaar-api-dev` (`[env.development]`)
  - Staging API worker: `everybazaar-api-staging` (`[env.staging]`)
- **`package.json` defines:**
  - `"build:server": "tsc -p server/tsconfig.json"`
  - `"build:client": "vite build --config client/vite.config.ts --emptyOutDir"`
  - `"build": "npm run build:server && npm run build:client"`
  - `"deploy:web": "npm run build:client && wrangler deploy --config wrangler.web.toml"`
  - `"deploy:api": "npm run build:server && wrangler deploy --config wrangler.toml"`
- **`e89e61a7` touched ZERO files in `client/`, `client/worker.ts`, or `wrangler.web.toml`**, yet `Workers Builds: everybazar` flipped at `e89e61a7`:
  - `1b9409d2`: **SUCCESS** (`build e092877f-f65e-487a-840a-41eeba25aeac`)
  - `e89e61a7`: **FAILURE** (`build a6e56fb5-1336-4728-8d87-0e6b02e44570`)
  - `0049dd7d` → `d3448bd9`: **ALL FAILURE** (`639e057c`, `97f7e814`, `93a2582e`, `71c92a01`, `7e316f1f`)

### 4.2 Confirmed Fact vs. Hypothesis

| Statement | Classification |
|---|---|
| `Workers Builds: everybazar` turned red on the exact same commit `e89e61a7` as GitHub Actions Step 8. | **Confirmed fact** |
| `everybazar` deploys `wrangler.web.toml` (`client/worker.ts` + `./dist/client`), not `wrangler.toml`. | **Confirmed fact** |
| `e89e61a7` modified zero client/web-worker files. | **Confirmed fact** |
| Cloudflare Workers Builds for `everybazar` likely runs `npm run build` (which executes `build:server && build:client`) instead of `npm run build:client`, causing the `deliveryPartner.ts` TS error to abort the web worker build before Vite runs. | **Strong hypothesis (unverified — requires Cloudflare Dashboard build log/config inspection)** |
| No other failure exists in Cloudflare's deploy step (e.g., Wrangler auth, quota, `wrangler.web.toml` config). | **Unverified until Dashboard log is inspected** |

### 4.3 Production Impact

- **Production was NOT broken by `d3448bd9` or `fad70203`.** Because `Workers Builds: everybazar` **failed** on `e89e61a7` and every subsequent commit, Cloudflare did not promote those failed builds. Production remained on the last successful build (`1b9409d2` or earlier).
- **Operational impact:** Production web deployments from `main` have been blocked since `e89e61a7` (`2026-11-29`). Staging (`everybazaar-api-staging`) is configured separately under `[env.staging]` in `wrangler.toml`.

---

## 5. Pre-Existing Downstream Failure (Run `#8`, `1b9409d2`)

Before `e89e61a7` broke Step 8, Run `#8` (`46259462539`) passed Step 8 and Step 9 (`build:client`), then **failed in Step 10 (`Execute Full Platform Vitest Suite`)**. Exact check-run annotations from Job `141335562102`:

1. `tests/catalogue-500-environment.test.ts:9,16` — `PrismaClientInitializationError` on `prisma.catalogueProduct.count()` and `findMany()` (missing/uninitialized `DATABASE_URL` in CI environment).
2. `tests/cart-quantity-controls.test.ts:24` — `AssertionError: expected undefined to be defined`.
3. `tests/api-integration.test.ts:45,65,92,120,164,192` — HTTP `500` instead of `200`, `TypeError: Cannot read properties of undefined` (`.products` / `.find`), and HTTP `403` instead of `200`.

These are **pre-existing** and **independent** of the `deliveryPartner.ts` TypeScript error, `fad70203`, and `d3448bd9`.

---

## 6. Corrections to Earlier Phase 3 Forensic Notes

Because local `.git` and `gh` CLI were absent in the truncated workspace, earlier Phase 3 reports marked Git branch history as blocked. Subsequent read-only inspection via the public GitHub REST API verified:

1. **Branch divergence (`feature/everybazaar-500-products-demo-live...main`):**
   - `status`: `diverged`
   - `ahead_by`: `3` (unique commits on `main`: `e8426bf9`, `fad70203`, `d3448bd9`)
   - `behind_by`: `60`
   - `merge_base`: `c69688bff98af22c4253bff3b8e08c4ef5b47050`
2. **`.env.example` deletion in `e8426bf9`:**
   - Removed a **23-line** template containing 9 keys (`DATABASE_URL`, `PORT`, `NODE_ENV`, `JWT_SECRET`, `ALLOWED_ORIGINS`, `ADMIN_BOOTSTRAP_TOKEN`, `MIN_ORDER_VALUE_PAISE`, `DEFAULT_COMMISSION_PCT`, `DEFAULT_RADIUS_KM`) — **not** the 7-line placeholder copy present locally. (Only key names/lengths inspected; values were not printed.)
   - Only other file in `e8426bf9`: `android-native/gradlew` mode change (`+0/-0`).
