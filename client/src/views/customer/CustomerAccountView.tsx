import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useLocation } from '../../context/LocationContext';
import { useCustomerPreferences, AppearanceMode } from '../../context/CustomerPreferencesContext';
import { request, formatPaise } from '../../api/client';
import { isDemoUser } from '../../components/common/DemoModeBanner';
import {
  User,
  MapPin,
  Heart,
  Bell,
  HelpCircle,
  LogOut,
  Plus,
  Trash2,
  CheckCircle2,
  ShoppingBag,
  ArrowLeft,
  FlaskConical,
  Phone,
  Mail,
  ShieldCheck,
  AlertCircle,
  Wallet,
  CreditCard,
  Gift,
  FileText,
  Share2,
  Sun,
  Moon,
  Monitor,
  Edit3,
  ChevronRight,
  Navigation,
  Lock,
  Sparkles,
  Clock
} from 'lucide-react';

interface CustomerAddress {
  id: string;
  label: string;
  addressLine: string;
  landmark?: string;
  city?: string;
  pincode?: string;
  latitude: number;
  longitude: number;
  isDefault: boolean;
}

type AccountSection =
  | 'menu'
  | 'addresses'
  | 'wishlist'
  | 'recently-viewed'
  | 'payments'
  | 'money'
  | 'rewards'
  | 'notifications'
  | 'gst'
  | 'support';

