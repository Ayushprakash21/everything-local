# EveryBazaar Phase 3 — Repository Hygiene Report

**Date:** 2026-12-30  
**Mode:** Read-only inspection (no `.gitignore` edits or `git rm` executed yet — awaiting approval).

---

## 1. Inspection of `android-native/.gradle/`

All **15 files** inside `android-native/.gradle/` (`8,586,179` logical bytes / `~8.19 MB`; `158.2M` reported disk blocks due to sparse file allocation) are **100% generated Gradle 8.10.2 build caches**, generated during today's Phase 2/3 builds (`2026-12-30 12:48–13:11`):

| Size (Bytes) | Path | Classification | Should Be Version-Controlled? |
|-------------:|------|----------------|-------------------------------|
| 7,280,691 | `android-native/.gradle/8.10.2/executionHistory/executionHistory.bin` | Generated Gradle execution cache | **NO** |
| 838,617 | `android-native/.gradle/8.10.2/fileHashes/fileHashes.bin` | Generated file hash cache | **NO** |
| 155,861 | `android-native/.gradle/8.10.2/checksums/sha1-checksums.bin` | Generated dependency checksum cache | **NO** |
| 134,781 | `android-native/.gradle/8.10.2/fileHashes/resourceHashesCache.bin` | Generated resource hash cache | **NO** |
| 98,693 | `android-native/.gradle/buildOutputCleanup/outputFiles.bin` | Generated output tracker | **NO** |
| 77,415 | `android-native/.gradle/8.10.2/checksums/md5-checksums.bin` | Generated dependency checksum cache | **NO** |
| 52 | `android-native/.gradle/buildOutputCleanup/cache.properties` | Generated cache metadata | **NO** |
| 17 × 4 | `android-native/.gradle/**/\*.lock` (4 lock files) | Runtime Gradle file locks | **NO** |
| 1 | `android-native/.gradle/8.10.2/fileChanges/last-build.bin` | Generated change marker | **NO** |
| 0 × 3 | `android-native/.gradle/{8.10.2,8.10.2/dependencies-accessors,vcs-1}/gc.properties` | Generated GC timestamps | **NO** |

### Gradle Wrapper Integrity (MUST PRESERVE)
Verified present and intact:
- `android-native/gradlew` (8,762 bytes, executable)
- `android-native/gradlew.bat` (2,872 bytes)
- `android-native/gradle/wrapper/gradle-wrapper.jar` (43,583 bytes)
- `android-native/gradle/wrapper/gradle-wrapper.properties` (253 bytes)

---

## 2. Review of Existing `.gitignore` Files

### `/.gitignore` (32 lines)
- Covers: `node_modules/`, `dist/`, `*.db`, `.env`, `.env*`, `.env.*`, `.dev.vars*`, `*.log`, backups, `uploads/*`, `.chrome_*`, `.wrangler/`.
- **Gaps identified:**
  1. **No `!.env.example` exception** — `.env*` unintentionally ignores `.env.example`! (See `PHASE_3_ENV_TEMPLATE_REVIEW.md`.)
  2. **No root-level `android-native/.gradle/` rule** (relying solely on `android-native/.gitignore`). Adding `.gradle/` is unnecessary duplication only if nested `.gitignore` is respected, but adding `**/.gradle/` safely guards against accidental staging from root if tools override nested ignore rules.
  3. **No root `*.keystore` / `*.jks` rule** — note `debug.keystore` (`2,650 bytes`) exists at repository root `/debug.keystore`, outside `android-native/.gitignore`'s scope! (Do **NOT** delete `debug.keystore` — platform build tooling requires it; never commit production/release keystores.)

### `/android-native/.gitignore` (15 lines)
- Already excludes `.gradle`, `build/`, `*/build/`, `*/*/build/`, `local.properties`, `*.hprof`, `hs_err_pid*`, `*.jks`, `*.keystore`, `keystore.properties`, `keystore/keystore.properties`.
- **Recommendation (narrowly scoped):**
  - Change `.gradle` → `.gradle/` (matches directory explicitly) and optionally add `.kotlin/` and `.idea/`.
  - Keep all Gradle wrapper files untouched.

---

## 3. Other Generated / Sensitive Artifacts Checked

| Artifact Type | Local Workspace Status | Risk / Action |
|---------------|------------------------|---------------|
| `android-native/**/build/` | Present (10 module `build/` dirs, generated locally during Gradle builds) | Ignored by `android-native/.gitignore`. Verify via `git ls-files 'android-native/**/build'` on local clone. |
| `local.properties` | **Absent** (compliant) | Keep excluded. |
| `.idea/`, `*.iml`, `*.hprof`, `*.tmp`, `.DS_Store` | **Absent** | None found. |
| `/debug.keystore` (root) | **Present** (2,650 bytes, imported baseline) | **Do NOT delete or modify** (platform environment requirement). Ensure no release keystore is ever committed. |

---

## 4. Proposed Cleanup Commands (Awaiting Approval — Run Locally Where `.git` Exists)

```bash
# 1. Inspect what is actually tracked before removing anything
git ls-files android-native/.gradle
git ls-files 'android-native/**/build'

# 2. On a dedicated cleanup branch (reversible):
git checkout -b chore/repo-hygiene-cleanup

# 3. Remove ONLY tracked generated Gradle caches from Git index (keeps local files intact)
git rm -r --cached android-native/.gradle

# 4. Update root .gitignore with `!.env.example` (optional `android-native/.gradle/` guard)
#    and commit cleanly after review
```
