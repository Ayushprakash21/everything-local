import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { Product } from '../types';
import { request } from '../api/client';
import { useAuth } from './AuthContext';

export interface CustomerNotification {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export type AppearanceMode = 'light' | 'dark' | 'system';

export interface NotificationPrefs {
  orderUpdates: boolean;
  deliveryUpdates: boolean;
  paymentUpdates: boolean;
  offersPromotions: boolean;
  wishlistAlerts: boolean;
  announcements: boolean;
}

export interface GstDetails {
  gstin: string;
  legalName: string;
}

export interface ContentPrefs {
  personalizedRecommendations: boolean;
  vegOnlyFilter: boolean;
}

interface CustomerPreferencesContextType {
  wishlistIds: string[];
  wishlistProducts: Product[];
  toggleWishlist: (product: Product) => void;
  isWishlisted: (productId: string) => boolean;
  recentlyViewed: Product[];
  recordProductView: (product: Product) => void;
  notifications: CustomerNotification[];
  addNotification: (title: string, body: string) => void;
  markAllNotificationsRead: () => void;
  appearance: AppearanceMode;
  setAppearance: (mode: AppearanceMode) => void;
  notificationPrefs: NotificationPrefs;
  setNotificationPrefs: (prefs: NotificationPrefs) => void;
  gstDetails: GstDetails | null;
  setGstDetails: (gst: GstDetails | null) => void;
  contentPrefs: ContentPrefs;
  setContentPrefs: (prefs: ContentPrefs) => void;
  recentSearches: string[];
  addRecentSearch: (q: string) => void;
  clearRecentSearches: () => void;
}

const WISHLIST_KEY = 'eb_wishlist_products_v1';
const RECENT_KEY = 'eb_recently_viewed_v1';
const NOTIF_KEY = 'eb_customer_notifications_v1';
const APPEARANCE_KEY = 'eb_appearance_v1';
const RECENT_SEARCH_KEY = 'eb_recent_searches_v1';

const DEFAULT_NOTIF_PREFS: NotificationPrefs = {
  orderUpdates: true,
  deliveryUpdates: true,
  paymentUpdates: true,
  offersPromotions: true,
  wishlistAlerts: true,
  announcements: true,
};

const DEFAULT_CONTENT_PREFS: ContentPrefs = {
  personalizedRecommendations: true,
  vegOnlyFilter: false,
};

const DEFAULT_NOTIFICATIONS: CustomerNotification[] = [
  {
    id: 'welcome-1',
    title: 'Welcome to EveryBazar Indore',
    body: 'Enjoy ₹25 flat local delivery on orders ₹199+ across Indore.',
    createdAt: new Date().toISOString(),
    read: false,
  },
];

const CustomerPreferencesContext = createContext<CustomerPreferencesContextType | undefined>(undefined);

export const CustomerPreferencesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const hydratedRef = useRef<string | null>(null);

