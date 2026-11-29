import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLocation } from '../context/LocationContext';
import { BrandLogo } from './BrandLogo';
import {
  MapPin,
  ShoppingBag,
  Store,
  Shield,
  ShieldCheck,
  User,
  LogOut,
  ChevronDown,
  Search,
  Bell,
  Sparkles,
  Clock,
  X,
  Wrench,
  HeartPulse,
  Briefcase,
  Bike,
  Users,
  Tag,
  Menu,
  FileText
} from 'lucide-react';

interface NavbarProps {
  discoveryMode: 'shop' | 'services' | 'pharmacy' | 'rider' | 'wholesale';
  setDiscoveryMode: (mode: 'shop' | 'services' | 'pharmacy' | 'rider' | 'wholesale') => void;
  currentTab: 'customer' | 'merchant' | 'admin' | 'orders';
  setCurrentTab: (tab: 'customer' | 'merchant' | 'admin' | 'orders') => void;
  servicesTab: 'explore' | 'bookings' | 'provider';
  setServicesTab: (tab: 'explore' | 'bookings' | 'provider') => void;
  pharmacyTab?: 'explore' | 'upload' | 'prescriptions' | 'pharmacist';
  setPharmacyTab?: (tab: 'explore' | 'upload' | 'prescriptions' | 'pharmacist') => void;
  cartCount: number;
  openCart: () => void;
  openAuth: () => void;
  searchQuery?: string;
  setSearchQuery?: (q: string) => void;
  openAI?: () => void;
  openHousehold?: () => void;
  openCommunity?: () => void;
  onNavigateHome?: () => void;
  onNavigateAbout?: () => void;
  onNavigateApps?: () => void;
  onNavigateWholesale?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  discoveryMode,
  setDiscoveryMode,
  currentTab,
  setCurrentTab,
  servicesTab,
  setServicesTab,
  pharmacyTab = 'explore',
  setPharmacyTab,
  cartCount,
  openCart,
  openAuth,
  searchQuery = '',
  setSearchQuery,
  openAI,
  openHousehold,
  openCommunity,
  onNavigateHome,
  onNavigateAbout,
  onNavigateApps,
  onNavigateWholesale
}) => {
  const { user, logout } = useAuth();
  const {
    selectedLocation,
    serviceability,
    setIsLocationModalOpen
  } = useLocation();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Close menus on click outside or Escape key
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowNotifications(false);
        setShowUserMenu(false);
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const sampleNotifications = [
    {
      id: 1,
      title: 'Local Services Launched in Indore',
      desc: 'Book verified salon specialists, electricians, cleaners & doorstep repairs with guaranteed pricing.',
      time: 'Just now'
    },
    {
      id: 2,
      title: 'Fresh Malwa Produce Available',
      desc: 'New-crop country vegetables & fresh greens delivered in 15-20 min across Indore.',
      time: '15m ago'
    }
  ];

  // Derive locality display text
  const localityName = selectedLocation
    ? selectedLocation.locality || selectedLocation.name
    : 'Select Locality';

  const etaText = serviceability ? serviceability.deliveryEta : '15-20 min';

  // Role checks for contextual permissions
  const isMerchant = user?.role === 'MERCHANT';
  const isAdmin = user?.role === 'ADMIN';
  const isPharmacist = user?.role === 'PHARMACIST' || isAdmin;
  const isProvider = user?.role === 'PROVIDER' || isAdmin;

  return (
    <header className="sticky top-0 z-40 w-full max-w-[100vw] bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-2xs">
      {/* ============================================================ */}
      {/* 1. PRIMARY TOP NAVIGATION ROW (3 LOGICAL SECTIONS: L - C - R) */}
      {/* ============================================================ */}
      <div className="w-full max-w-[1480px] mx-auto px-2.5 sm:px-4 lg:px-6">
        <div className="flex items-center justify-between h-15 sm:h-16 lg:h-17 gap-2 sm:gap-3 min-w-0">
          
          {/* ========================================================== */}
          {/* LEFT SECTION: Logo and Brand Name                          */}
          {/* ========================================================== */}
          <div className="flex items-center shrink-0">
            <div
              className="flex items-center cursor-pointer group shrink-0"
              onClick={() => {
                if (onNavigateHome) onNavigateHome();
                if (discoveryMode === 'shop') setCurrentTab('customer');
                else if (discoveryMode === 'pharmacy' && setPharmacyTab) setPharmacyTab('explore');
                else setServicesTab('explore');
              }}
              title="EveryBazaar — Shop more. Save more. Live better."
            >
              {/* Desktop & Tablet: Full Brand Lockup with Tagline */}
              <div className="hidden min-[480px]:flex items-center">
                <BrandLogo
                  variant="compact"
                  size="medium"
                  className="h-8 sm:h-8.5 xl:h-9 w-auto shrink-0 group-hover:scale-[1.02] transition-transform"
                />
              </div>

              {/* Mobile (< 480px): Compact Symbol Badge */}
              <div className="flex min-[480px]:hidden items-center">
                <BrandLogo
                  variant="symbol"
                  size="small"
                  className="h-8 w-8 shrink-0 group-hover:scale-105 transition-transform"
                />
              </div>
            </div>
          </div>

          {/* ========================================================== */}
          {/* CENTER SECTION: Location, Notifications, Cart, User Profile*/}
          {/* ========================================================== */}
          <div className="flex items-center justify-end md:justify-center gap-1.5 sm:gap-2 lg:gap-2.5 min-w-0 flex-1">
            
            {/* Desktop Discovery Mode Tabs (>= 1280px / xl) */}
            <nav
              aria-label="Primary Discovery Modes"
              className="hidden xl:flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200 shadow-2xs shrink-0 mr-2"
            >
              <button
                onClick={() => {
                  if (onNavigateHome) onNavigateHome();
                  setDiscoveryMode('shop');
                  setCurrentTab('customer');
                }}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-black whitespace-nowrap transition-all ${
                  discoveryMode === 'shop'
                    ? 'bg-amber-400 text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                <span>Shop</span>
              </button>

              <button
                onClick={() => {
                  if (onNavigateHome) onNavigateHome();
                  setDiscoveryMode('pharmacy');
                  if (setPharmacyTab) setPharmacyTab('explore');
                }}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-black whitespace-nowrap transition-all ${
                  discoveryMode === 'pharmacy'
                    ? 'bg-amber-400 text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                <HeartPulse className="w-3.5 h-3.5 shrink-0" />
                <span>Pharmacy</span>
              </button>

              <button
                onClick={() => {
                  if (onNavigateHome) onNavigateHome();
                  setDiscoveryMode('services');
                  setServicesTab('explore');
                }}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-black whitespace-nowrap transition-all ${
                  discoveryMode === 'services'
                    ? 'bg-amber-400 text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                <Wrench className="w-3.5 h-3.5 shrink-0" />
                <span>Services</span>
              </button>

              <button
                onClick={() => {
                  if (onNavigateWholesale) onNavigateWholesale();
                  else setDiscoveryMode('wholesale');
                }}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-black whitespace-nowrap transition-all ${
                  discoveryMode === 'wholesale'
                    ? 'bg-[#0B1F3B] text-amber-400 shadow-xs'
                    : 'text-slate-700 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5 shrink-0" />
                <span>WHOLESALE</span>
              </button>
            </nav>

            {/* 1. Location Selector Pill (Clean, Responsive, Non-Colliding) */}
            <button
              type="button"
              onClick={() => setIsLocationModalOpen(true)}
              aria-label={`Delivery location: ${localityName}, click to change`}
              className="flex items-center h-8.5 sm:h-9 gap-1.5 bg-slate-50 hover:bg-emerald-50/80 border border-slate-200/90 hover:border-emerald-300 rounded-xl px-2 sm:px-2.5 transition text-left shrink min-w-0 max-w-[105px] min-[400px]:max-w-[130px] sm:max-w-[160px] md:max-w-[185px] lg:max-w-[210px] group cursor-pointer shadow-2xs"
              title={`Delivering to ${localityName} (${etaText}) — Click to change`}
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 group-hover:scale-110 transition-transform" />
              <div className="truncate text-left min-w-0 flex-1">
                <span className="text-[9px] font-black uppercase text-emerald-800 tracking-wider hidden sm:block leading-none">
                  {etaText}
                </span>
                <span className="font-bold text-slate-800 text-[11px] sm:text-xs block truncate leading-tight mt-0.5 sm:mt-0">
                  {localityName}
                </span>
              </div>
              <ChevronDown className="w-3 h-3 text-slate-400 group-hover:text-emerald-700 shrink-0" />
            </button>

            {/* 2. Notification Icon (Self-Contained Space, Badge Inset) */}
            <div className="relative shrink-0" ref={notifRef}>
              <button
                type="button"
                onClick={() => setShowNotifications(!showNotifications)}
                className="w-8.5 h-8.5 sm:w-9 sm:h-9 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/90 hover:border-slate-300 flex items-center justify-center text-slate-600 hover:text-slate-900 transition relative shrink-0 cursor-pointer shadow-2xs"
                title="Notifications"
                aria-label="Notifications"
                aria-expanded={showNotifications}
              >
                <Bell className="w-4 h-4 text-slate-600 shrink-0" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white"></span>
              </button>

              {/* Notification Popover Dropdown */}
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-3xl shadow-xl border border-slate-200 p-4 z-50 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                        Indore Updates
                      </span>
                    </div>
                    <span className="text-[10px] text-forest-700 font-bold bg-forest-50 px-2 py-0.5 rounded-full">
                      2 New
                    </span>
                  </div>

                  <div className="max-h-[300px] overflow-y-auto space-y-2">
                    {sampleNotifications.map((n) => (
                      <div
                        key={n.id}
                        className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs"
                      >
                        <div className="font-bold text-slate-900">{n.title}</div>
                        <div className="text-slate-600 text-[11px] mt-0.5 leading-relaxed">{n.desc}</div>
                        <div className="text-[10px] text-slate-400 mt-1.5 font-medium">{n.time}</div>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => setShowNotifications(false)}
                    className="w-full mt-2.5 py-1.5 text-center text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              )}
            </div>

            {/* 3. Cart Button (Preserved Count, Consistent Padding & Clickable) */}
            <button
              type="button"
              onClick={openCart}
              aria-label={`Shopping cart, ${cartCount} items`}
              className="relative flex items-center h-8.5 sm:h-9 gap-1 sm:gap-1.5 bg-slate-900 hover:bg-slate-950 text-white px-2.5 sm:px-3.5 rounded-xl font-bold text-xs transition shadow-2xs hover:shadow-xs active:scale-95 shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
              <span className="hidden min-[520px]:inline">Cart</span>
              {cartCount > 0 && (
                <span className="bg-amber-500 text-slate-950 text-[10px] font-black px-1.5 py-0.5 rounded-full min-w-[18px] text-center leading-none">
                  {cartCount}
                </span>
              )}
            </button>

            {/* 4. User Profile (Truncated Name, Contextual Dropdown) */}
            <div className="relative shrink-0" ref={userMenuRef}>
              {user ? (
                <button
                  type="button"
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center h-8.5 sm:h-9 gap-1 sm:gap-1.5 px-2 sm:px-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/90 hover:border-slate-300 text-xs font-bold transition shrink-0 min-w-0 cursor-pointer shadow-2xs"
                  aria-expanded={showUserMenu}
                  aria-label={`User account menu for ${user.name || 'User'}`}
                >
                  <div className="w-5.5 h-5.5 sm:w-6 sm:h-6 rounded-full bg-forest-800 text-amber-300 flex items-center justify-center text-[10px] font-black shrink-0">
                    {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <span className="max-w-[50px] min-[400px]:max-w-[70px] sm:max-w-[90px] md:max-w-[110px] truncate text-slate-900 text-left hidden min-[360px]:inline">
                    {user.name}
                  </span>
                  <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openAuth}
                  aria-label="Sign In"
                  className="flex items-center h-8.5 sm:h-9 gap-1 sm:gap-1.5 px-2.5 sm:px-3 text-xs font-bold border border-slate-300 hover:border-slate-900 text-slate-900 rounded-xl transition bg-white shadow-2xs active:scale-95 shrink-0 cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span className="hidden min-[360px]:inline">Sign In</span>
                </button>
              )}

              {/* User Dropdown Menu */}
              {user && showUserMenu && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50 animate-in fade-in duration-150">
                  <div className="px-3 py-2 border-b border-slate-100">
                    <p className="text-xs font-black text-slate-900 truncate">{user.name}</p>
                    <p className="text-[10px] text-slate-500 truncate">{user.phone || user.email}</p>
                    <span className="inline-block mt-1 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-forest-50 text-forest-800 border border-forest-200">
                      {user.role}
                    </span>
                  </div>

                  <div className="py-1 text-xs font-medium space-y-0.5">
                    <button
                      onClick={() => {
                        setCurrentTab('orders');
                        setShowUserMenu(false);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-slate-50 rounded-xl flex items-center gap-2 text-slate-700 cursor-pointer"
                    >
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>My Orders</span>
                    </button>

                    <button
                      onClick={() => {
                        if (onNavigateAbout) onNavigateAbout();
                        setShowUserMenu(false);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-slate-50 rounded-xl flex items-center gap-2 text-slate-700 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>About EveryBazaar</span>
                    </button>

                    {/* Role Gated Dashboards */}
                    {isMerchant ? (
                      <button
                        onClick={() => {
                          setDiscoveryMode('shop');
                          setCurrentTab('merchant');
                          setShowUserMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-amber-50 rounded-xl flex items-center gap-2 text-amber-900 font-bold cursor-pointer"
                      >
                        <Store className="w-3.5 h-3.5 text-amber-600" />
                        <span>Merchant Dashboard</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setDiscoveryMode('shop');
                          setCurrentTab('merchant');
                          setShowUserMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 bg-emerald-50/70 hover:bg-emerald-100/70 rounded-xl flex items-center gap-2 text-emerald-800 font-bold border border-emerald-200/60 my-1 transition cursor-pointer"
                      >
                        <Store className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Become a Merchant Partner</span>
                      </button>
                    )}

                    {isAdmin && (
                      <button
                        onClick={() => {
                          setCurrentTab('admin');
                          setShowUserMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-slate-100 rounded-xl flex items-center gap-2 text-slate-900 font-bold cursor-pointer"
                      >
                        <Shield className="w-3.5 h-3.5 text-slate-700" />
                        <span>Admin Control Tower</span>
                      </button>
                    )}

                    {isPharmacist && setPharmacyTab && (
                      <button
                        onClick={() => {
                          setDiscoveryMode('pharmacy');
                          setPharmacyTab('pharmacist');
                          setShowUserMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-teal-50 rounded-xl flex items-center gap-2 text-teal-800 font-bold cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                        <span>Pharmacist Console</span>
                      </button>
                    )}

                    {isProvider && (
                      <button
                        onClick={() => {
                          setDiscoveryMode('services');
                          setServicesTab('provider');
                          setShowUserMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-emerald-50 rounded-xl flex items-center gap-2 text-emerald-800 font-bold cursor-pointer"
                      >
                        <Briefcase className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Service Partner Console</span>
                      </button>
                    )}
                  </div>

                  <div className="pt-1 border-t border-slate-100">
                    <button
                      onClick={() => {
                        logout();
                        setShowUserMenu(false);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-rose-50 text-rose-600 rounded-xl flex items-center gap-2 text-xs font-bold cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5 text-rose-500" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ========================================================== */}
          {/* RIGHT SECTION: Hamburger Menu Button                       */}
          {/* ========================================================== */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="w-8.5 h-8.5 sm:w-9 sm:h-9 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/90 hover:border-slate-300 flex items-center justify-center text-slate-700 hover:text-slate-900 transition shrink-0 cursor-pointer shadow-2xs"
              aria-label="Toggle navigation menu"
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* ============================================================ */}
        {/* RESPONSIVE NAVIGATION DRAWER (Opened via Hamburger Menu)     */}
        {/* ============================================================ */}
        {isMobileMenuOpen && (
          <div className="pb-3 pt-2 border-t border-slate-100 space-y-2 animate-in fade-in duration-150">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button
                onClick={() => {
                  if (onNavigateHome) onNavigateHome();
                  setDiscoveryMode('shop');
                  setCurrentTab('customer');
                  setIsMobileMenuOpen(false);
                }}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                  discoveryMode === 'shop' ? 'bg-amber-400 border-amber-500 text-slate-950' : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Shop</span>
              </button>
              
              <button
                onClick={() => {
                  if (onNavigateHome) onNavigateHome();
                  setDiscoveryMode('pharmacy');
                  if (setPharmacyTab) setPharmacyTab('explore');
                  setIsMobileMenuOpen(false);
                }}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                  discoveryMode === 'pharmacy' ? 'bg-amber-400 border-amber-500 text-slate-950' : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <HeartPulse className="w-4 h-4" />
                <span>Pharmacy</span>
              </button>
              
              <button
                onClick={() => {
                  if (onNavigateHome) onNavigateHome();
                  setDiscoveryMode('services');
                  setServicesTab('explore');
                  setIsMobileMenuOpen(false);
                }}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                  discoveryMode === 'services' ? 'bg-amber-400 border-amber-500 text-slate-950' : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <Wrench className="w-4 h-4" />
                <span>Services</span>
              </button>
              
              <button
                onClick={() => {
                  if (onNavigateHome) onNavigateHome();
                  setDiscoveryMode('rider');
                  setIsMobileMenuOpen(false);
                }}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                  discoveryMode === 'rider' ? 'bg-amber-400 border-amber-500 text-slate-950' : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <Bike className="w-4 h-4" />
                <span>Delivery Partner</span>
              </button>
              
              <button
                onClick={() => {
                  if (onNavigateWholesale) onNavigateWholesale();
                  else setDiscoveryMode('wholesale');
                  setIsMobileMenuOpen(false);
                }}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                  discoveryMode === 'wholesale' ? 'bg-[#0B1F3B] border-[#0B1F3B] text-amber-400' : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <Briefcase className="w-4 h-4" />
                <span>WHOLESALE</span>
              </button>
              
              {onNavigateApps && (
                <button
                  onClick={() => {
                    onNavigateApps();
                    setIsMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-black border bg-indigo-50 border-indigo-200 text-indigo-800 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  <span>Download Apps</span>
                </button>
              )}
            </div>

            {/* Quick Context Shortcuts inside Drawer */}
            <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2 text-xs font-bold">
              {onNavigateAbout && (
                <button
                  onClick={() => {
                    onNavigateAbout();
                    setIsMobileMenuOpen(false);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  About Us
                </button>
              )}
              {openHousehold && (
                <button
                  onClick={() => {
                    openHousehold();
                    setIsMobileMenuOpen(false);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 flex items-center gap-1 cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 text-forest-700" />
                  <span>Household</span>
                </button>
              )}
              {openCommunity && (
                <button
                  onClick={() => {
                    openCommunity();
                    setIsMobileMenuOpen(false);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 flex items-center gap-1 cursor-pointer"
                >
                  <Tag className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Group Deals</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* GLOBAL SEARCH BAR ROW (Full-Width Responsive Search Input)   */}
        {/* ============================================================ */}
        {setSearchQuery && (
          <div className="pb-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder={
                  discoveryMode === 'shop'
                    ? 'Search groceries, staples, snacks, sweets...'
                    : discoveryMode === 'pharmacy'
                    ? 'Search medicines, wellness, OTC...'
                    : 'Search salon, electricians, cleaning, repairs...'
                }
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-9 py-2 text-xs bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium transition shadow-2xs"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* 2. SECONDARY CONTEXTUAL NAVIGATION STRIP                     */}
      {/* ============================================================ */}
      <div className="bg-slate-50/90 border-t border-slate-200/70 py-1.5 px-3 sm:px-5 lg:px-6">
        <div className="max-w-[1480px] mx-auto flex items-center justify-between text-xs overflow-x-auto gap-3">
          {/* Left Context Label or Mode Pills */}
          <div className="flex items-center gap-2 shrink-0">
            {discoveryMode === 'shop' && (
              <>
                <span className="font-extrabold text-slate-700 hidden sm:inline">
                  Hyperlocal Mart:
                </span>
                {openAI && (
                  <button
                    onClick={openAI}
                    className="flex items-center gap-1.5 px-3 py-1 bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 rounded-full font-bold text-xs transition shadow-2xs cursor-pointer"
                    title="Tara — Your Local Shopping Saathi"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                    <span>Ask Tara</span>
                  </button>
                )}
                {openHousehold && (
                  <button
                    onClick={openHousehold}
                    className="flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl font-bold transition shadow-2xs cursor-pointer"
                  >
                    <Users className="w-3 h-3 text-forest-700" />
                    <span>Household</span>
                  </button>
                )}
                {openCommunity && (
                  <button
                    onClick={openCommunity}
                    className="flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl font-bold transition shadow-2xs cursor-pointer"
                  >
                    <Tag className="w-3 h-3 text-emerald-600" />
                    <span>Group Deals</span>
                  </button>
                )}
              </>
            )}

            {discoveryMode === 'pharmacy' && (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setPharmacyTab && setPharmacyTab('explore')}
                  className={`px-3 py-1 rounded-xl font-bold transition cursor-pointer ${
                    pharmacyTab === 'explore'
                      ? 'bg-forest-900 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 bg-white border border-slate-200'
                  }`}
                >
                  Medicines
                </button>
                <button
                  onClick={() => setPharmacyTab && setPharmacyTab('upload')}
                  className={`flex items-center gap-1 px-3 py-1 rounded-xl font-bold transition cursor-pointer ${
                    pharmacyTab === 'upload'
                      ? 'bg-amber-400 text-slate-950 shadow-2xs'
                      : 'text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300'
                  }`}
                >
                  <FileText className="w-3 h-3 text-amber-700" />
                  <span>Upload Rx</span>
                </button>
                <button
                  onClick={() => setPharmacyTab && setPharmacyTab('prescriptions')}
                  className={`px-3 py-1 rounded-xl font-bold transition cursor-pointer ${
                    pharmacyTab === 'prescriptions'
                      ? 'bg-forest-900 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 bg-white border border-slate-200'
                  }`}
                >
                  My Prescriptions
                </button>
                {isPharmacist && setPharmacyTab && (
                  <button
                    onClick={() => setPharmacyTab('pharmacist')}
                    className={`px-3 py-1 rounded-xl font-bold transition cursor-pointer ${
                      pharmacyTab === 'pharmacist'
                        ? 'bg-teal-800 text-white shadow-2xs'
                        : 'text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-300'
                    }`}
                  >
                    Pharmacist Console
                  </button>
                )}
              </div>
            )}

            {discoveryMode === 'services' && (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setServicesTab('explore')}
                  className={`px-3 py-1 rounded-xl font-bold transition cursor-pointer ${
                    servicesTab === 'explore'
                      ? 'bg-forest-900 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 bg-white border border-slate-200'
                  }`}
                >
                  Explore Services
                </button>
                <button
                  onClick={() => setServicesTab('bookings')}
                  className={`px-3 py-1 rounded-xl font-bold transition cursor-pointer ${
                    servicesTab === 'bookings'
                      ? 'bg-amber-400 text-slate-950 shadow-2xs'
                      : 'text-slate-700 bg-white hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  My Bookings
                </button>
                {isProvider && (
                  <button
                    onClick={() => setServicesTab('provider')}
                    className={`px-3 py-1 rounded-xl font-bold transition cursor-pointer ${
                      servicesTab === 'provider'
                        ? 'bg-emerald-800 text-white shadow-2xs'
                        : 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300'
                    }`}
                  >
                    Provider Console
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Right Status / Trust Badge */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-extrabold text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Indore Hyperlocal Network
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
