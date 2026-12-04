# Phase 27 — Android Staging Environment Audit

## Root Cause Discovered
- `android-native/core/network/.../NetworkClient.kt` previously defined `DEFAULT_BASE_URL` and `PRODUCTION_BASE_URL` pointing to `https://everything-local-api.everything-local.workers.dev/api/` and had `if (isDebug) baseUrlProvider() else PRODUCTION_BASE_URL` (line 44).
- `WholesaleBuyerScreen.kt:23` instantiated `NetworkClient(tokenProvider, baseUrlProvider = { apiBaseUrl })` without `isDebug`, causing `isDebug` to default to `false` and silently route staging Wholesale requests to production!

## Remediation Implemented
1. Removed `DEFAULT_BASE_URL`, `PRODUCTION_BASE_URL`, and `STAGING_BASE_URL` constants from `NetworkClient.kt`.
2. Made `baseUrlProvider: () -> String` a required parameter validated by `resolveValidatedBaseUrl()`, throwing `IllegalStateException` / `IllegalArgumentException` if blank or invalid instead of falling back to production.
3. Removed `if (isDebug) ... else PRODUCTION_BASE_URL` so every build variant exclusively uses its own `BuildConfig.API_BASE_URL`.
4. Updated `WholesaleBuyerScreen.kt` to pass `isDebug = BuildConfig.DEBUG`.

## Binary & DEX Verification (`app-staging.apk`)
- **Artifact:** `android-native/customer/app/build/outputs/apk/staging/app-staging.apk`
- **Build Result:** `BUILD SUCCESSFUL in 1m 23s` (`:customer:app:assembleStaging`)
- **Size:** `19,053,619` bytes
- **SHA256:** `4DCF0218EFAA0701CAB8B90D43A6CDD28CA6CE5267E4FD45A8DD176E07BCF5AF`
- **BuildConfig:** `APPLICATION_ID="com.everybazaar.customer"`, `BUILD_TYPE="staging"`, `VERSION_CODE=210`, `VERSION_NAME="2.1.0"`, `API_BASE_URL="https://everybazaar-api-staging.everything-local.workers.dev/api/"`
- **DEX String Audit:**
  - `DEX_HAS_STAGING_URL=True`
  - `DEX_HAS_PROD_URL=False` (0 occurrences of `everything-local-api.everything-local.workers.dev` in compiled DEX)