export const CustomerAccountView: React.FC<{
  openAuth: () => void;
  onBackToShop: () => void;
  onOpenOrders: () => void;
}> = ({ openAuth, onBackToShop, onOpenOrders }) => {
  const { user, logout, refreshUser } = useAuth();
  const { addItem } = useCart();
  const { checkServiceability } = useLocation();
  const {
    wishlistProducts,
    toggleWishlist,
    recentlyViewed,
    notifications,
    markAllNotificationsRead,
    appearance,
    setAppearance,
    notificationPrefs,
    setNotificationPrefs,
    gstDetails,
    setGstDetails,
    contentPrefs,
    setContentPrefs,
  } = useCustomerPreferences();

  const [section, setSection] = useState<AccountSection>('menu');
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [profileSaving, setProfileSaving] = useState(false);

  // Addresses state
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addrLabel, setAddrLabel] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [addrLine, setAddrLine] = useState('');
  const [addrLandmark, setAddrLandmark] = useState('');
  const [addrCity, setAddrCity] = useState('Indore');
  const [addrPincode, setAddrPincode] = useState('452001');
  const [addrLat, setAddrLat] = useState(22.7196);
  const [addrLng, setAddrLng] = useState(75.8577);
  const [serviceabilityStatus, setServiceabilityStatus] = useState<string | null>(null);

  // Rewards & Support Tickets state
  const [rewardsData, setRewardsData] = useState<{ coupons: any[]; walletEnabled: boolean; walletBalancePaise: number; walletNotice?: string } | null>(null);
  const [tickets, setTickets] = useState<any[]>([]);
  const [ticketCategory, setTicketCategory] = useState('ORDER');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');

  // GST form
  const [gstinInput, setGstinInput] = useState(gstDetails?.gstin || '');
  const [gstLegalInput, setGstLegalInput] = useState(gstDetails?.legalName || '');

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setProfileName(user.name || '');
      setProfilePhone(user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    setGstinInput(gstDetails?.gstin || '');
    setGstLegalInput(gstDetails?.legalName || '');
  }, [gstDetails]);

  const loadAddresses = async () => {
    if (!user) return;
    setLoadingAddresses(true);
    try {
      const res = await request<{ addresses: CustomerAddress[] }>('/customer/addresses');
      setAddresses(res.addresses || []);
    } catch {} finally {
      setLoadingAddresses(false);
    }
  };

  const loadRewardsAndTickets = async () => {
    if (!user) return;
    const [rewRes, tktRes] = await Promise.all([
      request<any>('/customer/rewards').catch(() => null),
      request<{ tickets: any[] }>('/customer/support-tickets').catch(() => ({ tickets: [] })),
    ]);
    if (rewRes) setRewardsData(rewRes);
    setTickets(tktRes.tickets || []);
  };

  useEffect(() => {
    loadAddresses();
    loadRewardsAndTickets();
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      await request('/customer/profile', {
        method: 'PUT',
        body: JSON.stringify({ name: profileName, phone: profilePhone }),
      });
      await refreshUser();
      setEditingProfile(false);
      setFeedback('Profile updated.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to update profile');
    } finally {
      setProfileSaving(false);
    }
  };

  const openAddAddress = () => {
    setEditingAddressId(null);
    setAddrLabel('Home');
    setAddrLine('');
    setAddrLandmark('');
    setAddrCity('Indore');
    setAddrPincode('452001');
    setServiceabilityStatus(null);
    setShowAddressForm(true);
  };

  const openEditAddress = (addr: CustomerAddress) => {
    setEditingAddressId(addr.id);
    setAddrLabel((['Home', 'Work', 'Other'].includes(addr.label) ? addr.label : 'Other') as any);
    setAddrLine(addr.addressLine);
    setAddrLandmark(addr.landmark || '');
    setAddrCity(addr.city || 'Indore');
    setAddrPincode(addr.pincode || '452001');
    setAddrLat(addr.latitude || 22.7196);
    setAddrLng(addr.longitude || 75.8577);
    setServiceabilityStatus(null);
    setShowAddressForm(true);
  };

  const handleDetectGps = () => {
    if (!navigator.geolocation) {
      setErrorMsg('Browser geolocation is unavailable.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setAddrLat(latitude);
        setAddrLng(longitude);
        try {
          const svc = await request<any>(`/location/serviceability?lat=${latitude}&lng=${longitude}`);
          setServiceabilityStatus(
            svc.isAnyStoreServiceable
              ? `Serviceable (${svc.serviceableStoresCount || 1} stores nearby)`
              : 'Outside 3 km direct delivery radius (pickup available)'
          );
        } catch {}
      },
      () => setErrorMsg('Location permission denied. Enter address manually.')
    );
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    if (addrLine.trim().length < 3) {
      setErrorMsg('Address line must be at least 3 characters.');
      return;
    }
    try {
      const payload = {
        label: addrLabel,
        addressLine: addrLine.trim(),
        landmark: addrLandmark.trim() || null,
        city: addrCity.trim() || 'Indore',
        pincode: addrPincode.trim() || '452001',
        latitude: addrLat,
        longitude: addrLng,
        isDefault: !editingAddressId && addresses.length === 0,
      };
      if (editingAddressId) {
        await request(`/customer/addresses/${editingAddressId}`, { method: 'PUT', body: JSON.stringify(payload) });
        setFeedback('Address updated.');
      } else {
        await request('/customer/addresses', { method: 'POST', body: JSON.stringify(payload) });
        setFeedback('Address saved.');
      }
      setShowAddressForm(false);
      await loadAddresses();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save address');
    }
  };

  const handleSelectDeliveryAddress = async (addr: CustomerAddress) => {
    await checkServiceability(addr.latitude, addr.longitude, `${addr.label} - ${addr.addressLine}`);
    setFeedback(`Selected delivery address: ${addr.label}`);
  };

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    if (ticketMessage.trim().length < 5) {
      setErrorMsg('Please describe your issue (at least 5 characters).');
      return;
    }
    try {
      await request('/customer/support-tickets', {
        method: 'POST',
        body: JSON.stringify({
          category: ticketCategory,
          subject: ticketSubject.trim() || `${ticketCategory} Support`,
          message: ticketMessage.trim(),
        }),
      });
      setTicketSubject('');
      setTicketMessage('');
      setFeedback('Support ticket submitted.');
      await loadRewardsAndTickets();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to submit support ticket');
    }
  };

  const handleShareApp = async () => {
    const shareUrl = window.location.origin;
    if (navigator.share) {
      await navigator.share({ title: 'EveryBazar', text: 'Shop local neighbourhood stores on EveryBazar!', url: shareUrl }).catch(() => {});
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(shareUrl).catch(() => {});
      setFeedback('EveryBazar link copied to clipboard.');
    }
  };

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-forest-50 border border-forest-200 flex items-center justify-center mx-auto text-forest-800">
          <User className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-slate-900">Your EveryBazar Account</h2>
        <p className="text-sm text-slate-500 font-medium">
          Sign in to manage saved addresses, wishlist, payment settings, rewards, order history, and support tickets.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            onClick={openAuth}
            className="px-6 py-3 bg-forest-800 hover:bg-forest-900 text-white rounded-xl text-xs font-black transition"
          >
            Sign In / Register
          </button>
          <button
            onClick={onBackToShop}
            className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition"
          >
            Back to Shop
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-5 py-5 pb-24 space-y-5">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={() => (section === 'menu' ? onBackToShop() : setSection('menu'))}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{section === 'menu' ? 'Back to Shop' : 'Account Menu'}</span>
        </button>
        {isDemoUser(user) && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-black uppercase">
            <FlaskConical className="w-3 h-3" /> DEMO ACCOUNT
          </span>
        )}
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {feedback}
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" /> {errorMsg}
        </div>
      )}

      {/* MAIN ACCOUNT HUB */}
      {section === 'menu' && (
        <div className="space-y-5">
          {/* Profile Header Card */}
          <div className="bg-gradient-to-b from-amber-50 via-white to-white rounded-3xl border border-slate-200 p-6 text-center space-y-3 shadow-2xs">
            <div className="w-16 h-16 rounded-full bg-forest-900 text-amber-300 flex items-center justify-center text-2xl font-black mx-auto shadow-sm">
              {user.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900">{user.name}</h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                {user.phone || 'Phone not added'} • {user.email}
              </p>
            </div>
            <button
              onClick={() => setEditingProfile(!editingProfile)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
            >
              <Edit3 className="w-3.5 h-3.5" /> Edit Profile
            </button>

            {editingProfile && (
              <form onSubmit={handleSaveProfile} className="max-w-md mx-auto pt-3 space-y-2.5 text-left">
                <input
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                  required
                />
                <input
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  placeholder="Phone Number"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setEditingProfile(false)} className="px-3 py-1.5 text-xs font-bold text-slate-500">
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="px-4 py-1.5 rounded-xl bg-forest-800 text-white text-xs font-black"
                  >
                    {profileSaving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </form>
            )}

            {/* 3 Quick Access Cards */}
            <div className="grid grid-cols-3 gap-2.5 pt-2">
              <button
                onClick={onOpenOrders}
                className="bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl p-3 flex flex-col items-center gap-1.5 transition"
              >
                <ShoppingBag className="w-5 h-5 text-forest-800" />
                <span className="text-[11px] font-bold text-slate-800">Your orders</span>
              </button>
              <button
                onClick={() => setSection('money')}
                className="bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl p-3 flex flex-col items-center gap-1.5 transition"
              >
                <Wallet className="w-5 h-5 text-amber-600" />
                <span className="text-[11px] font-bold text-slate-800">EveryBazar Money</span>
              </button>
              <button
                onClick={() => setSection('support')}
                className="bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl p-3 flex flex-col items-center gap-1.5 transition"
              >
                <HelpCircle className="w-5 h-5 text-sky-600" />
                <span className="text-[11px] font-bold text-slate-800">Need help?</span>
              </button>
            </div>
          </div>

          {/* Preferences Group */}
          <div className="bg-white rounded-3xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
            <div className="px-5 py-3 bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500">
              Preferences
            </div>
            <div className="px-5 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs font-bold text-slate-800">
                {appearance === 'dark' ? <Moon className="w-4 h-4 text-slate-600" /> : appearance === 'system' ? <Monitor className="w-4 h-4 text-slate-600" /> : <Sun className="w-4 h-4 text-amber-500" />}
                <span>Appearance</span>
              </div>
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                {(['light', 'dark', 'system'] as AppearanceMode[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => setAppearance(m)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase transition ${
                      appearance === m ? 'bg-white text-forest-900 shadow-2xs' : 'text-slate-500'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <div className="px-5 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs font-bold text-slate-800">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>Personalised recommendations</span>
              </div>
              <input
                type="checkbox"
                checked={contentPrefs.personalizedRecommendations}
                onChange={(e) => setContentPrefs({ ...contentPrefs, personalizedRecommendations: e.target.checked })}
                className="w-4 h-4 accent-forest-800"
              />
            </div>
          </div>

          {/* Your Information Group */}
          <div className="bg-white rounded-3xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
            <div className="px-5 py-3 bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500">
              Your Information
            </div>
            {[
              { id: 'addresses', label: `Address book (${addresses.length})`, icon: MapPin },
              { id: 'wishlist', label: `Your wishlist (${wishlistProducts.length})`, icon: Heart },
              { id: 'recently-viewed', label: `Recently viewed (${recentlyViewed.length})`, icon: Clock },
              { id: 'gst', label: 'GST details', icon: FileText },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setSection(item.id as AccountSection)}
                  className="w-full px-5 py-3.5 flex items-center justify-between hover:bg-slate-50 text-left transition"
                >
                  <div className="flex items-center gap-3 text-xs font-bold text-slate-800">
                    <Icon className="w-4 h-4 text-slate-500" />
                    <span>{item.label}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              );
            })}
          </div>

          {/* Payment & Coupons Group */}
          <div className="bg-white rounded-3xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
            <div className="px-5 py-3 bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500">
              Payment &amp; Coupons
            </div>
            {[
              { id: 'payments', label: 'Payment settings', icon: CreditCard },
              { id: 'money', label: 'EveryBazar Money', icon: Wallet },
              { id: 'rewards', label: 'Collected rewards & coupons', icon: Gift },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setSection(item.id as AccountSection)}
                  className="w-full px-5 py-3.5 flex items-center justify-between hover:bg-slate-50 text-left transition"
                >
                  <div className="flex items-center gap-3 text-xs font-bold text-slate-800">
                    <Icon className="w-4 h-4 text-slate-500" />
                    <span>{item.label}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              );
            })}
          </div>

          {/* Other Information Group */}
          <div className="bg-white rounded-3xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
            <div className="px-5 py-3 bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500">
              Other Information
            </div>
            <button
              onClick={() => setSection('notifications')}
              className="w-full px-5 py-3.5 flex items-center justify-between hover:bg-slate-50 text-left"
            >
              <div className="flex items-center gap-3 text-xs font-bold text-slate-800">
                <Bell className="w-4 h-4 text-slate-500" />
                <span>Notification preferences ({notifications.filter((n) => !n.read).length} unread)</span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
            <button
              onClick={handleShareApp}
              className="w-full px-5 py-3.5 flex items-center justify-between hover:bg-slate-50 text-left"
            >
              <div className="flex items-center gap-3 text-xs font-bold text-slate-800">
                <Share2 className="w-4 h-4 text-slate-500" />
                <span>Share EveryBazar</span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
            <button
              onClick={() => { logout(); onBackToShop(); }}
              className="w-full px-5 py-3.5 flex items-center justify-between hover:bg-rose-50 text-left text-rose-700"
            >
              <div className="flex items-center gap-3 text-xs font-black">
                <LogOut className="w-4 h-4" />
                <span>Log out</span>
              </div>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* SUB-VIEW: ADDRESS BOOK */}
      {section === 'addresses' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-black text-slate-900">My Addresses</h2>
            <button
              onClick={openAddAddress}
              className="px-4 py-2 rounded-xl bg-forest-800 hover:bg-forest-900 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Add new address
            </button>
          </div>

          {showAddressForm && (
            <form onSubmit={handleSaveAddress} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex gap-2">
                  {(['Home', 'Work', 'Other'] as const).map((t) => (
                    <button
                      type="button"
                      key={t}
                      onClick={() => setAddrLabel(t)}
                      className={`px-3 py-1 rounded-full text-xs font-bold border ${
                        addrLabel === t ? 'bg-forest-800 text-white border-forest-800' : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleDetectGps}
                  className="text-xs font-bold text-forest-800 hover:underline flex items-center gap-1"
                >
                  <Navigation className="w-3.5 h-3.5" /> Detect GPS
                </button>
              </div>
              {serviceabilityStatus && (
                <div className="text-[11px] font-bold text-emerald-700">{serviceabilityStatus}</div>
              )}
              <input
                value={addrLine}
                onChange={(e) => setAddrLine(e.target.value)}
                placeholder="House/Flat No., Building & Street"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                required
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  value={addrLandmark}
                  onChange={(e) => setAddrLandmark(e.target.value)}
                  placeholder="Landmark / Instructions"
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                />
                <input
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  placeholder="City"
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                />
                <input
                  value={addrPincode}
                  onChange={(e) => setAddrPincode(e.target.value)}
                  placeholder="PIN Code"
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white font-mono"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddressForm(false)} className="px-3 py-1.5 text-xs font-bold text-slate-600">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-1.5 rounded-xl bg-forest-800 text-white text-xs font-black">
                  {editingAddressId ? 'Update Address' : 'Save Address'}
                </button>
              </div>
            </form>
          )}

          {loadingAddresses ? (
            <div className="text-xs text-slate-400 py-4">Loading addresses...</div>
          ) : addresses.length === 0 ? (
            <div className="text-xs text-slate-500 py-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              No saved addresses yet. Add your delivery address above.
            </div>
          ) : (
            <div className="space-y-3">
              {addresses.map((addr) => (
                <div key={addr.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-slate-900">{addr.label}</span>
                      {addr.isDefault && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">Default</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-700 mt-1">{addr.addressLine}</p>
                    <p className="text-[11px] text-slate-500">
                      {addr.landmark ? `${addr.landmark} • ` : ''}{addr.city || 'Indore'} {addr.pincode}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => handleSelectDeliveryAddress(addr)}
                      className="px-3 py-1.5 rounded-xl bg-forest-800 text-white text-[11px] font-bold"
                    >
                      Deliver Here
                    </button>
                    {!addr.isDefault && (
                      <button
                        onClick={async () => { await request(`/customer/addresses/${addr.id}/default`, { method: 'PUT' }); await loadAddresses(); }}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-[11px] font-bold text-slate-700"
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      onClick={() => openEditAddress(addr)}
                      className="p-1.5 rounded-xl border border-slate-200 bg-white text-slate-600"
                      aria-label="Edit address"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={async () => { await request(`/customer/addresses/${addr.id}`, { method: 'DELETE' }); await loadAddresses(); }}
                      className="p-1.5 rounded-xl border border-rose-200 bg-white text-rose-600"
                      aria-label="Delete address"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUB-VIEW: WISHLIST */}
      {section === 'wishlist' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-black text-slate-900">Your Wishlist ({wishlistProducts.length})</h2>
          {wishlistProducts.length === 0 ? (
            <div className="text-xs text-slate-500 py-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              Your wishlist is empty. Tap the heart icon on any product to save it here.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {wishlistProducts.map((p) => (
                <div key={p.id} className="p-4 rounded-2xl border border-slate-200 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-xs font-black text-slate-900 line-clamp-2">{p.name}</div>
                    <div className="text-sm font-black text-forest-800 mt-1">{formatPaise(p.pricePaise)}</div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => addItem(p.storeId, p.id, 1)}
                      className="flex-1 py-2 rounded-xl bg-forest-800 text-white text-xs font-bold"
                    >
                      Add to Cart
                    </button>
                    <button
                      onClick={() => toggleWishlist(p)}
                      className="p-2 rounded-xl border border-slate-200 text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUB-VIEW: RECENTLY VIEWED */}
      {section === 'recently-viewed' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-black text-slate-900">Recently Viewed ({recentlyViewed.length})</h2>
          {recentlyViewed.length === 0 ? (
            <div className="text-xs text-slate-500 py-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              No recently viewed products yet. Open any product detail card to see it here.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {recentlyViewed.map((p) => (
                <div key={p.id} className="p-4 rounded-2xl border border-slate-200 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-xs font-black text-slate-900 line-clamp-2">{p.name}</div>
                    <div className="text-sm font-black text-forest-800 mt-1">{formatPaise(p.pricePaise)}</div>
                  </div>
                  <button
                    onClick={() => addItem(p.storeId, p.id, 1)}
                    className="w-full py-2 rounded-xl bg-forest-800 text-white text-xs font-bold"
                  >
                    Add to Cart
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUB-VIEW: PAYMENT SETTINGS */}
      {section === 'payments' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
          <div>
            <h2 className="text-base font-black text-slate-900">Payment Settings</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              EveryBazar never stores raw card numbers, CVV, or UPI PINs. Only active methods are enabled at checkout.
            </p>
          </div>
          <div className="space-y-3 text-xs">
            <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 flex items-center justify-between">
              <div>
                <div className="font-black text-slate-900">Cash on Delivery (COD)</div>
                <div className="text-slate-600">Pay via cash or UPI at your doorstep on eligible orders</div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-black">ACTIVE</span>
            </div>

            {[
              { group: 'UPI Apps (Google Pay, PhonePe, BHIM, Paytm)', status: 'PSP Activation Pending' },
              { group: 'Credit & Debit Cards (Tokenized Gateway)', status: 'PSP Activation Pending' },
              { group: 'Wallets & Netbanking', status: 'PSP Activation Pending' },
            ].map((pm) => (
              <div key={pm.group} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                <div className="font-bold text-slate-700">{pm.group}</div>
                <span className="px-2.5 py-1 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold">{pm.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-VIEW: EVERYBAZAR MONEY (Compliant Placeholder) */}
      {section === 'money' && (
        <div className="bg-gradient-to-b from-amber-50 via-white to-white rounded-3xl border border-amber-200 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-black text-slate-900">EveryBazar Money</h2>
              <p className="text-xs text-slate-600">Digital wallet &amp; instant refund credits</p>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase text-slate-500">Available Balance</div>
              <div className="text-2xl font-black text-forest-900">
                {formatPaise(rewardsData?.walletBalancePaise ?? 0)}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-amber-100/70 border border-amber-300 text-xs text-amber-950 flex items-start gap-2.5">
            <Lock className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong className="block">Wallet Top-Up Disabled (Compliance Pending)</strong>
              <span>
                {rewardsData?.walletNotice ||
                  'EveryBazar Money wallet top-ups require live PPI/PSP gateway activation and are disabled in this environment.'}
              </span>
            </div>
          </div>

          <button
            disabled
            className="w-full py-3 rounded-2xl bg-slate-200 text-slate-500 text-xs font-black cursor-not-allowed"
          >
            Add Money (Disabled until PSP Activation)
          </button>
        </div>
      )}

      {/* SUB-VIEW: REWARDS & COUPONS */}
      {section === 'rewards' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-black text-slate-900">Collected Rewards &amp; Coupons</h2>
          {(rewardsData?.coupons?.length || 0) === 0 ? (
            <div className="text-xs text-slate-500 py-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              No active promotional coupons available right now. Check back soon!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {rewardsData!.coupons.map((c: any) => (
                <div key={c.id} className="p-4 rounded-2xl border border-amber-200 bg-amber-50/40 space-y-1">
                  <div className="font-mono text-sm font-black text-forest-900">{c.code}</div>
                  <div className="text-xs text-slate-700 font-semibold">
                    {c.discountType === 'PERCENT' ? `${c.discountValue}% OFF` : `${formatPaise(c.discountValue)} OFF`}
                  </div>
                  {c.minOrderPaise > 0 && (
                    <div className="text-[11px] text-slate-500">Min order: {formatPaise(c.minOrderPaise)}</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUB-VIEW: NOTIFICATIONS & PREFERENCES */}
      {section === 'notifications' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-slate-900">Notification Preferences</h2>
            <button onClick={markAllNotificationsRead} className="text-xs font-bold text-forest-800 hover:underline">
              Mark all read
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {[
              { key: 'orderUpdates', label: 'Order updates' },
              { key: 'deliveryUpdates', label: 'Delivery updates' },
              { key: 'paymentUpdates', label: 'Payment updates' },
              { key: 'offersPromotions', label: 'Offers & promotions' },
              { key: 'wishlistAlerts', label: 'Wishlist & stock alerts' },
              { key: 'announcements', label: 'General announcements' },
            ].map((item) => (
              <label key={item.key} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between cursor-pointer">
                <span className="font-bold text-slate-800">{item.label}</span>
                <input
                  type="checkbox"
                  checked={(notificationPrefs as any)[item.key]}
                  onChange={(e) =>
                    setNotificationPrefs({ ...notificationPrefs, [item.key]: e.target.checked })
                  }
                  className="w-4 h-4 accent-forest-800"
                />
              </label>
            ))}
          </div>
          <div className="space-y-2 pt-2">
            <h3 className="text-xs font-black uppercase text-slate-400">Recent Alerts</h3>
            {notifications.map((n) => (
              <div key={n.id} className={`p-3 rounded-xl border text-xs ${n.read ? 'bg-slate-50 border-slate-200' : 'bg-amber-50/60 border-amber-200'}`}>
                <div className="font-bold text-slate-900">{n.title}</div>
                <p className="text-slate-600 mt-0.5">{n.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-VIEW: GST DETAILS */}
      {section === 'gst' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-black text-slate-900">Business GST Details</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setGstDetails(gstinInput.trim() ? { gstin: gstinInput.trim().toUpperCase(), legalName: gstLegalInput.trim() } : null);
              setFeedback('GST details saved.');
            }}
            className="space-y-3 max-w-md"
          >
            <input
              value={gstinInput}
              onChange={(e) => setGstinInput(e.target.value)}
              placeholder="15-digit GSTIN (e.g., 23AABCU9603R1ZM)"
              maxLength={15}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono uppercase"
            />
            <input
              value={gstLegalInput}
              onChange={(e) => setGstLegalInput(e.target.value)}
              placeholder="Registered Legal Business Name"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
            />
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-forest-800 text-white text-xs font-black">
              Save GST Details
            </button>
          </form>
        </div>
      )}

      {/* SUB-VIEW: SUPPORT & TICKETS */}
      {section === 'support' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
          <h2 className="text-base font-black text-slate-900">Customer Support &amp; Help</h2>
          <form onSubmit={handleSubmitTicket} className="space-y-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={ticketCategory}
                onChange={(e) => setTicketCategory(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
              >
                <option value="ORDER">Order Issue</option>
                <option value="DELIVERY">Delivery Complaint</option>
                <option value="PAYMENT">Payment / Refund Query</option>
                <option value="MISSING_ITEM">Missing / Damaged Product</option>
                <option value="MERCHANT">Merchant Issue</option>
              </select>
              <input
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                placeholder="Subject (optional)"
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
              />
            </div>
            <textarea
              value={ticketMessage}
              onChange={(e) => setTicketMessage(e.target.value)}
              rows={3}
              placeholder="Describe your issue..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
              required
            />
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-forest-800 text-white text-xs font-black">
              Submit Support Ticket
            </button>
          </form>

          <div className="space-y-2">
            <h3 className="text-xs font-black uppercase text-slate-400">Your Support Tickets ({tickets.length})</h3>
            {tickets.length === 0 ? (
              <p className="text-xs text-slate-500">No support tickets submitted yet.</p>
            ) : (
              tickets.map((t: any) => (
                <div key={t.id} className="p-3.5 rounded-2xl border border-slate-200 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-black text-slate-900">{t.id} • {t.subject}</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-black">{t.status}</span>
                  </div>
                  <p className="text-slate-600">{t.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
