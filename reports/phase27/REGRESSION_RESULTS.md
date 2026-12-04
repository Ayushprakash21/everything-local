# Phase 27 — Regression & Build Verification Results

| Gate | Command | Result | Details |
| :--- | :--- | :---: | :--- |
| Server TypeScript Build | `npm run build:server` | **PASS** | `0` errors |
| Staging Client Build | `VITE_API_BASE_URL=https://everybazaar-api-staging.everything-local.workers.dev npm run build:client` | **PASS** | `10.29s`, `740.20 kB` main bundle (`180.04 kB` gzip) |
| Android Customer Staging APK | `.\gradlew.bat :customer:app:assembleStaging` | **PASS** | `1m 23s`, `19,053,619` bytes, SHA256 `4DCF0218EFAA0701CAB8B90D43A6CDD28CA6CE5267E4FD45A8DD176E07BCF5AF`, `DEX_HAS_PROD_URL=False` |
| Phase 27 Remediation Tests | `npx vitest run tests/phase27-remediation.test.ts` | **PASS** | `1 / 1` file, `4 / 4` tests (`11.38s`) |
| Full Sequential Root Vitest Suite | `npx vitest run --no-file-parallelism` | **PASS** | **`49 / 49` files passed, `422 / 422` tests passed** (`236.22s`) |
