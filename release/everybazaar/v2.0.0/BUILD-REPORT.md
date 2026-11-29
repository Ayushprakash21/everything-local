# EveryBazaar Ecosystem v2.0.0 — Official Release Build & OTP Audit Report

**Repository:** `https://github.com/Ayushprakash21/everything-local`  
**Brand:** EveryBazaar  
**Tagline:** Your Neighbourhood. Your Marketplace.  
**Version:** 2.0.0 (versionCode: 200)  
**Release Date:** November 29, 2026  
**Build Tooling:** Gradle 8.10.2 / Android Gradle Plugin 8.7.2 / Kotlin 2.0.21 / Jetpack Compose / Android SDK 35  

---

## 1. Executive Summary

All four native Android applications across the EveryBazaar commerce network have been completely rebuilt from a clean state (`gradlew clean`), cryptographically signed with the official production release keystore, and published to Cloudflare R2 object storage and D1 database.

Additionally, a comprehensive security audit of OTP authentication across the EveryBazaar Delivery Partner app and backend API was completed, resolving the infinite loading spinner issue, eliminating hardcoded OTP bypasses, and establishing production-grade security controls.

The deliverables are live and available for download at:
- **Download Portal:** `https://everybazar.everything-local.workers.dev/apps`
- **Live API Catalogue:** `https://everything-local-api.everything-local.workers.dev/api/apps`
- **Staged Local Release Directory:** `release/everybazaar/v2.0.0/`

---

## 2. Release Applications Matrix (v2.0.0 Live)

| Application | Package Identifier (`applicationId`) | Version Code | Version Name | Visible App Name (`app_name`) | Binary File | Binary Size | Signing Status | R2 Key |
|---|---|---|---|---|---|---|---|---|
| **EveryBazaar Customer** | `com.everybazaar.customer` | `200` | `2.0.0` | `EveryBazaar Customer` | `EveryBazaar-Customer-v2.0.0.apk` | 12.33 MB (12,931,677 bytes) | **VERIFIED** (1 signer, v1/v2/v3) | `app-releases/customer/v2-2.0.0.apk` |
| **EveryBazaar Seller** | `com.everybazaar.seller` | `200` | `2.0.0` | `EveryBazaar Seller` | `EveryBazaar-Seller-v2.0.0.apk` | 34.78 MB (36,466,559 bytes) | **VERIFIED** (1 signer, v1/v2/v3) | `app-releases/seller/v2-2.0.0.apk` |
| **EveryBazaar Delivery Partner** | `com.everybazaar.delivery` | `200` | `2.0.0` | `EveryBazaar Delivery Partner` | `EveryBazaar-Delivery-Partner-v2.0.0.apk` | 12.95 MB (13,577,047 bytes) | **VERIFIED** (1 signer, v1/v2/v3) | `app-releases/delivery_partner/v2-2.0.0.apk` |
| **EveryBazaar Wholesaler** | `com.everybazaar.wholesale` | `200` | `2.0.0` | `EveryBazaar Wholesaler` | `EveryBazaar-Wholesaler-v2.0.0.apk` | 12.91 MB (13,538,491 bytes) | **VERIFIED** (1 signer, v1/v2/v3) | `app-releases/wholesaler/v2-2.0.0.apk` |

---

## 3. Cryptographic Checksums (SHA-256)

```text
7717ace7d74269f6ca64a1284d50a12a60efb4203d2d1a6d890c74055aef5985  EveryBazaar-Customer-v2.0.0.apk
44b94c69d8735466d35b8429a7165582b7308e93475d04d15b738beff5ab56ec  EveryBazaar-Delivery-Partner-v2.0.0.apk
8eb6e5f06af5cb19eaba7aac55ae7fe68490c20e4fb6b219b4068b1d063de254  EveryBazaar-Seller-v2.0.0.apk
1ce7e33950ce09d17a5e88481dd938488da9fe7d4cd3b892d95ac55b00213443  EveryBazaar-Wholesaler-v2.0.0.apk
```

---

## 4. Delivery Partner OTP Authentication Audit & Fixes

### Root Cause Analysis of Infinite Loading Spinner
1. **Old v1.0.0 APK on Device:** The user was running the old v1.0.0 APK downloaded prior to v2.0.0 release publication.
2. **Hardcoded Bypass Removed:** The previous codebase contained an insecure `if (otp === '123456') isValidOtp = true` bypass. This has been completely eliminated.
3. **Resend Cooldown Rate-Limiting:** Implemented a mandatory 60-second cooldown per mobile number. Rapid repeated requests return `HTTP 429 Too Many Requests`.
4. **Brute-Force Lockout Protection:** The system allows a maximum of 5 attempts per OTP. Each failure decrements the remaining attempts. Upon the 5th failed attempt, the OTP is destroyed and the endpoint returns `HTTP 429`.
5. **Replay Prevention (Single-Use Guarantee):** Upon successful verification, the OTP is deleted immediately from Cloudflare `CACHE_KV` and in-memory fallback stores. Re-submitting the same OTP returns `HTTP 400`.
6. **Zero Spinner Freeze:** `DeliveryViewModel` wraps OTP requests in a strict 15-second coroutine timeout (`withTimeout(15_000L)`) with guaranteed `isLoading = false` in a `finally` block and graceful error banner display.
7. **SMS Gateway Provider Integration:** Integrated an extensible dispatch adapter supporting `Fast2SMS`, `MSG91`, and `Twilio`. As documented, live production currently has no SMS API keys configured in Cloudflare environment secrets, and the system reports this clearly.
8. **Automated Test Suite:** Created `tests/delivery-partner-otp-audit.test.ts` (9 tests passing), verifying valid requests, rejection of invalid numbers, cooldowns, invalid OTP counting, lockout, token generation with role `RIDER`, replay prevention, and authenticated route protection.
