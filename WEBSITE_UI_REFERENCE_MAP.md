# EveryBazaar — Website UI Reference Map

**Authoritative Design Source:** Existing web applications in `client/`  
**Scope Status:** Partial — `client/src/theme/tokens.ts`, `index.css`, `index.html`, `App.tsx`, `components/*`, and `views/{about,admin,apps,auth}/` + `views/customer/CartCheckoutDrawer.tsx` are present and audited. Web views for `customer/` (after `CartCheckoutDrawer.tsx`), `merchant/`, `pharmacy/`, `rider/`, `services/`, and `wholesale/` are **not present in the imported workspace** due to the 1,000-file truncation.

---

## 1. Brand Identity & Design Tokens (Web vs. Current Android)

Extracted from `client/src/theme/tokens.ts`, `client/src/index.css`, and `client/index.html`:

| Token Role | Authoritative Web Value | Current Android `:core:designsystem` (`Theme.kt`) | Alignment Status |
| :--- | :--- | :--- | :---: |
| **Primary Brand** | Navy `#0B1F3B` | `ForestGreen` `#064E3B` | **MISMATCH** |
| **Deep Dark Surface** | Deep Navy `#071529` | *(missing)* | **MISSING** |
| **Accent / Primary CTA** | Accent Orange/Gold `#F5B82E` (hover `#E0A31D`) | `AmberPrimary` `#F59E0B` | **MISMATCH** |
| **Success / Fresh** | Emerald `#10B981` (bg `#ECFDF5`) | `ForestGreenMedium` `#047857` / `#ECFDF5` | **PARTIAL** |
| **Warning** | `#F59E0B` (bg `#FFFBEB`) | *(hardcoded per screen)* | **MISSING** |
| **Error** | `#EF4444` (bg `#FEF2F2`) | `ErrorRed` `#EF4444` | **MATCH** |
| **Info** | `#3B82F6` (bg `#EFF6FF`) | *(missing)* | **MISSING** |
| **App Background** | `#F3F4F6` | `#F8FAFC` | **MISMATCH** |
| **Card Surface** | `#FFFFFF` | `#FFFFFF` | **MATCH** |
| **Subtle Surface** | `#F9FAFB` | *(missing)* | **MISSING** |
| **Border / Divider** | `#E5E7EB` | `#E2E8F0` | **MISMATCH** |
| **Primary Text** | `#0B1F3B` | `#0F172A` | **MISMATCH** |
| **Secondary Text** | `#6B7280` | `#64748B` | **MISMATCH** |
| **Muted Text** | `#9CA3AF` | *(missing)* | **MISSING** |
| **Role Accents** | Services/Purple `#7C3AED`, Delivery Blue `#0284C7`, Forest `#047857` | Delivery uses `#059669`, Wholesaler uses `#0B1F3B` + `#F5B82E` (closest to web!) | **INCONSISTENT** |
| **Display Font** | **Manrope** (weights 600–900) | System default | **MISSING** |
| **Body Font** | **Inter** (weights 400–900) | System default | **MISSING** |
| **Corner Radii** | `sm` 6dp, `md` 8dp, `lg` 12dp, `xl` 16dp, `2xl` 20dp, `3xl` 24dp, `full` pill | Not centralized (only `WholesalerShapes` defines 8/12/16/24) | **INCONSISTENT** |
| **Tagline** | *"Shop more. Save more. Live better."* | Partially used | **Standardize** |

---

## 2. Reusable Brand & Visual Assets Present in Repo

These static assets exist locally and can be reused directly in Android (without redrawing generic icons):
- `assets/branding/`: `android-icon.png`, `favicon.png`, `logo-dark.png`, `logo-full.png`, `logo-icon.png`, `logo-light.png`, `logo.svg`, `splash-logo.png`
- `client/public/brand/apps/`: `EveryBazaar-Customer-App-Icon.png`, `EveryBazaar-Delivery-Partner-App.png`, `EveryBazaar-Seller-App.png`, `EveryBazaar-Wholesaler-App.png` (plus lowercase aliases & `app-identity-showcase.png`)
- `client/public/category-images/*.webp`: 29 category imagery assets
- `client/public/products/<category>/*.webp`: 525 product imagery assets + `client/src/data/productImageManifest.json`
- `client/public/brand/placeholders/*.svg`: 10 category fallback SVGs (`beauty`, `electronics`, `fashion`, `footwear`, `grocery`, `home`, `jewellery`, `pharmacy`, `produce`, `services`)

