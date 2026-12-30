# EveryBazaar Phase 3 — Customer Android Visual Audit

## 1. Reference Sources Inspected
Authoritative web client files available in the repository:
- `client/src/theme/tokens.ts` (mirrored in `:core:designsystem/EveryBazaarColors.kt`, `EveryBazaarTypography.kt`, `EveryBazaarShapes.kt`)
- `client/src/components/Navbar.tsx`
- `client/src/components/ProductCard.tsx`
- `client/src/components/ProductDetailModal.tsx`
- `client/src/components/QuantityStepper.tsx`
- `client/src/views/customer/CartCheckoutDrawer.tsx`
- `client/src/context/{AuthContext,CartContext,LocationContext}.tsx`

> Note: Due to the 1,000-file repository import truncation, some secondary web views under `client/src/views/` were not present in the workspace. Those Android screens (Addresses, Notifications, Order Detail, Support/Settings, Onboarding) follow the shared EveryBazaar design system consistently without inventing a separate visual identity.

## 2. Design Token Parity
| Token | Web Reference (`tokens.ts`) | Android Implementation (`:core:designsystem`) | Status |
|-------|-----------------------------|-----------------------------------------------|--------|
| Brand Navy | `#0B1F3B` | `EveryBazaarColors.Navy` (`0xFF0B1F3B`) | Matched |
| Deep Dark | `#071529` | `EveryBazaarColors.DeepDark` (`0xFF071529`) | Matched |
| Accent Gold | `#F5B82E` | `EveryBazaarColors.AccentGold` (`0xFFF5B82E`) | Matched |
| Wholesale / Success Forest | `#047857` / `#10B981` | `WholesaleForest` / `SuccessGreen` | Matched |
| Background | `#F3F4F6` | `SurfaceBackground` | Matched |
| Card / Subtle / Border | `#FFFFFF` / `#F9FAFB` / `#E5E7EB` | `SurfaceCard` / `SurfaceSubtle` / `BorderDefault` | Matched |
| Typography | Manrope headings + Inter body | Bundled local `manrope.ttf` & `inter.ttf` in `EveryBazaarTypography` | Matched |
| Corner Radius | sm 6 / md 8 / lg 12 / xl 16 / 2xl 20 | `EveryBazaarShapes` | Matched |

## 3. Screen-by-Screen Visual & Accessibility Checklist (Static Source Review)
| Screen | Key Web Parity Elements | Touch Targets / Accessibility / Test Tags |
|--------|-------------------------|-------------------------------------------|
| Splash & Onboarding | Navy-to-dark gradient, EB monogram halo, gold CTA | `contentDescription`, `testTag` on Skip & Next/Get Started |
| Auth (`AuthScreen`) | Navy primary CTA, clean Sign In / Register segmented tabs, error banner | 48.dp+ inputs/tabs, password visibility toggle, `testTag`s |
| Home (`HomeScreen`) | Compact `CustomerBrandLogo`, location/ETA selector, search shortcut bar, hero banner, category filter chips, nearby stores, 2-col product grid | `BadgedBox` cart/notification counters, `testTag`s |
| Product Card (`CustomerProductCard`) | 1:1 square image frame, top-left gold `% OFF`, top-right heart icon, bottom-left dark pack pill, bottom-right ETA pill, 2-line title, MRP strikethrough, `"Save ₹X"`, `ADD` / `[- qty +]` stepper | Heart wrapped in 48.dp clickable box; stepper buttons use `minimumInteractiveComponentSize()` |
| Store Detail (`StoreDetailScreen`) | Verified store card, rating/open/pickup chips, category chips, 2-col catalog | Back button, `BackHandler`, `testTag`s |
| Search (`SearchScreen`) | Outlined search input, category chips, sort chips, 2-col grid | Clear button, retry/reset empty state |
| Product Detail (`ProductDetailScreen`) | `HorizontalPager` image gallery, zoom dialog, savings box, stock pill, store link, sticky subtotal + stepper footer | Wishlist toggle, `BackHandler`, `testTag`s |
| Wishlist & Recent (`WishlistAndRecentScreen`) | Tabbed view, local-only disclosure banner, 2-col cards | Clear action, `BackHandler`, `testTag`s |
| Cart (`CartScreen`) | Store-grouped cards, multi-store consolidated banner, MOV progress bar, 4-tier delivery selector (infeasible tiers disabled), transparent fee breakdown, COD notice, error banner | Full-width 52.dp checkout CTA, `testTag`s |
| Order Confirmation | Success badge, order ref, parent/child store sub-orders, totals | Primary Track + secondary Continue buttons |
| Orders & Order Detail | Status filter chips, `OrderStatusChip`, `OrderEventTimeline`, itemized receipt | Refresh actions, `AutoMirrored` icons |
| Profile / Addresses / Notifications / Support | Consistent card hierarchy, navy profile hero, local-only disclosures, environment readout | 64.dp menu rows, `BackHandler` on all sub-screens |

## 4. Runtime Screenshot Audit Status
No emulator or device screenshots could be captured in this cloud build container. Live visual review (dark mode behavior, font scaling, tablet/foldable spacing, and Coil image rendering) should be performed on an Android device or emulator during staging QA.
