/**
 * Navbar — EveryBazaar Global Header
 *
 * Layout:
 *   desktop (≥1200px):
 *     Row 1: Logo | Shop · Pharmacy · Services · Wholesale (center nav) | Location · Bell · Cart · Profile
 *     Row 2: Full-width search bar
 *     Row 3: Hyperlocal strip (Mart shortcuts / mode tabs)
 *
 *   tablet/mobile (<1200px):
 *     Row 1: Logo | Location · Bell · Cart · Profile · Hamburger
 *     Row 2: Full-width search bar
 *     Row 3: Hyperlocal strip
 *
 * State management rules:
 *   - Only ONE dropdown open at a time (mutual exclusion via closeAll helper).
 *   - Hamburger menu is closed by default; open only on click.
 *   - Click-outside / Escape closes any open dropdown.
 *   - Menu items navigate correctly and close the menu.
 */
import React, { useState, useRef, useEffect, useCallback } from 'react';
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
  FileText,
  Info,
  UtensilsCrossed,
  Stethoscope,
} from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────────────────────

interface NavbarProps {
  discoveryMode: 'shop' | 'food' | 'healthcare' | 'services' | 'pharmacy' | 'rider' | 'wholesale';
  setDiscoveryMode: (mode: 'shop' | 'food' | 'healthcare' | 'services' | 'pharmacy' | 'rider' | 'wholesale') => void;
  currentTab: 'customer' | 'merchant' | 'admin' | 'orders';
  setCurrentTab: (tab: 'customer' | 'merchant' | 'admin' | 'orders') => void;
  servicesTab: 'explore' | 'bookings' | 'provider';
  setServicesTab: (tab: 'explore' | 'bookings' | 'provider') => void;
  pharmacyTab?: 'explore' | 'upload' | 'prescriptions' | 'pharmacist';
  setPharmacyTab?: (tab: 'explore' | 'upload' | 'prescriptions' | 'pharmacist') => void;
  healthcareTab?: 'discover' | 'appointments' | 'provider';
  setHealthcareTab?: (tab: 'discover' | 'appointments' | 'provider') => void;
  cartCount: number;
  openCart: () => void;
  openAuth: () => void;
  searchQuery?: string;
  setSearchQuery?: (q: string) => void;
  openAI?: () => void;
  openHousehold?: () => void;
  openCommunity?: () => void;
  openSmartList?: () => void;
  openAccount?: () => void;
  onNavigateHome?: () => void;
  onNavigateAbout?: () => void;
  onNavigateApps?: () => void;
  onNavigateWholesale?: () => void;
  compactMobile?: boolean;
}

// ─── Dropdown state enum ──────────────────────────────────────────────────────
type OpenPanel = 'none' | 'notifications' | 'profile' | 'menu';