---

## 3. Web Component → Native Compose Mapping (Verified Files)

| Web Component (Present) | Key Visual/UX Patterns | Native Compose Target (`:core:designsystem` / `:core:ui`) |
| :--- | :--- | :--- |
| `Navbar.tsx` | Sticky header with compact `BrandLogo`, emerald GPS location pill (`MapPin` + ETA + locality + chevron), inline search bar, notification bell with amber badge, Navy Cart pill with amber count badge, Account avatar menu, and mobile 5-tab bottom bar (`Shop`, `Pharmacy`, `Services`, `Orders`, `Account`). | `EveryBazaarTopBar` + `LocationPill` + `EveryBazaarBottomBar` (M3 `NavigationBar` respecting `WindowInsets.navigationBars`, 48.dp targets). |
| `ProductCard.tsx` | 1:1 square image frame on `#F9FAFB` with rounded `16.dp` card & amber hover/focus border; top-left amber `% OFF` pill; top-right store tag pill; out-of-stock blurred overlay; bottom-left pack size dark pill; bottom-right ETA pill; 2-line clamped title; price + strikethrough MRP + green savings caption; inline `QuantityStepper`. | Redesign `core:designsystem/ProductCard.kt` to match exact hierarchy, badges, aspect ratio, and stepper. |
| `QuantityStepper.tsx` | Compact Add / `- qty +` control in brand dark/forest with crisp +/- feedback. | `QuantityStepper` with minimum `48.dp` interactive target area around inner visual pill. |
| `LocationModal.tsx` & `GpsConfirmationModal.tsx` | Search locality input, GPS detect button, pincode check, saved addresses list, recent locations (max 6), explicit GPS confirmation dialog before overwriting location. | Native bottom sheet + `ActivityResultContracts.RequestMultiplePermissions` (`ACCESS_COARSE_LOCATION` / `ACCESS_FINE_LOCATION`). |
| `CartCheckoutDrawer.tsx` | Slide-over sheet with `BrandLogo` header, unserviceable location notice banner (never silently deletes items), multi-store consolidated banner, MOV progress bar, items grouped by store, delivery address card, 4-tier delivery priority grid (`EXPRESS_20`, `PRIORITY_40`, `STANDARD_60`, `SCHEDULED_120`), dynamic fee breakdown, total payable card, full-width primary CTA. | Native `CartScreen` + `CheckoutSheet` preserving exact card hierarchy & server-driven pricing (subject to MOV/tier confirmation — see Risk Register). |
| `AuthModal.tsx` | Branded sign-in / register modal. | Shared role-aware auth components in `:core:ui` (no pre-filled demo credentials in production). |
| `EmptyState.tsx`, `MerchantCard.tsx`, `ImageWithFallback.tsx`, `HomepageCategoryGrid.tsx` | Consistent empty-state illustration cards, store cards with distance/rating/open state, category vector fallback on image error, homepage category tile grid. | Migrate into `:core:designsystem` / `:core:ui` with Coil fallback drawables. |

---

## 4. Screen-by-Screen Reference Status by App