  const [wishlistProducts, setWishlistProducts] = useState<Product[]>(() => {
    try { const raw = localStorage.getItem(WISHLIST_KEY); return raw ? JSON.parse(raw) : []; } catch { return []; }
  });
  const [recentlyViewed, setRecentlyViewed] = useState<Product[]>(() => {
    try { const raw = localStorage.getItem(RECENT_KEY); return raw ? JSON.parse(raw) : []; } catch { return []; }
  });
  const [notifications, setNotifications] = useState<CustomerNotification[]>(() => {
    try { const raw = localStorage.getItem(NOTIF_KEY); return raw ? JSON.parse(raw) : DEFAULT_NOTIFICATIONS; } catch { return DEFAULT_NOTIFICATIONS; }
  });
  const [appearance, setAppearance] = useState<AppearanceMode>(() => {
    try {
      const saved = localStorage.getItem(APPEARANCE_KEY) as AppearanceMode | null;
      return saved && ['light', 'dark', 'system'].includes(saved) ? saved : 'light';
    } catch { return 'light'; }
  });
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPrefs>(DEFAULT_NOTIF_PREFS);
  const [gstDetails, setGstDetails] = useState<GstDetails | null>(null);
  const [contentPrefs, setContentPrefs] = useState<ContentPrefs>(DEFAULT_CONTENT_PREFS);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try { const raw = localStorage.getItem(RECENT_SEARCH_KEY); return raw ? JSON.parse(raw) : []; } catch { return []; }
  });

  useEffect(() => {
    try { localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlistProducts)); } catch {}
  }, [wishlistProducts]);

  useEffect(() => {
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(recentlyViewed)); } catch {}
  }, [recentlyViewed]);

  useEffect(() => {
    try { localStorage.setItem(NOTIF_KEY, JSON.stringify(notifications)); } catch {}
  }, [notifications]);

  useEffect(() => {
    try { localStorage.setItem(APPEARANCE_KEY, appearance); } catch {}
    if (typeof document !== 'undefined') {
      const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
      const isDark = appearance === 'dark' || (appearance === 'system' && prefersDark);
      document.documentElement.classList.toggle('dark', isDark);
    }
  }, [appearance]);

  useEffect(() => {
    try { localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(recentSearches)); } catch {}
  }, [recentSearches]);

  // Hydrate server-side preferences when authenticated user changes
  useEffect(() => {
    if (!user?.id) {
      hydratedRef.current = null;
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await request<any>('/customer/preferences');
        if (cancelled) return;
        if (Array.isArray(res.wishlistProducts) && res.wishlistProducts.length > 0) setWishlistProducts(res.wishlistProducts);
        if (Array.isArray(res.recentlyViewed) && res.recentlyViewed.length > 0) setRecentlyViewed(res.recentlyViewed);
        if (Array.isArray(res.notifications) && res.notifications.length > 0) setNotifications(res.notifications);
        if (res.appearance && ['light', 'dark', 'system'].includes(res.appearance)) setAppearance(res.appearance);
        if (res.notificationPrefs) setNotificationPrefs({ ...DEFAULT_NOTIF_PREFS, ...res.notificationPrefs });
        if (res.gstDetails !== undefined) setGstDetails(res.gstDetails);
        if (res.contentPrefs) setContentPrefs({ ...DEFAULT_CONTENT_PREFS, ...res.contentPrefs });
        if (Array.isArray(res.recentSearches) && res.recentSearches.length > 0) setRecentSearches(res.recentSearches);
        hydratedRef.current = user.id;
      } catch {
        hydratedRef.current = user.id;
      }
    })();
    return () => { cancelled = true; };
  }, [user?.id]);

  // Persist to server when authenticated & hydrated
  useEffect(() => {
    if (!user?.id || hydratedRef.current !== user.id) return;
    const timer = setTimeout(() => {
      request('/customer/preferences', {
        method: 'PUT',
        body: JSON.stringify({
          wishlistProducts,
          recentlyViewed,
          notifications,
          appearance,
          notificationPrefs,
          gstDetails,
          contentPrefs,
          recentSearches,
        }),
      }).catch(() => {});
    }, 300);
    return () => clearTimeout(timer);
  }, [user?.id, wishlistProducts, recentlyViewed, notifications, appearance, notificationPrefs, gstDetails, contentPrefs, recentSearches]);

  const toggleWishlist = useCallback((product: Product) => {
    setWishlistProducts((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      return exists ? prev.filter((p) => p.id !== product.id) : [product, ...prev].slice(0, 50);
    });
  }, []);

  const isWishlisted = useCallback(
    (productId: string) => wishlistProducts.some((p) => p.id === productId),
    [wishlistProducts]
  );

  const recordProductView = useCallback((product: Product) => {
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((p) => p.id !== product.id);
      return [product, ...filtered].slice(0, 12);
    });
  }, []);

  const addNotification = useCallback((title: string, body: string) => {
    setNotifications((prev) => [
      { id: `notif-${Date.now()}`, title, body, createdAt: new Date().toISOString(), read: false },
      ...prev,
    ].slice(0, 30));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const addRecentSearch = useCallback((q: string) => {
    const clean = q.trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) => [clean, ...prev.filter((s) => s.toLowerCase() !== clean.toLowerCase())].slice(0, 8));
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
  }, []);

  return (
    <CustomerPreferencesContext.Provider
      value={{
        wishlistIds: wishlistProducts.map((p) => p.id),
        wishlistProducts,
        toggleWishlist,
        isWishlisted,
        recentlyViewed,
        recordProductView,
        notifications,
        addNotification,
        markAllNotificationsRead,
        appearance,
        setAppearance,
        notificationPrefs,
        setNotificationPrefs,
        gstDetails,
        setGstDetails,
        contentPrefs,
        setContentPrefs,
        recentSearches,
        addRecentSearch,
        clearRecentSearches,
      }}
    >
      {children}
    </CustomerPreferencesContext.Provider>
  );
};

export const useCustomerPreferences = () => {
  const ctx = useContext(CustomerPreferencesContext);
  if (!ctx) {
    throw new Error('useCustomerPreferences must be used within CustomerPreferencesProvider');
  }
  return ctx;
};

export const useOptionalCustomerPreferences = () => useContext(CustomerPreferencesContext);
