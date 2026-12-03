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
}

const WISHLIST_KEY = 'eb_wishlist_products_v1';
const RECENT_KEY = 'eb_recently_viewed_v1';
const NOTIF_KEY = 'eb_customer_notifications_v1';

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
    try {
      const raw = localStorage.getItem(WISHLIST_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [recentlyViewed, setRecentlyViewed] = useState<Product[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [notifications, setNotifications] = useState<CustomerNotification[]>(() => {
    try {
      const raw = localStorage.getItem(NOTIF_KEY);
      return raw ? JSON.parse(raw) : DEFAULT_NOTIFICATIONS;
    } catch {
      return DEFAULT_NOTIFICATIONS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlistProducts));
    } catch {}
  }, [wishlistProducts]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(recentlyViewed));
    } catch {}
  }, [recentlyViewed]);

  useEffect(() => {
    try {
      localStorage.setItem(NOTIF_KEY, JSON.stringify(notifications));
    } catch {}
  }, [notifications]);

  // Hydrate server-side preferences when authenticated user changes
  useEffect(() => {
    if (!user?.id) {
      hydratedRef.current = null;
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await request<{
          wishlistProducts?: Product[];
          recentlyViewed?: Product[];
          notifications?: CustomerNotification[];
        }>('/customer/preferences');
        if (cancelled) return;
        if (res.wishlistProducts && res.wishlistProducts.length > 0) setWishlistProducts(res.wishlistProducts);
        if (res.recentlyViewed && res.recentlyViewed.length > 0) setRecentlyViewed(res.recentlyViewed);
        if (res.notifications && res.notifications.length > 0) setNotifications(res.notifications);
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
        body: JSON.stringify({ wishlistProducts, recentlyViewed, notifications }),
      }).catch(() => {});
    }, 300);
    return () => clearTimeout(timer);
  }, [user?.id, wishlistProducts, recentlyViewed, notifications]);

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