### 4.1 EveryBazaar Customer
| Screen / Flow | Web Reference File | Workspace Status | Current Android Screen |
| :--- | :--- | :---: | :--- |
| Top Bar, Location Pill, Bottom Nav | `components/Navbar.tsx` | **Audited** | `HomeScreen.kt`, `CustomerNavGraph.kt` (styling drift) |
| Home & Categories | `views/customer/CustomerHome.tsx` | **Missing in workspace** | `HomeScreen.kt` (basic) |
| Storefront | `views/customer/StorefrontView.tsx` | **Missing in workspace** | Bottom sheet inside `HomeScreen.kt` |
| Search & Filters | `Navbar.tsx` + `CustomerHome.tsx` | **Partial** | `SearchScreen.kt` |
| Product Details | `components/ProductDetailModal.tsx` | **Present** | Bottom sheet (no image gallery) |
| Cart & Multi-Store Checkout | `views/customer/CartCheckoutDrawer.tsx` | **Audited** | `CartScreen.kt` (single-store, wrong MOV) |
| Orders & Order Tracking | `views/customer/CustomerOrdersView.tsx`, `OrderTrackingView.tsx` | **Missing in workspace** | `OrdersScreen.kt` (basic) |
| Auth (Login / Register) | `views/auth/AuthModal.tsx` | **Present** | Dialog in `ProfileScreen.kt` (pre-filled demo creds) |
| Address / Profile / Support | `context/LocationContext.tsx`, `Navbar.tsx` | **Partial** | `ProfileScreen.kt` (local sheets, needs real API wiring) |
| Wishlist / Recently Viewed / Notifications | *(not visible in present files)* | **Unverified** | Missing |
| About / Info | `views/about/AboutUsView.tsx` | **Present** | `AboutEveryBazaarDialog.kt` |

### 4.2 EveryBazaar Merchant
| Screen / Flow | Web Reference File | Workspace Status | Current Android Screen |
| :--- | :--- | :---: | :--- |
| Login / Register / Onboarding | `views/merchant/*` | **Missing in workspace** | `MerchantLoginScreen.kt`, `MerchantOnboardingScreen.kt`, `MerchantApplicationTrackingScreen.kt` |
| Dashboard / Overview | `views/merchant/MerchantDashboard.tsx` | **Missing in workspace** | `MerchantDashboardScreen.kt` |
| Catalogue / Add / Edit / Barcode | `views/merchant/*` | **Missing in workspace** | `MerchantCatalogueScreen.kt`, `AddProductScreen.kt`, `EditProductDialog.kt`, `BarcodeScannerScreen.kt` |
| Orders Management & Detail | `views/merchant/*` | **Missing in workspace** | `OrdersManagementScreen.kt`, `OrderDetailDialog.kt` |
| Sales Reports / Commission Statements | `views/merchant/*` | **Missing in workspace** | `SalesAnalyticsScreen.kt` (hardcodes 3.5%) |
| Store Profile / Availability / Settings | `views/merchant/*` | **Missing in workspace** | `StoreSettingsScreen.kt` (hardcodes 3.5%) |

### 4.3 EveryBazaar Rider (Delivery Partner)
| Screen / Flow | Web Reference File | Workspace Status | Current Android Screen |
| :--- | :--- | :---: | :--- |
| Rider Fleet Console | `views/rider/RiderAppView.tsx` | **Missing in workspace** | `DeliveryLoginScreen.kt`, `DeliveryOnboardingScreen.kt`, `DeliveryDashboardScreen.kt`, `ActiveTripScreen.kt`, `DeliveryEarningsScreen.kt`, `DeliveryProfileScreen.kt` |

### 4.4 EveryBazaar Wholesale
| Screen / Flow | Web Reference File | Workspace Status | Current Android Screen |
| :--- | :--- | :---: | :--- |
| Wholesale Buyer Marketplace | `views/wholesale/WholesaleMarketplaceView.tsx` | **Missing in workspace** | `customer/app/.../WholesaleBuyerScreen.kt` (embedded in Customer app!) |
| Wholesaler Supplier Console | `views/wholesale/WholesalerConsoleView.tsx` | **Missing in workspace** | `wholesaler/app/.../screens/{Overview,Products,Orders,Rfqs,Profile}Screen.kt` |

### 4.5 Admin (Explicitly Out of Scope)
`client/src/views/admin/*` was inspected **only** to confirm it remains web-only (do NOT create an Android Admin app).
