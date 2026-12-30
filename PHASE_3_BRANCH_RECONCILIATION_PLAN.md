# EveryBazaar Phase 3 — Branch Reconciliation Plan

**Date:** 2026-12-30  
**Branches:** `main` vs `feature/everybazaar-500-products-demo-live`  
**Status:** **PLAN ONLY — Do NOT merge, rebase, reset, force-push, or delete branches until explicitly approved.**

---

## 1. Pre-Condition Blocker
Exact shared commits, unique commits, conflicting files, and potentially lost work **cannot** be determined inside this container because `.git` and GitHub API access are absent. Complete the read-only local check from `PHASE_3_GIT_FORENSIC_AUDIT.md` first before executing any step below.

---

## 2. Safe, Reversible Reconciliation Strategy

### Step 1 — Snapshot Both Branches (Zero Risk)
On your local clone:
```bash
git fetch origin --prune
git branch backup/main-pre-phase3 origin/main
git branch backup/feature-500-pre-phase3 origin/feature/everybazaar-500-products-demo-live
```
This guarantees full instant rollback for both branches.

### Step 2 — Classify Every Diverged File
```bash
git diff --name-status origin/feature/everybazaar-500-products-demo-live...origin/main
```
Group every changed path into:
1. **Generated cache noise** (`android-native/.gradle/**`, `android-native/**/build/**`) → drop from tracking only (`git rm -r --cached`).
2. **Configuration template** (`.env.example`, `.gitignore`) → preserve `.env.example` (placeholder-only) and add `!.env.example` in root `.gitignore`.
3. **Android Phase 2 & Phase 3 changes** (`android-native/**`) → keep the latest Phase 2 shared foundation + Phase 3 Customer app intact; never overwrite with older pre-Phase-2 files.
4. **Website / Backend / DB / Infra** (`client/`, `server/`, `worker/`, `database/`, `migrations/`, `wrangler.toml`, `drizzle.config.ts`) → treat `feature/everybazaar-500-products-demo-live` (or verified `origin/main` backend) as authoritative and do **not** overwrite with truncated-import snapshots.

### Step 3 — Dedicated Reconciliation Branch (No Direct Push to `main`)
1. Create a fresh integration branch from the verified canonical base:
   ```bash
   git checkout -b chore/phase3-reconciliation origin/main
   ```
2. Cherry-pick or selectively merge **only** verified non-conflicting commits from `feature/everybazaar-500-products-demo-live` (if any legitimate commits are missing on `main`).
3. Apply approved hygiene fixes:
   - Remove tracked `android-native/.gradle/**` via `git rm -r --cached`
   - Restore placeholder `.env.example` + add `!.env.example` to root `.gitignore`
4. Overlay **only** the verified Phase 2 & Phase 3 `android-native/` files (confirming zero diff outside `android-native/` and Phase 2/3 markdown reports).

### Step 4 — Verification Gate Before PR Merge
- Verify `git diff --stat origin/main -- client server worker database migrations wrangler.toml drizzle.config.ts` shows **zero unintended edits**.
- Re-run CI checks (`.github/workflows/ci.yml`: `npm run validate:environments`, `npm run validate:secrets`, server/client builds, Vitest).
- Re-run Android JVM unit tests and staging builds:
  ```bash
  ./gradlew :core:common:testDebugUnitTest :core:network:testDebugUnitTest :customer:app:testStagingUnitTest :customer:app:assembleStaging
  ```
- Complete physical-device QA on OnePlus 10 Pro (see `PHASE_3_DEVICE_QA_CHECKLIST.md`).
- Open a Pull Request into `main` for explicit human review and approval before merging.

### Step 5 — Branch Retention Policy
- Keep `feature/everybazaar-500-products-demo-live` and both `backup/*` branches intact until PR merge and staging verification are complete.
- Never force-push `main`.
