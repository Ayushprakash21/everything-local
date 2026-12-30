# Phase A — Regression Risk Report

**Repository:** `https://github.com/Ayushprakash21/everything-local`  
**Commits assessed:** `d3448bd9` (docs), `fad70203` (Android Phase 3), `e8426bf9` (`.env.example` removal + `gradlew` mode), `e89e61a7` (introducing commit)  
**Mode:** Strictly Read-Only

---

## 1. Did Recent Android / Docs Commits Cause the Failure?

**NO.** Verified directly from GitHub commit file lists:

| Commit | Summary | Files Changed | Touched `server/` / `client/` / `wrangler*.toml` / `package.json` / `.github/`? | Could Cause Step 8 or `everybazar` Failure? |
|---|---|---|---|---|
| **`d3448bd9`** | `docs: add Phase 3 git forensic and hygiene audit reports` | **10 `.md` files** (`+534/-0`) | **No (0 files)** | **No** |
| **`fad70203`** | `refactor(core): enhance authentication session management and image resolver` | **111 files** (`+10227/-2211`): 103 in `android-native/` + 8 root `.md` reports | **No (0 files)** | **No** |
| **`e8426bf9`** | `chore: update environment variables and gradle wrapper permissions` | **2 files**: deleted `.env.example` (`-23`), `chmod` on `android-native/gradlew` (`+0/-0`) | **No (0 files)** | **No** (Steps 6–7 still passed; Run `#11` `c69688bf` already failed identically) |
| **`e89e61a7`** | `fix(auth-demo): provision verified demo accounts...` | **18 files**: includes `server/src/worker.ts`, `server/src/workerRoutes/deliveryPartner.ts`, `wrangler.toml` | **YES** | **YES — exact introducing commit** |

---

## 2. Blast-Radius & Risk Matrix

| System Component | Impact of Current Failure | Impact of Option A (Type-Only Unblock) | Impact of Option B (Security Hardening) | Risk Level |
|---|---|---|---|---|
| **Server TypeScript build (`build:server`)** | **Broken** at `deliveryPartner.ts:161,162,166` | **Fixed** (adds optional fields to `Bindings`) | Low (verify `tsc` stays green after edits) | **Low (Option A)** |
| **Customer Website (`everybazar`, `wrangler.web.toml`)** | **Blocked from deploying** since `e89e61a7` (last good build: `1b9409d2`). Production site remains live on previous build. | **Likely unblocked** *if* Cloudflare runs `npm run build` (must confirm in Dashboard log) | No web code impact unless web UI invokes demo rider OTP | **Low–Medium** (verify log first) |
| **API Contracts** | Unchanged by `fad70203`/`d3448bd9` | **Unchanged** (compile-time types only) | **Changes demo rider OTP response** if `devOtp` / OTP message text is removed in production | **None (A) / Medium (B)** |
| **Cloudflare Environment Isolation (`validate:environments`)** | **Passing** (Step 6 green on `d3448bd9`) | Unchanged | **Improves isolation** by removing demo flags from production `[vars]` | **Low** |
| **Auth Backend & Demo Accounts** | Already altered in `e89e61a7` (demo flags active in `wrangler.toml` production `[vars]`) | **Unchanged** (preserves existing behavior) | **Intentional breaking change for production demo rider login** if disabled; confirm QA/stakeholder reliance first | **High risk of surprise if unapproved (B)** |
| **Database / D1 Schemas & Migrations** | Untouched (`prisma generate` passed in Step 5) | Untouched | Untouched | **None** |
| **Android Apps (`android-native/`)** | Staging APK unaffected (`d12f1f83...`) | Untouched | Only affected if Android QA uses production demo rider login (staging should remain independent) | **Low** |
| **Existing Websites (Customer, Merchant, Rider, Wholesale, Admin)** | Untouched by `fad70203`/`d3448bd9`; web deploys paused on `everybazar` | Untouched | Untouched | **None** |
| **Mobile CI (`mobile/` TypeScript & Vitest)** | **Unverified since before Run `#8`** (skipped because Step 8/10 failed) | Will remain skipped until Step 10 (Vitest) is also green | Same | **Medium (blind spot)** |

---

## 3. Hidden Risks to Watch

1. **Downstream blind spot:** Because Step 8 stops the workflow early, **Steps 9–13** (`build:client`, `npm test`, and all `mobile/` checks) have **not executed** on any commit from `e89e61a7` through `d3448bd9`. Fixing Step 8 alone may immediately surface Step 10 Vitest failures (as seen on `1b9409d2`) and potentially mobile failures.
2. **Production demo-flag exposure persists under Option A:** Option A unblocks compilation **while leaving `ENABLE_DEMO_ACCOUNTS = "true"`, `DEMO_RIDER_PHONE`, and `DEMO_RIDER_OTP` in production `[vars]`** (`wrangler.toml:39-41`) and hardcoded fallbacks/OTP echo in `deliveryPartner.ts:161-205`. Track Option B promptly with explicit approval.
3. **Branch divergence (`ahead_by: 3, behind_by: 60`):** `main` has diverged significantly from `feature/everybazaar-500-products-demo-live` (merge-base `c69688bf`). Do **not** merge/rebase those branches until CI is green and reconciliation is explicitly approved.
4. **Workers `process.env` access:** `deliveryPartner.ts:161` references `process.env.ENABLE_DEMO_ACCOUNTS`. Without Node.js compatibility or a `typeof process !== 'undefined'` guard, this can throw a `ReferenceError` at runtime in Workers whenever `c.env.ENABLE_DEMO_ACCOUNTS !== 'true'`.
5. **Production protection currently working:** Because `Workers Builds: everybazar` failed, **no broken commit since `e89e61a7` was promoted to production**. Wait for green CI + confirmed Cloudflare preview before merging any fix to `main`.
