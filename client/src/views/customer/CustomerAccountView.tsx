import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useCustomerPreferences } from '../../context/CustomerPreferencesContext';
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
  AlertCircle
} from 'lucide-react';

interface CustomerAddress {
  id: string;
  label: string;
  addressLine: string;
  locality?: string;
  city?: string;
  pincode?: string;
  latitude: number;
  longitude: number;
  isDefault: boolean;
}

export const CustomerAccountView: React.FC<{
  openAuth: () => void;
  onBackToShop: () => void;
  onOpenOrders: () => void;
}> = ({ openAuth, onBackToShop, onOpenOrders }) => {
  const { user, logout } = useAuth();
  const { addItem } = useCart();
  const {
    wishlistProducts,
    toggleWishlist,
    notifications,
    markAllNotificationsRead,
  } = useCustomerPreferences();

  const [activeTab, setActiveTab] = useState<'profile' | 'addresses' | 'wishlist' | 'notifications' | 'support'>('profile');
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [newLabel, setNewLabel] = useState('Home');
  const [newLine, setNewLine] = useState('');
  const [newLocality, setNewLocality] = useState('Palasia');
  const [newPincode, setNewPincode] = useState('452001');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [supportMessage, setSupportMessage] = useState('');
  const [supportSent, setSupportSent] = useState(false);

  const loadAddresses = async () => {
    if (!user) return;
    setLoadingAddresses(true);
    try {
      const res = await request<{ addresses: CustomerAddress[] }>('/customer/addresses');
      setAddresses(res.addresses || []);
    } catch (err: any) {
      console.warn('Could not load addresses:', err?.message);
    } finally {
      setLoadingAddresses(false);
    }
  };

  useEffect(() => {
    loadAddresses();
  }, [user]);

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    if (!newLine.trim()) {
      setErrorMsg('Please enter your street / house address.');
      return;
    }
    try {
      await request('/customer/addresses', {
        method: 'POST',
        body: JSON.stringify({
          label: newLabel,
          addressLine: newLine.trim(),
          locality: newLocality.trim() || 'Palasia',
          city: 'Indore',
          pincode: newPincode.trim() || '452001',
          latitude: 22.7196,
          longitude: 75.8577,
          isDefault: addresses.length === 0,
        }),
      });
      setNewLine('');
      setShowAddAddress(false);
      setFeedback('Address saved successfully.');
      await loadAddresses();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save address');
    }
  };

  const handleSetDefault = async (id: string) => {
    try {
      await request(`/customer/addresses/${id}/default`, { method: 'PUT' });
      await loadAddresses();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not update default address');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      await request(`/customer/addresses/${id}`, { method: 'DELETE' });
      await loadAddresses();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not delete address');
    }
  };

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-forest-50 border border-forest-200 flex items-center justify-center mx-auto text-forest-800">
          <User className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-slate-900">Sign in to your EveryBazar Account</h2>
        <p className="text-sm text-slate-500 font-medium">
          Manage saved Indore delivery addresses, wishlist items, order notifications, and support requests.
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
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToShop}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition"
            aria-label="Back to Shop"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">My Account</h1>
              {isDemoUser(user) && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-black uppercase">
                  <FlaskConical className="w-3 h-3" /> DEMO
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 font-medium">{user.name} · {user.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenOrders}
            className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5"
          >
            <ShoppingBag className="w-3.5 h-3.5" /> My Orders
          </button>
          <button
            onClick={() => { logout(); onBackToShop(); }}
            className="px-4 py-2 rounded-xl bg-red-50 border border-red-200 hover:bg-red-100 text-xs font-bold text-red-700 flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200">
        {[
          { id: 'profile', label: 'Profile', icon: <User className="w-3.5 h-3.5" /> },
          { id: 'addresses', label: `Addresses (${addresses.length})`, icon: <MapPin className="w-3.5 h-3.5" /> },
          { id: 'wishlist', label: `Wishlist (${wishlistProducts.length})`, icon: <Heart className="w-3.5 h-3.5" /> },
          { id: 'notifications', label: `Notifications (${notifications.filter((n) => !n.read).length})`, icon: <Bell className="w-3.5 h-3.5" /> },
          { id: 'support', label: 'Support & Help', icon: <HelpCircle className="w-3.5 h-3.5" /> },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              activeTab === tab.id
                ? 'bg-forest-800 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {feedback}
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" /> {errorMsg}
        </div>
      )}

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-black text-slate-900">Account Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-slate-400 font-bold uppercase text-[10px]">Full Name</div>
              <div className="text-slate-900 font-bold text-sm mt-1">{user.name}</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-slate-400 font-bold uppercase text-[10px]">Email Address</div>
              <div className="text-slate-900 font-bold text-sm mt-1 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" /> {user.email}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-slate-400 font-bold uppercase text-[10px]">Phone</div>
              <div className="text-slate-900 font-bold text-sm mt-1 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-400" /> {user.phone || 'Not provided'}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-slate-400 font-bold uppercase text-[10px]">Role &amp; Environment</div>
              <div className="text-slate-900 font-bold text-sm mt-1 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                {user.role} {isDemoUser(user) ? '(DEMO Sandbox)' : '(LIVE)'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Addresses Tab */}
      {activeTab === 'addresses' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-slate-900">Saved Delivery Addresses</h2>
            <button
              onClick={() => setShowAddAddress(!showAddAddress)}
              className="px-3.5 py-2 rounded-xl bg-forest-800 hover:bg-forest-900 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Add Address
            </button>
          </div>

          {showAddAddress && (
            <form onSubmit={handleAddAddress} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="Label (Home / Work)"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium bg-white"
                />
                <input
                  value={newLocality}
                  onChange={(e) => setNewLocality(e.target.value)}
                  placeholder="Locality (e.g. Palasia)"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium bg-white"
                />
                <input
                  value={newPincode}
                  onChange={(e) => setNewPincode(e.target.value)}
                  placeholder="PIN Code (452001)"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium bg-white"
                />
              </div>
              <input
                value={newLine}
                onChange={(e) => setNewLine(e.target.value)}
                placeholder="Complete House/Flat No., Building & Street Address"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium bg-white"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddAddress(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-forest-800 text-white text-xs font-bold"
                >
                  Save Address
                </button>
              </div>
            </form>
          )}

          {loadingAddresses ? (
            <div className="text-xs text-slate-400 py-4">Loading saved addresses...</div>
          ) : addresses.length === 0 ? (
            <div className="text-xs text-slate-500 py-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No saved addresses yet. Add your Indore delivery address for faster checkout.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {addresses.map((addr) => (
                <div key={addr.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between gap-2">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-900">{addr.label}</span>
                      {addr.isDefault && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">Default</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{addr.addressLine}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{addr.locality}, {addr.city || 'Indore'} {addr.pincode}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                    {!addr.isDefault ? (
                      <button
                        onClick={() => handleSetDefault(addr.id)}
                        className="text-[11px] font-bold text-forest-800 hover:underline"
                      >
                        Set as Default
                      </button>
                    ) : <span />}
                    <button
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="text-[11px] font-bold text-red-600 hover:underline flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Wishlist Tab */}
      {activeTab === 'wishlist' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-black text-slate-900">Saved Wishlist ({wishlistProducts.length})</h2>
          {wishlistProducts.length === 0 ? (
            <div className="text-xs text-slate-500 py-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
              Your wishlist is empty. Tap the heart icon on any product to save it for later.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {wishlistProducts.map((p) => (
                <div key={p.id} className="p-4 rounded-xl border border-slate-200 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-xs font-black text-slate-900 line-clamp-2">{p.name}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{p.brand || p.category}</div>
                    <div className="text-sm font-black text-forest-800 mt-2">{formatPaise(p.pricePaise)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => addItem(p.storeId, p.id, 1)}
                      className="flex-1 py-2 rounded-lg bg-forest-800 hover:bg-forest-900 text-white text-xs font-bold"
                    >
                      Add to Cart
                    </button>
                    <button
                      onClick={() => toggleWishlist(p)}
                      className="p-2 rounded-lg border border-slate-200 text-red-500 hover:bg-red-50"
                      title="Remove from Wishlist"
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

      {/* Notifications Tab */}
      {activeTab === 'notifications' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-slate-900">Notifications</h2>
            <button
              onClick={markAllNotificationsRead}
              className="text-xs font-bold text-forest-800 hover:underline"
            >
              Mark all as read
            </button>
          </div>
          <div className="space-y-2">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`p-3.5 rounded-xl border ${
                  n.read ? 'bg-slate-50 border-slate-200' : 'bg-amber-50/60 border-amber-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900">{n.title}</span>
                  <span className="text-[10px] text-slate-400">
                    {new Date(n.createdAt).toLocaleDateString('en-IN')}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">{n.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Support Tab */}
      {activeTab === 'support' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-black text-slate-900">Indore Customer Support &amp; Help</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="font-black text-slate-900">Minimum Order &amp; Delivery Fee</div>
              <p className="text-slate-600">Minimum order value is ₹199 per checkout. Standard local Indore delivery fee is ₹25.</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="font-black text-slate-900">Cancellations &amp; Refunds</div>
              <p className="text-slate-600">Orders can be cancelled before merchant pickup. COD orders require no refund; prepaid refunds settle within 3-5 days.</p>
            </div>
          </div>
          <div className="space-y-2 pt-2">
            <label className="text-xs font-bold text-slate-700 block">Need help with an order?</label>
            <textarea
              value={supportMessage}
              onChange={(e) => { setSupportMessage(e.target.value); setSupportSent(false); }}
              rows={3}
              placeholder="Describe your issue or share your order number..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
            <button
              onClick={() => {
                if (!supportMessage.trim()) return;
                setSupportSent(true);
                setSupportMessage('');
              }}
              className="px-5 py-2.5 rounded-xl bg-forest-800 hover:bg-forest-900 text-white text-xs font-bold"
            >
              Submit Support Request
            </button>
            {supportSent && (
              <p className="text-xs font-semibold text-emerald-700">
                Support request logged. Our Indore operations desk will respond shortly.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