// ─── Component ───────────────────────────────────────────────────────────────
export const Navbar: React.FC<NavbarProps> = ({
  discoveryMode,
  setDiscoveryMode,
  currentTab,
  setCurrentTab,
  servicesTab,
  setServicesTab,
  pharmacyTab = 'explore',
  setPharmacyTab,
  healthcareTab = 'discover',
  setHealthcareTab,
  cartCount,
  openCart,
  openAuth,
  searchQuery = '',
  setSearchQuery,
  openAI,
  openHousehold,
  openCommunity,
  openSmartList,
  openAccount,
  onNavigateHome,
  onNavigateAbout,
  onNavigateApps,
  onNavigateWholesale,
  compactMobile = false,
}) => {
  const { user, logout } = useAuth();
  const { selectedLocation, serviceability, setIsLocationModalOpen } = useLocation();

  // ── Single mutual-exclusion panel state ──────────────────────────────────
  const [openPanel, setOpenPanel] = useState<OpenPanel>('none');

  // Refs for click-outside detection
  const notifRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const hamburgerRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  // Helper — close all, optionally open one
  const togglePanel = useCallback((panel: OpenPanel) => {
    setOpenPanel((prev) => (prev === panel ? 'none' : panel));
  }, []);

  const closeAll = useCallback(() => setOpenPanel('none'), []);

  // ── Close on click outside or Escape ─────────────────────────────────────
  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      // If the click is inside the header, let individual button handlers manage state
      if (headerRef.current && headerRef.current.contains(target)) return;
      // Click is outside header — close everything
      closeAll();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAll();
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [closeAll]);

  // ── Close hamburger when route changes ───────────────────────────────────
  const navigate = useCallback(
    (action: () => void) => {
      action();
      closeAll();
    },
    [closeAll],
  );

  // ── Derived display values ────────────────────────────────────────────────
  const localityName = selectedLocation
    ? selectedLocation.locality || selectedLocation.name
    : 'Select Locality';
  const etaText = serviceability ? serviceability.deliveryEta : 'Indore Local';

  // ── Role checks ───────────────────────────────────────────────────────────
  const isMerchant = user?.role === 'MERCHANT';
  const isAdmin = ['ADMIN', 'SUPER_ADMIN', 'OPERATIONS_ADMIN', 'CATALOGUE_ADMIN', 'FINANCE_ADMIN'].includes(String(user?.role || '').toUpperCase());
  const isPharmacist = user?.role === 'PHARMACIST' || isAdmin;
  const isProvider = user?.role === 'PROVIDER' || isAdmin;

  // ── Sample notifications ──────────────────────────────────────────────────
  const sampleNotifications = [
    {
      id: 1,
      title: 'Local Services Launched in Indore',
      desc: 'Book verified salon specialists, electricians, cleaners & doorstep repairs with guaranteed pricing.',
      time: 'Just now',
    },
    {
      id: 2,
      title: 'Fresh Malwa Produce Available',
      desc: 'New-crop country vegetables & fresh greens delivered in 15–20 min across Indore.',
      time: '15m ago',
    },
  ];

  // ── Shared sub-components ─────────────────────────────────────────────────

  /** Location button — shared between desktop and mobile rows */
  const LocationBtn = ({ compact = false }: { compact?: boolean }) => (
    <button
      type="button"
      onClick={() => { closeAll(); setIsLocationModalOpen(true); }}
      aria-label={`Delivery location: ${localityName}. Click to change.`}
      className={`flex items-center gap-1.5 bg-slate-50 hover:bg-emerald-50/80 border border-slate-200/90 hover:border-emerald-300 rounded-xl px-2.5 transition text-left group cursor-pointer shadow-2xs ${
        compact
          ? 'h-8 sm:h-9 px-2 sm:px-2.5 max-w-[104px] min-[390px]:max-w-[140px] sm:max-w-[180px] md:max-w-[200px]'
          : 'h-9 px-2.5 max-w-[200px]'
      }`}
    >
      <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 group-hover:scale-110 transition-transform" />
      <div className="truncate text-left min-w-0 flex-1">
        <span className="text-[9px] font-black uppercase text-emerald-800 tracking-wider block leading-none">
          {etaText}
        </span>
        <span className="font-bold text-slate-800 text-[11px] sm:text-xs block truncate leading-tight">
          {localityName}
        </span>
      </div>
      <ChevronDown className="w-3 h-3 text-slate-400 group-hover:text-emerald-700 shrink-0" />
    </button>
  );

  /** Notification bell + dropdown */
  const NotificationControl = ({ align = 'right' }: { align?: 'right' | 'left' }) => (
    <div className="relative shrink-0" ref={notifRef}>
      <button
        type="button"
        onClick={() => togglePanel('notifications')}
        className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/90 hover:border-slate-300 flex items-center justify-center transition relative cursor-pointer shadow-2xs"
        aria-label="Notifications"
        aria-expanded={openPanel === 'notifications'}
        aria-haspopup="true"
      >
        <Bell className="w-4 h-4 text-slate-600 shrink-0" />
        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white" />
      </button>

      {openPanel === 'notifications' && (
        <div
          className={`absolute ${align === 'right' ? 'right-0' : 'left-0'} mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-3xl shadow-xl border border-slate-200 p-4 z-50 animate-in fade-in duration-150`}
          onMouseDown={(e) => e.stopPropagation()}
        >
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
          <div className="max-h-[280px] overflow-y-auto space-y-2">
            {sampleNotifications.map((n) => (
              <div key={n.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
                <div className="font-bold text-slate-900">{n.title}</div>
                <div className="text-slate-600 text-[11px] mt-0.5 leading-relaxed">{n.desc}</div>
                <div className="text-[10px] text-slate-400 mt-1.5 font-medium">{n.time}</div>
              </div>
            ))}
          </div>
          <button
            onClick={closeAll}
            className="w-full mt-2.5 py-1.5 text-center text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            Close
          </button>
        </div>
      )}
    </div>
  );

  /** Cart button */
  const CartBtn = ({ compact = false }: { compact?: boolean }) => (
    <button
      type="button"
      onClick={() => { closeAll(); openCart(); }}
      aria-label={`Shopping cart, ${cartCount} items`}
      className={`relative flex items-center gap-1.5 bg-slate-900 hover:bg-slate-950 text-white rounded-xl font-bold text-xs transition shadow-2xs hover:shadow-xs active:scale-95 shrink-0 cursor-pointer ${
        compact ? 'h-8 sm:h-9 px-2.5 sm:px-3.5' : 'h-9 px-3.5'
      }`}
    >
      <ShoppingBag className={`${compact ? 'w-3.5 h-3.5 sm:w-4 sm:h-4' : 'w-4 h-4'} text-amber-400 shrink-0`} />
      <span className={compact ? 'hidden min-[520px]:inline' : ''}>Cart</span>
      {cartCount > 0 && (
        <span className="bg-amber-500 text-slate-950 text-[10px] font-black px-1.5 py-0.5 rounded-full min-w-[18px] text-center leading-none">
          {cartCount}
        </span>
      )}
    </button>
  );

  /** User profile button + dropdown */
  const ProfileControl = ({ compact = false }: { compact?: boolean }) => (
    <div className="relative shrink-0" ref={userMenuRef}>
      {user ? (
        <button
          type="button"
          onClick={() => togglePanel('profile')}
          aria-expanded={openPanel === 'profile'}
          aria-haspopup="true"
          aria-label={`User account: ${user.name || 'User'}`}
          className={`flex items-center gap-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/90 hover:border-slate-300 font-bold transition shrink-0 cursor-pointer shadow-2xs ${
            compact ? 'h-8 sm:h-9 px-2 sm:px-2.5' : 'h-9 px-2.5'
          }`}
        >
          <div className={`rounded-full bg-forest-800 text-amber-300 flex items-center justify-center font-black shrink-0 ${compact ? 'w-5 h-5 sm:w-6 sm:h-6 text-[10px]' : 'w-6 h-6 text-[10px]'}`}>
            {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </div>
          <span className={`truncate text-slate-900 text-left text-xs ${compact ? 'max-w-[95px] hidden sm:inline' : 'max-w-[110px]'}`}>
            {user.name}
          </span>
          <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => { closeAll(); openAuth(); }}
          aria-label="Sign In"
          className={`flex items-center gap-1.5 font-bold border border-slate-300 hover:border-slate-900 text-slate-900 rounded-xl transition bg-white shadow-2xs active:scale-95 shrink-0 cursor-pointer text-xs ${
            compact ? 'h-8 sm:h-9 px-2.5 sm:px-3' : 'h-9 px-3'
          }`}
        >
          <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span className={compact ? 'hidden min-[360px]:inline' : ''}>Sign In</span>
        </button>
      )}

      {user && openPanel === 'profile' && (
        <div
          className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50 animate-in fade-in duration-150"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="px-3 py-2 border-b border-slate-100">
            <p className="text-xs font-black text-slate-900 truncate">{user.name}</p>
            <p className="text-[10px] text-slate-500 truncate">{user.phone || user.email}</p>
            <span className="inline-block mt-1 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-forest-50 text-forest-800 border border-forest-200">
              {user.role}
            </span>
          </div>
          <div className="py-1 text-xs font-medium space-y-0.5">
            <button
              onClick={() => navigate(() => setCurrentTab('orders'))}
              className="w-full text-left px-3 py-2 hover:bg-slate-50 rounded-xl flex items-center gap-2 text-slate-700 cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5 text-slate-400" /><span>My Orders</span>
            </button>
            {openSmartList && (
              <button
                onClick={() => navigate(() => openSmartList())}
                className="w-full text-left px-3 py-2 hover:bg-emerald-50 rounded-xl flex items-center gap-2 text-emerald-800 font-semibold cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" /><span>Smart Grocery Lists</span>
              </button>
            )}
            <button
              onClick={() => navigate(() => { if (onNavigateAbout) onNavigateAbout(); })}
              className="w-full text-left px-3 py-2 hover:bg-slate-50 rounded-xl flex items-center gap-2 text-slate-700 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" /><span>About EveryBazaar</span>
            </button>
            {isMerchant ? (
              <button
                onClick={() => navigate(() => { setDiscoveryMode('shop'); setCurrentTab('merchant'); })}
                className="w-full text-left px-3 py-2 hover:bg-amber-50 rounded-xl flex items-center gap-2 text-amber-900 font-bold cursor-pointer"
              >
                <Store className="w-3.5 h-3.5 text-amber-600" /><span>Merchant Dashboard</span>
              </button>
            ) : (
              <button
                onClick={() => navigate(() => { setDiscoveryMode('shop'); setCurrentTab('merchant'); })}
                className="w-full text-left px-3 py-2 bg-emerald-50/70 hover:bg-emerald-100/70 rounded-xl flex items-center gap-2 text-emerald-800 font-bold border border-emerald-200/60 my-1 transition cursor-pointer"
              >
                <Store className="w-3.5 h-3.5 text-emerald-600" /><span>Become a Merchant Partner</span>
              </button>
            )}
            {isAdmin && (
              <button
                onClick={() => navigate(() => setCurrentTab('admin'))}
                className="w-full text-left px-3 py-2 hover:bg-slate-100 rounded-xl flex items-center gap-2 text-slate-900 font-bold cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5 text-slate-700" /><span>Admin Control Tower</span>
              </button>
            )}
            {isPharmacist && setPharmacyTab && (
              <button
                onClick={() => navigate(() => { setDiscoveryMode('pharmacy'); setPharmacyTab('pharmacist'); })}
                className="w-full text-left px-3 py-2 hover:bg-teal-50 rounded-xl flex items-center gap-2 text-teal-800 font-bold cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-teal-600" /><span>Pharmacist Console</span>
              </button>
            )}
            {isProvider && (
              <button
                onClick={() => navigate(() => { setDiscoveryMode('services'); setServicesTab('provider'); })}
                className="w-full text-left px-3 py-2 hover:bg-emerald-50 rounded-xl flex items-center gap-2 text-emerald-800 font-bold cursor-pointer"
              >
                <Briefcase className="w-3.5 h-3.5 text-emerald-600" /><span>Service Partner Console</span>
              </button>
            )}
          </div>
          <div className="pt-1 border-t border-slate-100">
            {openAccount && (
              <button
                onClick={() => navigate(() => openAccount())}
                className="w-full text-left px-3 py-2 hover:bg-slate-50 rounded-xl flex items-center gap-2 text-slate-700 font-semibold cursor-pointer mb-1"
              >
                <User className="w-3.5 h-3.5 text-forest-700" /><span>My Account &amp; Wishlist</span>
              </button>
            )}
            <button
              onClick={() => navigate(() => logout())}
              className="w-full text-left px-3 py-2 hover:bg-rose-50 text-rose-600 rounded-xl flex items-center gap-2 text-xs font-bold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-500" /><span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );

  // ── Main render ───────────────────────────────────────────────────────────
  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-2xs"
    >
      <div className="w-full max-w-[1480px] mx-auto px-3 sm:px-4 lg:px-6">

        {/* ================================================================ */}
        {/* ROW 1A — DESKTOP (≥1200px): Logo | Nav Links | Controls           */}
        {/* ================================================================ */}
        <div className="hidden desktop:flex items-center justify-between h-[68px] gap-4 min-w-0">

          {/* LEFT: Logo */}
          <div className="shrink-0">
            <button
              type="button"
              className="flex items-center cursor-pointer group"
              onClick={() => navigate(() => {
                if (onNavigateHome) onNavigateHome();
                if (discoveryMode === 'shop') setCurrentTab('customer');
                else if (discoveryMode === 'pharmacy' && setPharmacyTab) setPharmacyTab('explore');
                else setServicesTab('explore');
              })}
              aria-label="EveryBazaar home"
            >
              <BrandLogo
                variant="compact"
                size="medium"
                className="h-9 w-auto shrink-0 group-hover:scale-[1.02] transition-transform"
              />
            </button>
          </div>

          {/* CENTER: Primary nav links */}
          <nav className="flex items-center gap-0.5" aria-label="Primary navigation">
            {(
              [
                { id: 'shop', label: 'Shop', icon: <ShoppingBag className="w-4 h-4 shrink-0" />, action: () => { if (onNavigateHome) onNavigateHome(); setDiscoveryMode('shop'); setCurrentTab('customer'); } },
                { id: 'food', label: 'Food', icon: <UtensilsCrossed className="w-4 h-4 shrink-0" />, action: () => { if (onNavigateHome) onNavigateHome(); setDiscoveryMode('food'); } },
                { id: 'pharmacy', label: 'Pharmacy', icon: <HeartPulse className="w-4 h-4 shrink-0" />, action: () => { if (onNavigateHome) onNavigateHome(); setDiscoveryMode('pharmacy'); if (setPharmacyTab) setPharmacyTab('explore'); } },
                { id: 'healthcare', label: 'Healthcare', icon: <Stethoscope className="w-4 h-4 shrink-0" />, action: () => { if (onNavigateHome) onNavigateHome(); setDiscoveryMode('healthcare'); } },
                { id: 'services', label: 'Services', icon: <Wrench className="w-4 h-4 shrink-0" />, action: () => { if (onNavigateHome) onNavigateHome(); setDiscoveryMode('services'); setServicesTab('explore'); } },
                { id: 'wholesale', label: 'Wholesale', icon: <Briefcase className="w-4 h-4 shrink-0" />, action: () => { if (onNavigateWholesale) onNavigateWholesale(); else setDiscoveryMode('wholesale'); } },
              ] as const
            ).map(({ id, label, icon, action }) => (
              <button
                key={id}
                type="button"
                onClick={() => navigate(action)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${
                  discoveryMode === id
                    ? id === 'wholesale'
                      ? 'bg-[#0B1F3B] text-amber-400 shadow-sm'
                      : 'bg-amber-400 text-slate-950 shadow-sm'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {icon}
                <span>{label}</span>
              </button>
            ))}
          </nav>

          {/* RIGHT: Controls — no hamburger on desktop */}
          <div className="flex items-center gap-2 shrink-0">
            <LocationBtn />
            <NotificationControl align="right" />
            <CartBtn />
            <ProfileControl />
          </div>
        </div>

        {/* ================================================================ */}
        {/* ROW 1B — MOBILE/TABLET (<1200px): Logo | Controls | Hamburger    */}
        {/* ================================================================ */}
        <div className="flex desktop:hidden items-center justify-between h-16 gap-1 min-[390px]:gap-2 sm:gap-3 min-w-0">

          {/* LEFT: Logo */}
          <div className="shrink-0">
            <button
              type="button"
              className="flex items-center cursor-pointer group"
              onClick={() => navigate(() => {
                if (onNavigateHome) onNavigateHome();
                if (discoveryMode === 'shop') setCurrentTab('customer');
                else if (discoveryMode === 'pharmacy' && setPharmacyTab) setPharmacyTab('explore');
                else setServicesTab('explore');
              })}
              aria-label="EveryBazaar home"
            >
              <div className="hidden min-[480px]:block">
                <BrandLogo variant="compact" size="medium" className="h-8 sm:h-9 w-auto shrink-0 group-hover:scale-[1.02] transition-transform" />
              </div>
              <div className="block min-[480px]:hidden">
                <BrandLogo variant="symbol" size="small" className="h-8 w-8 shrink-0 group-hover:scale-105 transition-transform" />
              </div>
            </button>
          </div>

          {/* RIGHT: Utility controls + hamburger */}
          <div className="flex items-center gap-1 min-[390px]:gap-1.5 sm:gap-2 min-w-0">
            <LocationBtn compact />
            <NotificationControl />
            <CartBtn compact />
            <ProfileControl compact />

            {/* Hamburger trigger */}
            <div className="relative shrink-0" ref={hamburgerRef}>
              <button
                type="button"
                onClick={() => togglePanel('menu')}
                aria-label={openPanel === 'menu' ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={openPanel === 'menu'}
                aria-haspopup="true"
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/90 hover:border-slate-300 flex items-center justify-center text-slate-700 hover:text-slate-900 transition cursor-pointer shadow-2xs"
              >
                {openPanel === 'menu' ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>

              {/* Hamburger menu panel */}
              {openPanel === 'menu' && (
                <div
                  role="dialog"
                  aria-label="Navigation menu"
                  className="absolute right-0 top-full mt-2 w-[calc(100vw-1.5rem)] max-w-[320px] bg-white rounded-2xl shadow-xl border border-slate-200 p-3 z-50 animate-in fade-in slide-in-from-top-1 duration-150"
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                      EveryBazaar
                    </span>
                    <button
                      type="button"
                      onClick={closeAll}
                      aria-label="Close menu"
                      className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer transition"
                    >
                      <X className="w-3.5 h-3.5 text-slate-600" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: 'shop' as const, label: 'Shop', icon: <ShoppingBag className="w-4 h-4 shrink-0" />, action: () => { if (onNavigateHome) onNavigateHome(); setDiscoveryMode('shop'); setCurrentTab('customer'); } },
                      { id: 'food' as const, label: 'Food', icon: <UtensilsCrossed className="w-4 h-4 shrink-0" />, action: () => { if (onNavigateHome) onNavigateHome(); setDiscoveryMode('food'); } },
                      { id: 'pharmacy' as const, label: 'Pharmacy', icon: <HeartPulse className="w-4 h-4 shrink-0" />, action: () => { if (onNavigateHome) onNavigateHome(); setDiscoveryMode('pharmacy'); if (setPharmacyTab) setPharmacyTab('explore'); } },
                      { id: 'healthcare' as const, label: 'Healthcare', icon: <Stethoscope className="w-4 h-4 shrink-0" />, action: () => { if (onNavigateHome) onNavigateHome(); setDiscoveryMode('healthcare'); } },
                      { id: 'services' as const, label: 'Services', icon: <Wrench className="w-4 h-4 shrink-0" />, action: () => { if (onNavigateHome) onNavigateHome(); setDiscoveryMode('services'); setServicesTab('explore'); } },
                      { id: 'rider' as const, label: 'Delivery Partner', icon: <Bike className="w-4 h-4 shrink-0" />, action: () => { if (onNavigateHome) onNavigateHome(); setDiscoveryMode('rider'); } },
                    ].map(({ id, label, icon, action }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => navigate(action)}
                        className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold border cursor-pointer transition ${
                          discoveryMode === id
                            ? 'bg-amber-400 border-amber-500 text-slate-950'
                            : 'bg-slate-50 hover:bg-slate-100 border-slate-200/80 text-slate-800'
                        }`}
                      >
                        {icon}<span>{label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Secondary links */}
                  <div className="mt-2 pt-2 border-t border-slate-100 space-y-1">
                    <button
                      type="button"
                      onClick={() => navigate(() => { if (onNavigateWholesale) onNavigateWholesale(); else setDiscoveryMode('wholesale'); })}
                      className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-black border cursor-pointer transition ${
                        discoveryMode === 'wholesale'
                          ? 'bg-[#0B1F3B] border-[#0B1F3B] text-amber-400'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-200/80 text-slate-800'
                      }`}
                    >
                      <Briefcase className="w-4 h-4 shrink-0" /><span>WHOLESALE</span>
                    </button>
                    {onNavigateApps && (
                      <button
                        type="button"
                        onClick={() => navigate(onNavigateApps)}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold border bg-indigo-50 hover:bg-indigo-100 border-indigo-200 text-indigo-800 cursor-pointer transition"
                      >
                        <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" /><span>Download Apps</span>
                      </button>
                    )}
                    {onNavigateAbout && (
                      <button
                        type="button"
                        onClick={() => navigate(onNavigateAbout)}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold border bg-slate-50 hover:bg-slate-100 border-slate-200/80 text-slate-700 cursor-pointer transition"
                      >
                        <Info className="w-4 h-4 text-slate-500 shrink-0" /><span>About Us</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ================================================================ */}
        {/* ROW 2: SEARCH BAR (all viewports)                                */}
        {/* ================================================================ */}
        {setSearchQuery && (
          <div className={`pb-2.5 ${compactMobile ? 'hidden md:block' : ''}`}>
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
                  type="button"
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

      {/* ================================================================== */}
      {/* ROW 3: HYPERLOCAL STRIP (all viewports)                            */}
      {/* ================================================================== */}
      <div className={`bg-slate-50/90 border-t border-slate-200/70 py-1.5 px-3 sm:px-4 lg:px-6 ${compactMobile ? 'hidden md:block' : ''}`}>
        <div className="max-w-[1480px] mx-auto flex items-center justify-between gap-3 overflow-x-auto text-xs">

          <div className="flex items-center gap-2 shrink-0">
            {discoveryMode === 'shop' && (
              <>
                <span className="font-extrabold text-slate-700 hidden sm:inline">Hyperlocal Mart:</span>
                {openAI && (
                  <button
                    type="button"
                    onClick={() => { closeAll(); openAI(); }}
                    className="flex items-center gap-1.5 px-3 py-1 bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 rounded-full font-bold text-xs transition shadow-2xs cursor-pointer whitespace-nowrap"
                    title="Tara — Your Local Shopping Saathi"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                    <span>Ask Tara</span>
                  </button>
                )}
                {openHousehold && (
                  <button
                    type="button"
                    onClick={() => { closeAll(); openHousehold(); }}
                    className="flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl font-bold transition shadow-2xs cursor-pointer whitespace-nowrap"
                  >
                    <Users className="w-3 h-3 text-forest-700" />
                    <span>Household</span>
                  </button>
                )}
                {openCommunity && (
                  <button
                    type="button"
                    onClick={() => { closeAll(); openCommunity(); }}
                    className="flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl font-bold transition shadow-2xs cursor-pointer whitespace-nowrap"
                  >
                    <Tag className="w-3 h-3 text-emerald-600" />
                    <span>Group Deals</span>
                  </button>
                )}
              </>
            )}

            {discoveryMode === 'pharmacy' && (
              <div className="flex items-center gap-1.5">
                {(['explore', 'upload', 'prescriptions'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setPharmacyTab && setPharmacyTab(tab)}
                    className={`flex items-center gap-1 px-3 py-1 rounded-xl font-bold transition cursor-pointer ${
                      pharmacyTab === tab
                        ? tab === 'upload'
                          ? 'bg-amber-400 text-slate-950 shadow-2xs'
                          : 'bg-forest-900 text-white shadow-2xs'
                        : tab === 'upload'
                        ? 'text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300'
                        : 'text-slate-600 hover:text-slate-900 bg-white border border-slate-200'
                    }`}
                  >
                    {tab === 'upload' && <FileText className="w-3 h-3 text-amber-700" />}
                    <span>{tab === 'explore' ? 'Medicines' : tab === 'upload' ? 'Upload Rx' : 'My Prescriptions'}</span>
                  </button>
                ))}
                {isPharmacist && setPharmacyTab && (
                  <button
                    type="button"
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

            {discoveryMode === 'healthcare' && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setHealthcareTab && setHealthcareTab('discover')}
                  className={`flex items-center gap-1 px-3 py-1 rounded-xl font-bold transition cursor-pointer ${
                    healthcareTab === 'discover'
                      ? 'bg-sky-700 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 bg-white border border-slate-200'
                  }`}
                >
                  <Stethoscope className="w-3 h-3" />
                  <span>Find Doctors</span>
                </button>
                <button
                  type="button"
                  onClick={() => setHealthcareTab && setHealthcareTab('appointments')}
                  className={`flex items-center gap-1 px-3 py-1 rounded-xl font-bold transition cursor-pointer ${
                    healthcareTab === 'appointments'
                      ? 'bg-amber-400 text-slate-950 shadow-2xs'
                      : 'text-slate-700 bg-white hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  <span>My Appointments</span>
                </button>
              </div>
            )}

            {discoveryMode === 'services' && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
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
                  type="button"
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
                    type="button"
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

          {/* Right: network badge */}
          <div className="shrink-0">
            <span className="font-extrabold text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full flex items-center gap-1 whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Indore Hyperlocal Network
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
