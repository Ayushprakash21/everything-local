import React, { useState, Suspense, lazy } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LocationProvider, useLocation } from './context/LocationContext';
import { CartProvider, useCart } from './context/CartContext';
import { CustomerPreferencesProvider } from './context/CustomerPreferencesContext';
import { Navbar } from './components/Navbar';
import { LocationModal } from './components/LocationModal';
import { GpsConfirmationModal } from './components/GpsConfirmationModal';
import { CustomerHome, SHOPPING_CATEGORIES } from './views/customer/CustomerHome';
import { FoodDiningSection } from './views/customer/FoodDiningSection';
import { StorefrontView } from './views/customer/StorefrontView';
import { CartCheckoutDrawer } from './views/customer/CartCheckoutDrawer';
import { CustomerCheckoutView } from './views/customer/CustomerCheckoutView';
import { CustomerOrdersView } from './views/customer/CustomerOrdersView';
import { OrderTrackingView } from './views/customer/OrderTrackingView';
import { SmartGroceryListView } from './views/customer/SmartGroceryListView';
import { HealthcareView } from './views/healthcare/HealthcareView';
import { AuthModal } from './views/auth/AuthModal';

const MerchantDashboard = lazy(() => import('./views/merchant/MerchantDashboard').then((m) => ({ default: m.MerchantDashboard })));
const AdminDashboard = lazy(() => import('./views/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));

// Services Ecosystem Views
import { ServicesHomeView } from './views/services/ServicesHomeView';
import { ServiceProviderDetailView } from './views/services/ServiceProviderDetailView';
import { CustomerBookingsView } from './views/services/CustomerBookingsView';
const ProviderConsoleView = lazy(() => import('./views/services/ProviderConsoleView').then((m) => ({ default: m.ProviderConsoleView })));

// Pharmacy & Medical Ecosystem Views
import { PharmacyHomeView } from './views/pharmacy/PharmacyHomeView';
import { PharmacyPrescriptionUploadView } from './views/pharmacy/PharmacyPrescriptionUploadView';
import { CustomerPrescriptionsView } from './views/pharmacy/CustomerPrescriptionsView';
const PharmacistConsoleView = lazy(() => import('./views/pharmacy/PharmacistConsoleView').then((m) => ({ default: m.PharmacistConsoleView })));

// Version 1.0 Logistics & Lifestyle Views
const RiderAppView = lazy(() => import('./views/rider/RiderAppView').then((m) => ({ default: m.RiderAppView })));
import { HouseholdView } from './views/customer/HouseholdView';
import { CommunityDealsView } from './views/customer/CommunityDealsView';
import { CustomerAccountView } from './views/customer/CustomerAccountView';
import { CategoriesHubView } from './views/customer/CategoriesHubView';
const AboutUsView = lazy(() => import('./views/about/AboutUsView').then((m) => ({ default: m.AboutUsView })));
const WholesaleMarketplaceView = lazy(() => import('./views/wholesale/WholesaleMarketplaceView').then((m) => ({ default: m.WholesaleMarketplaceView })));
const WholesalerConsoleView = lazy(() => import('./views/wholesale/WholesalerConsoleView').then((m) => ({ default: m.WholesalerConsoleView })));
const AppsPortalView = lazy(() => import('./views/apps/AppsPortalView').then((m) => ({ default: m.AppsPortalView })));
import { AIAssistantModal } from './components/AIAssistantModal';
import { BrandLogo } from './components/BrandLogo';
import { Footer } from './components/layout/Footer';
import { DemoModeBanner } from './components/common/DemoModeBanner';

import { request } from './api/client';
import { Cart, Order, ServiceBooking } from './types';
import {
  Home,
  LayoutGrid,
  Search,
  Package,
  User,
  ShoppingBag,
  ArrowRight,
  X,
  Sparkles,
  Wrench,
  Calendar,
  Briefcase
} from 'lucide-react';

function MainLayout() {
  const { user } = useAuth();
  const { selectedLocation, setIsLocationModalOpen } = useLocation();

  // Primary Ecosystem Discovery Mode: 'shop' vs 'food' vs 'services' vs 'pharmacy' vs 'rider' vs 'wholesale'
  const [discoveryMode, setDiscoveryMode] = useState<'shop' | 'food' | 'healthcare' | 'services' | 'pharmacy' | 'rider' | 'wholesale'>(() => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname.toLowerCase();
      if (p.startsWith('/wholesale')) return 'wholesale';
      if (p.startsWith('/rider')) return 'rider';
    }
    return 'shop';
  });
  const [wholesaleViewMode, setWholesaleViewMode] = useState<'marketplace' | 'console' | 'onboarding'>(() => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname.toLowerCase();
      if (p.includes('/wholesale/console')) return 'console';
      if (p.includes('/wholesale/onboarding')) return 'onboarding';
    }
    return 'marketplace';
  });
  const [customerSubView, setCustomerSubView] = useState<'home' | 'household' | 'community' | 'smart-list' | 'account' | 'categories'>(() => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname.toLowerCase();
      if (p.startsWith('/account')) return 'account';
      if (p.startsWith('/categories')) return 'categories';
    }
    return 'home';
  });
  const [smartListInitialMode, setSmartListInitialMode] = useState<'upload' | 'camera' | 'pdf' | 'saved' | undefined>(undefined);
  const [isAIOpen, setIsAIOpen] = useState<boolean>(false);

  // Shop navigation
  const [currentTab, setCurrentTab] = useState<'customer' | 'merchant' | 'admin' | 'orders' | 'checkout'>(() => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname.toLowerCase();
      if (p.startsWith('/admin')) return 'admin';
      if (p.startsWith('/merchant')) return 'merchant';
    }
    return 'customer';
  });
  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [pendingCheckoutOrder, setPendingCheckoutOrder] = useState<any | null>(null);

  // Services navigation
  const [servicesTab, setServicesTab] = useState<'explore' | 'bookings' | 'provider'>('explore');
  const [selectedServiceProviderId, setSelectedServiceProviderId] = useState<string | null>(null);

  // Pharmacy navigation
  const [pharmacyTab, setPharmacyTab] = useState<'explore' | 'upload' | 'prescriptions' | 'pharmacist'>('explore');

  // Healthcare navigation
  const [healthcareTab, setHealthcareTab] = useState<'discover' | 'appointments' | 'provider'>('discover');

  const {
    cart,
    itemCount: cartCount,
    subtotalPaise: cartTotalPaise,
    isCartOpen,
    setIsCartOpen,
    addItem,
    updateQuantity,
    clearCart,
    refreshCart
  } = useCart();

  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [isCategoriesSheetOpen, setIsCategoriesSheetOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Support real URL path routing (e.g. /about-us, /wholesale, /apps) & hash navigation
  const [currentRoute, setCurrentRoute] = useState<'main' | 'about' | 'apps'>(() => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname.toLowerCase();
      if (p.startsWith('/about-us')) return 'about';
      if (p.startsWith('/apps')) return 'apps';
    }
    return 'main';
  });

  const navigateTo = (pathAndHash: string) => {
    const [pathPart, hashPart] = pathAndHash.split('#');
    const targetPath = pathPart || (pathAndHash.startsWith('#') ? window.location.pathname : '/');
    const fullUrl = hashPart ? `${targetPath}#${hashPart}` : targetPath;

    if (window.location.pathname !== targetPath || window.location.hash !== (hashPart ? `#${hashPart}` : '')) {
      window.history.pushState(null, '', fullUrl);
    }

    if (targetPath === '/about-us' || targetPath.startsWith('/about-us')) {
      setCurrentRoute('about');
      if (hashPart) {
        setTimeout(() => {
          const el = document.getElementById(hashPart);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else if (targetPath === '/apps' || targetPath.startsWith('/apps')) {
      setCurrentRoute('apps');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (targetPath === '/wholesale' || targetPath.startsWith('/wholesale')) {
      setCurrentRoute('main');
      setDiscoveryMode('wholesale');
      if (targetPath.includes('/console')) setWholesaleViewMode('console');
      else if (targetPath.includes('/onboarding')) setWholesaleViewMode('onboarding');
      else setWholesaleViewMode('marketplace');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setCurrentRoute('main');
      if (hashPart) {
        const lowerHash = hashPart.toLowerCase();
        if (lowerHash.includes('merchant')) {
          setDiscoveryMode('shop');
          setCurrentTab('merchant');
        } else if (lowerHash.includes('rider')) {
          setDiscoveryMode('rider');
          setCurrentTab('customer');
        } else if (lowerHash.includes('wholesale')) {
          setDiscoveryMode('wholesale');
          if (lowerHash.includes('console')) setWholesaleViewMode('console');
          else if (lowerHash.includes('onboarding')) setWholesaleViewMode('onboarding');
          else setWholesaleViewMode('marketplace');
        } else if (lowerHash.includes('admin')) {
          setCurrentTab('admin');
        } else if (lowerHash.includes('orders')) {
          setCurrentTab('orders');
        } else if (lowerHash.includes('checkout')) {
          setCurrentTab('checkout');
        }
      } else {
        setDiscoveryMode('shop');
        setCurrentTab('customer');
        setSelectedStoreId(null);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Support URL hash & pathname navigation for direct linking and browser history
  React.useEffect(() => {
    const handleUrlChange = () => {
      const pathname = window.location.pathname.toLowerCase();
      const hash = window.location.hash.toLowerCase();

      if (pathname === '/about-us' || pathname.startsWith('/about-us')) {
        setCurrentRoute('about');
        if (hash) {
          setTimeout(() => {
            const el = document.getElementById(hash.replace('#', ''));
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 80);
        }
      } else if (pathname === '/apps' || pathname.startsWith('/apps')) {
        setCurrentRoute('apps');
      } else if (pathname === '/wholesale' || pathname.startsWith('/wholesale')) {
        setCurrentRoute('main');
        setDiscoveryMode('wholesale');
        if (pathname.includes('/console')) setWholesaleViewMode('console');
        else if (pathname.includes('/onboarding')) setWholesaleViewMode('onboarding');
        else setWholesaleViewMode('marketplace');
      } else {
        setCurrentRoute('main');
        if (hash.includes('merchant')) {
          setCurrentTab('merchant');
          setDiscoveryMode('shop');
        } else if (hash.includes('rider')) {
          setDiscoveryMode('rider');
          setCurrentTab('customer');
        } else if (hash.includes('wholesale')) {
          setDiscoveryMode('wholesale');
          if (hash.includes('console')) setWholesaleViewMode('console');
          else if (hash.includes('onboarding')) setWholesaleViewMode('onboarding');
          else setWholesaleViewMode('marketplace');
        } else if (hash.includes('admin')) {
          setCurrentTab('admin');
        } else if (hash.includes('orders')) {
          setCurrentTab('orders');
        } else if (hash.includes('checkout') || pathname.includes('/checkout')) {
          setCurrentTab('checkout');
        } else if (hash.includes('rider')) {
          setDiscoveryMode('rider');
          setCurrentTab('customer');
        }
      }
    };

    handleUrlChange();
    window.addEventListener('popstate', handleUrlChange);
    window.addEventListener('hashchange', handleUrlChange);
    return () => {
      window.removeEventListener('popstate', handleUrlChange);
      window.removeEventListener('hashchange', handleUrlChange);
    };
  }, []);

  const handleAddToCart = async (storeId: string, productId: string) => {
    if (!user) {
      setIsAuthOpen(true);
      return;
    }
    const result = await addItem(storeId, productId, 1);
    if (!result.success) {
      if (result.conflictMessage === 'AUTH_REQUIRED') {
        setIsAuthOpen(true);
      } else {
        alert(result.conflictMessage || 'Could not add to cart');
      }
    }
  };

  const handleOrderSuccess = (order: Order) => {
    setSelectedOrder(order);
    setCurrentTab('orders');
    refreshCart();
  };

  const handleNavigateToCheckout = (order: any, childOrders: any[]) => {
    setPendingCheckoutOrder({ ...order, childOrders });
    setCurrentTab('checkout');
    setIsCartOpen(false);
    window.location.hash = 'checkout';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePaymentSuccess = (confirmedOrder: any) => {
    setPendingCheckoutOrder(null);
    setSelectedOrder(confirmedOrder);
    setCurrentTab('orders');
    refreshCart();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBookingSuccess = (booking: ServiceBooking) => {
    setSelectedServiceProviderId(null);
    setServicesTab('bookings');
  };

  const handleSelectCategoryFromSheet = (catId: string) => {
    setIsCategoriesSheetOpen(false);
    setDiscoveryMode('shop');
    setCurrentTab('customer');
    setSelectedStoreId(null);
    const cat = SHOPPING_CATEGORIES.find((c) => c.id === catId);
    if (cat) {
      setSearchQuery(cat.keywords[0]);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 pb-16 md:pb-0 w-full">
      <Navbar
        discoveryMode={discoveryMode}
        setDiscoveryMode={(mode) => {
          setDiscoveryMode(mode);
          setSelectedServiceProviderId(null);
          setSelectedStoreId(null);
          setSearchQuery('');
        }}
        currentTab={currentTab}
        setCurrentTab={(tab) => {
          setCurrentTab(tab);
          setSelectedStoreId(null);
          setSelectedOrder(null);
        }}
        servicesTab={servicesTab}
        setServicesTab={(tab) => {
          setServicesTab(tab);
          setSelectedServiceProviderId(null);
        }}
        pharmacyTab={pharmacyTab}
        setPharmacyTab={(tab) => setPharmacyTab(tab)}
        healthcareTab={healthcareTab}
        setHealthcareTab={(tab) => setHealthcareTab(tab)}
        cartCount={cartCount}
        compactMobile={currentTab !== 'customer' || customerSubView !== 'home'}
        openCart={() => setIsCartOpen(true)}
        openAuth={() => setIsAuthOpen(true)}
        openAI={() => setIsAIOpen(true)}
        openHousehold={() => {
          setDiscoveryMode('shop');
          setCurrentTab('customer');
          setCustomerSubView('household');
        }}
        openCommunity={() => {
          setDiscoveryMode('shop');
          setCurrentTab('customer');
          setCustomerSubView('community');
        }}
        openSmartList={() => {
          setDiscoveryMode('shop');
          setCurrentTab('customer');
          setSmartListInitialMode('saved');
          setCustomerSubView('smart-list');
        }}
        openAccount={() => {
          setDiscoveryMode('shop');
          setCurrentTab('customer');
          setCustomerSubView('account');
        }}
        onNavigateHome={() => navigateTo('/')}
        onNavigateAbout={() => navigateTo('/about-us')}
        onNavigateApps={() => navigateTo('/apps')}
        onNavigateWholesale={() => navigateTo('/wholesale')}
        searchQuery={searchQuery}
        setSearchQuery={(q) => {
          setSearchQuery(q);
          if (discoveryMode === 'shop') {
            if (currentTab !== 'customer') setCurrentTab('customer');
            if (selectedStoreId) setSelectedStoreId(null);
          } else if (discoveryMode === 'services') {
            if (servicesTab !== 'explore') setServicesTab('explore');
            if (selectedServiceProviderId) setSelectedServiceProviderId(null);
          }
        }}
      />

      <DemoModeBanner
        user={user}
        contextLabel={
          currentTab === 'admin'
            ? 'Admin Console'
            : currentTab === 'merchant'
            ? 'Merchant Portal'
            : discoveryMode === 'rider'
            ? 'Delivery Partner'
            : 'Customer Marketplace'
        }
      />

      <main className="flex-1">
        <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-12 text-center text-xs font-bold text-slate-500">Loading EveryBazaar...</div>}>
        {currentRoute === 'about' ? (
          <AboutUsView
            onNavigateHome={() => navigateTo('/')}
            onNavigateMerchant={() => navigateTo('/#merchant')}
          />
        ) : currentRoute === 'apps' ? (
          <AppsPortalView onBackHome={() => navigateTo('/')} />
        ) : discoveryMode === 'wholesale' ? (
          wholesaleViewMode === 'marketplace' ? (
            <WholesaleMarketplaceView
              openAuth={() => setIsAuthOpen(true)}
              onOpenConsole={() => navigateTo('/wholesale/console')}
              onOpenOnboarding={() => navigateTo('/wholesale/onboarding')}
            />
          ) : (
            <WholesalerConsoleView
              openAuth={() => setIsAuthOpen(true)}
              onBackToMarketplace={() => navigateTo('/wholesale')}
              startInOnboarding={wholesaleViewMode === 'onboarding'}
            />
          )
        ) : (
          <>
            {/* ==================================================== */}
            {/* 1B. FOOD & DINING VERTICAL (SEPARATE ORDERING)       */}
            {/* ==================================================== */}
            {discoveryMode === 'food' && (
              <FoodDiningSection
                fullPage
                onOpenAuth={() => setIsAuthOpen(true)}
              />
            )}

            {/* ==================================================== */}
            {/* 1C. HEALTHCARE VERTICAL (DOCTOR APPOINTMENTS)        */}
            {/* ==================================================== */}
            {discoveryMode === 'healthcare' && (
              <HealthcareView
                onOpenAuth={() => setIsAuthOpen(true)}
                activeTab={healthcareTab}
                onTabChange={setHealthcareTab}
              />
            )}

            {/* ==================================================== */}
            {/* 1. SHOP DISCOVERY ECOSYSTEM (RETAIL COMMERCE)       */}
            {/* ==================================================== */}
            {discoveryMode === 'shop' && (
          <>
            {currentTab === 'customer' && (
              <>
                {customerSubView === 'household' ? (
                  <HouseholdView
                    onBack={() => setCustomerSubView('home')}
                    openAuth={() => setIsAuthOpen(true)}
                  />
                ) : customerSubView === 'community' ? (
                  <CommunityDealsView
                    onBack={() => setCustomerSubView('home')}
                    openAuth={() => setIsAuthOpen(true)}
                  />
                ) : customerSubView === 'smart-list' ? (
                  <SmartGroceryListView
                    onBack={() => setCustomerSubView('home')}
                    openAuth={() => setIsAuthOpen(true)}
                    initialMode={smartListInitialMode}
                  />
                ) : customerSubView === 'account' ? (
                  <CustomerAccountView
                    openAuth={() => setIsAuthOpen(true)}
                    onBackToShop={() => setCustomerSubView('home')}
                    onOpenOrders={() => setCurrentTab('orders')}
                  />
                ) : customerSubView === 'categories' ? (
                  <CategoriesHubView onBack={() => setCustomerSubView('home')} />
                ) : selectedStoreId ? (
                  <StorefrontView
                    storeId={selectedStoreId}
                    onBack={() => setSelectedStoreId(null)}
                    onAddToCart={handleAddToCart}
                  />
                ) : (
                  <CustomerHome
                    onSelectStore={(id) => setSelectedStoreId(id)}
                    onAddToCart={handleAddToCart}
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    onOpenCategories={() => setIsCategoriesSheetOpen(true)}
                    onNavigateToPharmacy={() => {
                      setDiscoveryMode('pharmacy');
                      setPharmacyTab('explore');
                    }}
                    onNavigateToHealthcare={() => {
                      setDiscoveryMode('healthcare');
                      setHealthcareTab('discover');
                    }}
                    onNavigateToFood={() => setDiscoveryMode('food')}
                    onOpenPrescriptionUpload={() => {
                      setDiscoveryMode('pharmacy');
                      setPharmacyTab('upload');
                    }}
                    onOpenSmartList={(mode) => {
                      setSmartListInitialMode(mode);
                      setCustomerSubView('smart-list');
                    }}
                  />
                )}
              </>
            )}

            {currentTab === 'orders' && (
              <>
                {selectedOrder ? (
                  <OrderTrackingView
                    order={selectedOrder}
                    onBack={() => setSelectedOrder(null)}
                  />
                ) : (
                  <CustomerOrdersView
                    onSelectOrder={(order) => setSelectedOrder(order)}
                    openAuth={() => setIsAuthOpen(true)}
                    isLoggedIn={!!user}
                  />
                )}
              </>
            )}

            {currentTab === 'checkout' && (
              pendingCheckoutOrder ? (
                <CustomerCheckoutView
                  order={pendingCheckoutOrder}
                  onPaymentSuccess={handlePaymentSuccess}
                  onModifyCart={() => {
                    setCurrentTab('customer');
                    setIsCartOpen(true);
                  }}
                  onBack={() => {
                    setCurrentTab('customer');
                  }}
                />
              ) : (
                <CustomerOrdersView
                  onSelectOrder={(order) => setSelectedOrder(order)}
                  openAuth={() => setIsAuthOpen(true)}
                  isLoggedIn={!!user}
                />
              )
            )}

            {currentTab === 'merchant' && (
              <MerchantDashboard
                openAuth={() => setIsAuthOpen(true)}
                onReturnToShop={() => setCurrentTab('customer')}
              />
            )}

            {currentTab === 'admin' && (
              <AdminDashboard openAuth={() => setIsAuthOpen(true)} />
            )}
          </>
        )}

        {/* ==================================================== */}
        {/* 2. LOCAL SERVICES BOOKING ECOSYSTEM                 */}
        {/* ==================================================== */}
        {discoveryMode === 'services' && (
          <>
            {servicesTab === 'explore' && (
              <>
                {selectedServiceProviderId ? (
                  <ServiceProviderDetailView
                    providerId={selectedServiceProviderId}
                    onBack={() => setSelectedServiceProviderId(null)}
                    onBookingSuccess={handleBookingSuccess}
                    openAuth={() => setIsAuthOpen(true)}
                  />
                ) : (
                  <ServicesHomeView
                    onSelectProvider={(id) => setSelectedServiceProviderId(id)}
                    onOpenBookings={() => setServicesTab('bookings')}
                    onOpenProviderConsole={() => setServicesTab('provider')}
                  />
                )}
              </>
            )}

            {servicesTab === 'bookings' && (
              <CustomerBookingsView
                openAuth={() => setIsAuthOpen(true)}
                onExploreServices={() => {
                  setServicesTab('explore');
                  setSelectedServiceProviderId(null);
                }}
              />
            )}

            {servicesTab === 'provider' && (
              <ProviderConsoleView openAuth={() => setIsAuthOpen(true)} />
            )}
          </>
        )}

        {/* ==================================================== */}
        {/* 3. PHARMACY & MEDICAL MARKETPLACE ECOSYSTEM         */}
        {/* ==================================================== */}
        {discoveryMode === 'pharmacy' && (
          <>
            {pharmacyTab === 'explore' && (
              <PharmacyHomeView
                onOpenPrescriptionUpload={() => setPharmacyTab('upload')}
                onOpenMyPrescriptions={() => setPharmacyTab('prescriptions')}
                onOpenPharmacistConsole={() => setPharmacyTab('pharmacist')}
                openAuth={() => setIsAuthOpen(true)}
              />
            )}

            {pharmacyTab === 'upload' && (
              <PharmacyPrescriptionUploadView
                onBack={() => setPharmacyTab('explore')}
                onSuccess={(_rxId) => setPharmacyTab('prescriptions')}
                openAuth={() => setIsAuthOpen(true)}
              />
            )}

            {pharmacyTab === 'prescriptions' && (
              <CustomerPrescriptionsView
                onBack={() => setPharmacyTab('explore')}
                onOpenUpload={() => setPharmacyTab('upload')}
                openAuth={() => setIsAuthOpen(true)}
              />
            )}

            {pharmacyTab === 'pharmacist' && (
              <PharmacistConsoleView
                onBack={() => setPharmacyTab('explore')}
                openAuth={() => setIsAuthOpen(true)}
              />
            )}
          </>
        )}

        {/* ==================================================== */}
        {/* 4. STANDALONE DELIVERY PARTNER (RIDER) APP          */}
        {/* ==================================================== */}
        {discoveryMode === 'rider' && (
          <RiderAppView openAuth={() => setIsAuthOpen(true)} />
        )}
          </>
        )}
        </Suspense>
      </main>

      {/* Floating Ask Tara Assistant Button (Shop Mode) */}
      {discoveryMode === 'shop' && currentTab === 'customer' && currentRoute !== 'about' && (
        <button
          onClick={() => setIsAIOpen(true)}
          className={`fixed ${
            cartCount > 0 ? 'bottom-32 md:bottom-6' : 'bottom-20 md:bottom-6'
          } right-4 sm:right-6 md:right-8 z-40 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-slate-950 font-black text-xs sm:text-sm px-4 sm:px-5 py-2.5 sm:py-3 rounded-full shadow-lg shadow-amber-500/25 hover:shadow-xl hover:shadow-amber-500/30 border border-amber-300/80 flex items-center gap-1.5 transition-all duration-200 active:scale-95 group cursor-pointer`}
          title="Tara — Your Local Shopping Saathi"
          aria-label="Ask Tara — Your Local Shopping Saathi"
        >
          <span className="font-black tracking-tight">✨ Ask Tara</span>
        </button>
      )}

      {/* Floating Bottom Cart Bar (Mobile) - only active in shop mode */}
      {cartCount > 0 && discoveryMode === 'shop' && currentTab === 'customer' && currentRoute !== 'about' && (
        <div className="md:hidden fixed bottom-16 left-3 right-3 z-40 animate-in slide-in-from-bottom-3 duration-200">
          <button
            onClick={() => setIsCartOpen(true)}
            className="w-full bg-forest-900 text-white rounded-2xl px-4 py-3 shadow-float flex items-center justify-between border border-forest-700/60"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black text-xs">
                {cartCount}
              </div>
              <div className="text-left">
                <span className="text-xs font-black block">
                  {cartCount} {cartCount === 1 ? 'item' : 'items'} in cart
                </span>
                <span className="text-[10px] text-emerald-200">
                  Total: ₹{(cartTotalPaise / 100).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 text-xs font-black text-amber-300">
              <span>View Cart</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </button>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar (5 Tabs: Home, Order Again, Categories, Orders, Account) */}
      {discoveryMode === 'shop' && currentTab !== 'merchant' && currentTab !== 'admin' && currentRoute !== 'about' && (
        <nav
          aria-label="Mobile bottom navigation"
          data-testid="mobile-bottom-nav"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] flex items-center justify-around shadow-lg"
        >
          {[
            {
              id: 'home',
              label: 'Home',
              icon: Home,
              active: currentTab === 'customer' && customerSubView === 'home' && !selectedStoreId,
              onClick: () => {
                setDiscoveryMode('shop');
                setCurrentTab('customer');
                setCustomerSubView('home');
                setSelectedStoreId(null);
              },
            },
            {
              id: 'order-again',
              label: 'Order Again',
              icon: ShoppingBag,
              active: currentTab === 'customer' && customerSubView === 'home' && typeof window !== 'undefined' && window.location.hash === '#previously-bought',
              onClick: () => {
                setDiscoveryMode('shop');
                setCurrentTab('customer');
                setCustomerSubView('home');
                setSelectedStoreId(null);
                setTimeout(() => {
                  document.getElementById('previously-bought-section')?.scrollIntoView({ behavior: 'smooth' });
                }, 150);
              },
            },
            {
              id: 'categories',
              label: 'Categories',
              icon: LayoutGrid,
              active: currentTab === 'customer' && customerSubView === 'categories',
              onClick: () => {
                setDiscoveryMode('shop');
                setCurrentTab('customer');
                setCustomerSubView('categories');
                setSelectedStoreId(null);
              },
            },
            {
              id: 'orders',
              label: 'Orders',
              icon: Package,
              active: currentTab === 'orders',
              onClick: () => {
                setDiscoveryMode('shop');
                setCurrentTab('orders');
              },
            },
            {
              id: 'account',
              label: 'Account',
              icon: User,
              active: currentTab === 'customer' && customerSubView === 'account',
              onClick: () => {
                setDiscoveryMode('shop');
                setCurrentTab('customer');
                setCustomerSubView('account');
                setSelectedStoreId(null);
              },
            },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={tab.onClick}
                className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-xl min-w-[58px] transition ${
                  tab.active ? 'text-forest-900 font-black' : 'text-slate-500 font-semibold'
                }`}
              >
                <Icon className={`w-5 h-5 ${tab.active ? 'text-forest-800 stroke-[2.5]' : ''}`} />
                <span className="text-[10px] leading-none">{tab.label}</span>
                {tab.active && <span className="w-4 h-0.5 rounded-full bg-amber-400 mt-0.5" />}
              </button>
            );
          })}
        </nav>
      )}

      {/* Modern Multi-Column Global Footer: Made for India. Rooted in Local. — Discover neighbourhood stores, shop locally and get what you need. */}
      <Footer
        onNavigate={navigateTo}
        onOpenMerchant={() => {
          navigateTo('/#merchant');
        }}
        onOpenRider={() => {
          navigateTo('/#rider');
        }}
      />

      {/* Cart Drawer */}
      <CartCheckoutDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        onOrderSuccess={handleOrderSuccess}
        onNavigateToCheckout={handleNavigateToCheckout}
        openAuth={() => setIsAuthOpen(true)}
        isLoggedIn={!!user}
      />

      {/* Auth Modal */}
      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />

      {/* Dynamic Location Modals */}
      <LocationModal />
      <GpsConfirmationModal />

      {/* AI Assistant Modal */}
      <AIAssistantModal
        isOpen={isAIOpen}
        onClose={() => setIsAIOpen(false)}
        openAuth={() => setIsAuthOpen(true)}
      />
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <LocationProvider>
        <CartProvider>
          <CustomerPreferencesProvider>
            <MainLayout />
          </CustomerPreferencesProvider>
        </CartProvider>
      </LocationProvider>
    </AuthProvider>
  );
}
export default App;
