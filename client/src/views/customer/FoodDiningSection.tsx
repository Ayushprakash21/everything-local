import React, { useEffect, useMemo, useState } from 'react';
import { request, formatPaise } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import {
  UtensilsCrossed,
  Star,
  Clock,
  Leaf,
  MapPin,
  Sparkles,
  ArrowRight,
  X,
  Plus,
  Minus,
  ShoppingBag,
  CheckCircle2,
  Flame,
  Filter
} from 'lucide-react';

const R2_FOOD_BASE = 'https://everything-local-api.everything-local.workers.dev/media/public/demo-products/food-delivery-restaurants';

interface FoodDiningSectionProps {
  lat?: number;
  lng?: number;
  fullPage?: boolean;
  onOpenAuth: () => void;
  onOpenFullFoodPage?: () => void;
}

interface FoodCategory {
  id: string;
  name: string;
  slug: string;
  imageUrl: string;
  keywords: string;
  isVeg: number | boolean;
  displayOrder: number;
}

const ADDON_OPTIONS = [
  { id: 'extra-butter', label: 'Extra Butter / Ghee', pricePaise: 2000 },
  { id: 'extra-cheese', label: 'Extra Cheese', pricePaise: 3000 },
  { id: 'jain-prep', label: 'Jain Prep (No Onion/Garlic)', pricePaise: 0 },
];

function resolveFoodCatImg(url?: string, slug?: string): string {
  if (!url || url.includes('/media/public/food-categories/')) {
    const s = (slug || '').toLowerCase();
    if (s.includes('dessert') || s.includes('sweet') || s.includes('ice')) return '/category-images/sweet-tooth.webp';
    if (s.includes('pizza') || s.includes('burger') || s.includes('roll') || s.includes('sandwich')) return '/category-images/snacks-munchies.webp';
    if (s.includes('dosa') || s.includes('thali') || s.includes('biryani') || s.includes('meal') || s.includes('paneer') || s.includes('north') || s.includes('chaap')) return '/category-images/breakfast-instant-food.webp';
    return '/category-images/snacks-munchies.webp';
  }
  return url;
}

export const FoodDiningSection: React.FC<FoodDiningSectionProps> = ({
  lat,
  lng,
  fullPage = false,
  onOpenAuth,
  onOpenFullFoodPage,
}) => {
  const { user } = useAuth();
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [foodCategories, setFoodCategories] = useState<FoodCategory[]>([]);
  const [categoryItems, setCategoryItems] = useState<any[]>([]);
  const [loadingCategoryItems, setLoadingCategoryItems] = useState(false);
  const [isCategorySheetOpen, setIsCategorySheetOpen] = useState(false);
  const [vegMode, setVegMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<FoodCategory | null>(null);
  const [selectedCuisine, setSelectedCuisine] = useState<string>('ALL');
  const [activeFilter, setActiveFilter] = useState<string>('Nearby');
  const [searchQuery, setSearchQuery] = useState('');

  // Separate restaurant ordering state (completely isolated from Retail CartContext)
  const [activeRestaurant, setActiveRestaurant] = useState<any>(null);
  const [menuVegOnly, setMenuVegOnly] = useState(false);
  const [menuJainOnly, setMenuJainOnly] = useState(false);
  const [foodCart, setFoodCart] = useState<Record<string, { item: any; qty: number; portion: string; addons: string[] }>>({});
  const [scheduledFor, setScheduledFor] = useState('');
  const [foodOrderSuccess, setFoodOrderSuccess] = useState<string | null>(null);
  const [placingFoodOrder, setPlacingFoodOrder] = useState(false);
  const [myFoodOrders, setMyFoodOrders] = useState<any[]>([]);

  useEffect(() => {
    let mounted = true;
    const qs = lat && lng ? `?lat=${lat}&lng=${lng}` : '';
    request<{ restaurants: any[] }>(`/verticals/restaurants${qs}`)
      .then((res) => {
        if (mounted) setRestaurants(res.restaurants || []);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [lat, lng]);

  useEffect(() => {
    let mounted = true;
    const params = new URLSearchParams();
    if (vegMode) params.set('vegOnly', 'true');
    request<{ categories: FoodCategory[] }>(`/verticals/food-categories?${params.toString()}`)
      .then((res) => {
        if (mounted) setFoodCategories(res.categories || []);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [vegMode]);

  const handleSelectFoodCategory = async (cat: FoodCategory) => {
    setSelectedCategory(cat);
    setSelectedCuisine(cat.name);
    setIsCategorySheetOpen(false);
    setLoadingCategoryItems(true);
    try {
      const params = new URLSearchParams();
      if (vegMode) params.set('vegOnly', 'true');
      if (lat && lng) {
        params.set('lat', String(lat));
        params.set('lng', String(lng));
      }
      const res = await request<{ items: any[] }>(`/verticals/food-categories/${cat.slug}/items?${params.toString()}`);
      setCategoryItems(res.items || []);
    } catch {
      setCategoryItems([]);
    } finally {
      setLoadingCategoryItems(false);
    }
  };

  const visibleCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return foodCategories;
    return foodCategories.filter(
      (c) => c.name.toLowerCase().includes(q) || c.keywords.toLowerCase().includes(q)
    );
  }, [foodCategories, searchQuery]);

  useEffect(() => {
    if (!user) return;
    request<{ orders: any[] }>('/verticals/food-orders')
      .then((res) => setMyFoodOrders(res.orders || []))
      .catch(() => {});
  }, [user]);

  const filteredRestaurants = useMemo(() => {
    return restaurants
      .filter((r) => {
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const match =
            r.store?.name?.toLowerCase().includes(q) ||
            r.cuisineTypes?.toLowerCase().includes(q) ||
            (r.menuItems || []).some((m: any) => m.name.toLowerCase().includes(q));
          if (!match) return false;
        }
        if (selectedCuisine !== 'ALL') {
          if (selectedCuisine === 'Pure Vegetarian' && !r.isPureVeg) return false;
          else if (selectedCuisine === 'Jain Food' && !r.supportsJain) return false;
          else if (selectedCuisine === 'Non-Vegetarian' && r.isPureVeg) return false;
          else if (
            !['Pure Vegetarian', 'Jain Food', 'Non-Vegetarian'].includes(selectedCuisine) &&
            !r.cuisineTypes?.toLowerCase().includes(selectedCuisine.toLowerCase().split(' ')[0])
          ) {
            return false;
          }
        }
        if (activeFilter === 'Pure Veg' && !r.isPureVeg) return false;
        if (activeFilter === 'Jain Food' && !r.supportsJain) return false;
        if (activeFilter === 'Fast Delivery' && (r.avgPrepMinutes || 30) > 25) return false;
        if (activeFilter === 'Top Rated' && (r.rating || 0) < 4.4) return false;
        if (activeFilter === 'Budget Friendly' && (r.minOrderPaise || 20000) > 15000) return false;
        return true;
      })
      .sort((a, b) => {
        if (activeFilter === 'Top Rated') return (b.rating || 0) - (a.rating || 0);
        if (activeFilter === 'Fast Delivery') return (a.avgPrepMinutes || 30) - (b.avgPrepMinutes || 30);
        return (a.distanceKm || 0) - (b.distanceKm || 0);
      });
  }, [restaurants, searchQuery, selectedCuisine, activeFilter]);

  const handleOpenRestaurant = async (rest: any) => {
    try {
      const res = await request<{ restaurant: any }>(`/verticals/restaurants/${rest.id}/menu`);
      setActiveRestaurant(res.restaurant || rest);
    } catch {
      setActiveRestaurant(rest);
    }
    setFoodCart({});
    setFoodOrderSuccess(null);
  };

  const handlePlaceFoodOrder = async () => {
    if (!user) {
      onOpenAuth();
      return;
    }
    if (!activeRestaurant) return;
    const entries = Object.values(foodCart).filter((e) => e.qty > 0);
    if (entries.length === 0) return;

    setPlacingFoodOrder(true);
    try {
      const res = await request<{ success: boolean; order: any }>('/verticals/food-orders', {
        method: 'POST',
        body: JSON.stringify({
          restaurantId: activeRestaurant.id,
          items: entries.map((e) => {
            const addonExtra = e.addons.reduce((s, id) => s + (ADDON_OPTIONS.find((a) => a.id === id)?.pricePaise || 0), 0);
            const portionMult = e.portion === 'Full' ? 1.4 : 1;
            return {
              menuItemId: e.item.id,
              quantity: e.qty,
              unitPricePaise: Math.round(e.item.pricePaise * portionMult) + addonExtra,
              portion: e.portion,
              addons: e.addons,
            };
          }),
          scheduledFor: scheduledFor || null,
          paymentMethod: 'UPI',
          orderType: 'RESTAURANT_ORDER',
        }),
      });
      setFoodOrderSuccess(
        `Restaurant Order ${res.order?.orderNumber || ''} confirmed! Prep time: ${activeRestaurant.avgPrepMinutes || 25} mins.`
      );
      if (res.order) setMyFoodOrders((prev) => [res.order, ...prev]);
      setFoodCart({});
    } catch (err: any) {
      alert(err.message || 'Could not place restaurant order');
    } finally {
      setPlacingFoodOrder(false);
    }
  };

  const cartTotalPaise = Object.values(foodCart).reduce((sum, e) => {
    const addonExtra = e.addons.reduce((s, id) => s + (ADDON_OPTIONS.find((a) => a.id === id)?.pricePaise || 0), 0);
    const portionMult = e.portion === 'Full' ? 1.4 : 1;
    return sum + (Math.round(e.item.pricePaise * portionMult) + addonExtra) * e.qty;
  }, 0);

  return (
    <section
      id="food-dining-section"
      aria-label="Food & Dining"
      className={`${fullPage ? 'max-w-[1400px] mx-auto px-4 sm:px-6 py-6 sm:py-8' : 'pt-4 border-t border-slate-200/80'} space-y-6`}
    >
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-orange-500 text-white flex items-center justify-center shadow-xs shrink-0">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Food &amp; Dining
              </h2>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 border border-orange-200">
                Separate Restaurant Checkout
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Discover restaurants, cafes and local food favourites near you.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {fullPage && (
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search restaurants, dishes, cuisines..."
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs w-64 focus:outline-none focus:border-orange-400"
            />
          )}
          {!fullPage && onOpenFullFoodPage && (
            <button
              type="button"
              onClick={onOpenFullFoodPage}
              className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition"
            >
              <span>Explore Food &amp; Dining</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Cuisines and Dishes Discovery + Veg Mode + 48-Category Dark Overlay Trigger */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="text-xs font-black uppercase tracking-wider text-slate-500">
              Cuisines and Dishes ({visibleCategories.length})
            </span>
            <button
              type="button"
              onClick={() => setVegMode((v) => !v)}
              className={`px-3 py-1 rounded-full text-[11px] font-black border transition cursor-pointer inline-flex items-center gap-1.5 ${
                vegMode
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
              }`}
              aria-pressed={vegMode}
            >
              <Leaf className="w-3 h-3" />
              <span>VEG MODE {vegMode ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {selectedCategory && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory(null);
                  setSelectedCuisine('ALL');
                  setCategoryItems([]);
                }}
                className="text-xs font-bold text-orange-700 hover:underline cursor-pointer"
              >
                Clear ({selectedCategory.name})
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsCategorySheetOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-black cursor-pointer transition"
            >
              View All {foodCategories.length || 48} Cuisines &amp; Dishes
            </button>
          </div>
        </div>

        {/* Quick 12-item preview strip */}
        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12 gap-2.5">
          {visibleCategories.slice(0, 12).map((c) => {
            const active = selectedCategory?.id === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handleSelectFoodCategory(c)}
                className={`group flex flex-col items-center text-center p-1.5 rounded-2xl border transition cursor-pointer ${
                  active
                    ? 'bg-orange-50 border-orange-500 ring-2 ring-orange-300/60'
                    : 'bg-white border-slate-200/80 hover:border-orange-300'
                }`}
              >
                <div className="w-full aspect-square rounded-full overflow-hidden bg-zinc-900">
                  <img
                    src={resolveFoodCatImg(c.imageUrl, c.slug)}
                    alt={c.name}
                    loading="lazy"
                    onError={(e) => { (e.target as HTMLImageElement).src = '/category-images/snacks-munchies.webp'; }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
                <span className="mt-1.5 text-[10px] sm:text-[11px] font-bold text-slate-800 line-clamp-1">
                  {c.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Food Category Dish Listing */}
      {selectedCategory && (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src={resolveFoodCatImg(selectedCategory.imageUrl, selectedCategory.slug)}
                alt={selectedCategory.name}
                onError={(e) => { (e.target as HTMLImageElement).src = '/category-images/snacks-munchies.webp'; }}
                className="w-11 h-11 rounded-full object-cover bg-zinc-900"
              />
              <div>
                <h3 className="text-base font-black text-slate-900">{selectedCategory.name} in Indore</h3>
                <p className="text-xs text-slate-500">
                  {loadingCategoryItems ? 'Loading live restaurant dishes...' : `${categoryItems.length} dish${categoryItems.length === 1 ? '' : 'es'} from open Indore restaurants`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory(null);
                setSelectedCuisine('ALL');
                setCategoryItems([]);
              }}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {loadingCategoryItems ? (
            <div className="py-6 text-center text-xs text-slate-500">Loading available dishes...</div>
          ) : categoryItems.length === 0 ? (
            <div className="py-8 text-center space-y-2 bg-slate-50 rounded-2xl border border-slate-200/70">
              <p className="text-sm font-black text-slate-800">
                No Indore restaurants currently serve {selectedCategory.name}{vegMode ? ' in Veg Mode' : ''}.
              </p>
              <p className="text-xs text-slate-500">
                Try another dish category or explore nearby open restaurants below.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {categoryItems.map((dish) => (
                <div
                  key={dish.id}
                  className="rounded-2xl border border-slate-200 p-3.5 flex items-center justify-between gap-3 bg-slate-50/70"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`w-2.5 h-2.5 rounded-xs border ${
                          dish.isVeg ? 'border-emerald-600 bg-emerald-600' : 'border-red-600 bg-red-600'
                        }`}
                      />
                      <span className="text-sm font-black text-slate-900 truncate">{dish.name}</span>
                    </div>
                    <p className="text-[11px] font-semibold text-slate-600 truncate">
                      {dish.storeName} • {dish.prepMinutes || 20} min • ★ {Number(dish.rating || 4.5).toFixed(1)}
                    </p>
                    <p className="text-xs font-black text-emerald-700">{formatPaise(dish.pricePaise)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const rest = restaurants.find((r) => r.id === dish.restaurantId);
                      if (rest) handleOpenRestaurant(rest);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-black shrink-0 cursor-pointer"
                  >
                    Order
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Dark Charcoal "Cuisines and dishes" Bottom Sheet Overlay */}
      {isCategorySheetOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex flex-col justify-end items-center animate-in fade-in duration-200"
          onClick={() => setIsCategorySheetOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Cuisines and dishes"
        >
          {/* Floating circular X close button above the dark panel */}
          <button
            type="button"
            onClick={() => setIsCategorySheetOpen(false)}
            aria-label="Close cuisines and dishes"
            className="mb-3 w-11 h-11 rounded-full bg-zinc-800/95 hover:bg-zinc-700 text-white border border-zinc-600 flex items-center justify-center shadow-lg cursor-pointer transition"
          >
            <X className="w-5 h-5" />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[80vh] bg-[#161618] text-white rounded-t-3xl border-t border-zinc-800 flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="px-5 pt-5 pb-3 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80">
              <h3 className="text-lg font-black tracking-tight text-white">Cuisines and dishes</h3>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search 48 dishes..."
                  className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white placeholder:text-zinc-400 focus:outline-none focus:border-orange-400"
                />
                <button
                  type="button"
                  onClick={() => setVegMode((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black border cursor-pointer ${
                    vegMode ? 'bg-emerald-600 text-white border-emerald-500' : 'bg-zinc-900 text-zinc-300 border-zinc-700'
                  }`}
                >
                  VEG
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-4 sm:grid-cols-6 gap-x-3 gap-y-5">
              {visibleCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectFoodCategory(cat)}
                  className="group flex flex-col items-center text-center cursor-pointer focus:outline-none"
                >
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden bg-zinc-800 ring-1 ring-zinc-700/70 group-hover:ring-orange-400 transition">
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <span className="mt-2 text-[11px] sm:text-xs font-semibold text-zinc-100 leading-tight line-clamp-2">
                    {cat.name}
                  </span>
                </button>
              ))}
              {visibleCategories.length === 0 && (
                <div className="col-span-full py-10 text-center text-xs text-zinc-400">
                  No matching cuisines or dishes found.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Restaurant Filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1 shrink-0">
          <Filter className="w-3.5 h-3.5" /> Filters:
        </span>
        {['Nearby', 'Pure Veg', 'Jain Food', 'Fast Delivery', 'Top Rated', 'Budget Friendly', 'Offers'].map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setActiveFilter(f)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
              activeFilter === f
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:border-orange-300'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Active Restaurant Orders Strip */}
      {myFoodOrders.length > 0 && (
        <div className="bg-orange-50/80 border border-orange-200 rounded-2xl p-3.5 space-y-2">
          <div className="text-xs font-black text-orange-950 flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-orange-600" /> Your Restaurant Orders ({myFoodOrders.length})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {myFoodOrders.slice(0, 3).map((fo) => (
              <div key={fo.id} className="bg-white rounded-xl p-2.5 border border-orange-100 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 truncate">{fo.orderNumber}</p>
                  <p className="text-[11px] text-slate-500">
                    {formatPaise(fo.totalPaise)} • {fo.status}
                    {fo.scheduledFor ? ` • ${fo.scheduledFor}` : ''}
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-lg bg-orange-100 text-orange-900 font-bold text-[10px] shrink-0">
                  RESTAURANT
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Restaurant Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 rounded-3xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : filteredRestaurants.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-2">
          <UtensilsCrossed className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="font-black text-slate-800 text-sm">No Indore restaurants match this filter</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCuisine('ALL');
              setActiveFilter('Nearby');
              setSearchQuery('');
            }}
            className="px-4 py-1.5 rounded-xl bg-orange-500 text-white text-xs font-bold cursor-pointer"
          >
            Reset Food Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRestaurants.map((rest) => {
            const isDemo = String(rest.storeId || '').startsWith('mv-store-rest');
            const coverImg =
              rest.coverImageUrl ||
              (rest.id?.includes('1')
                ? `${R2_FOOD_BASE}/food-delivery-restaurants-031-dal-bafla-thali-edition-31.webp`
                : `${R2_FOOD_BASE}/food-delivery-restaurants-016-paneer-butter-masala.webp`);
            return (
              <div
                key={rest.id}
                onClick={() => handleOpenRestaurant(rest)}
                className="bg-white rounded-3xl border border-slate-200 hover:border-orange-400 overflow-hidden shadow-xs hover:shadow-md transition cursor-pointer flex flex-col justify-between"
              >
                <div className="relative h-40 bg-slate-100 overflow-hidden">
                  <img src={coverImg} alt={rest.store?.name} loading="lazy" className="w-full h-full object-cover" />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white shadow-xs">
                      OPEN NOW
                    </span>
                    {isDemo && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-900/85 text-amber-300 shadow-xs">
                        DEMO LISTING
                      </span>
                    )}
                  </div>
                  <div className="absolute bottom-2.5 right-2.5 bg-white/95 backdrop-blur-xs px-2.5 py-1 rounded-xl text-[11px] font-black text-slate-900 flex items-center gap-1 shadow-xs">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{rest.rating}</span>
                    <span className="text-slate-400 font-medium">(120+)</span>
                  </div>
                </div>

                <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-black text-slate-900 text-base leading-snug">{rest.store?.name}</h3>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{rest.cuisineTypes}</p>

                    <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[11px] font-bold">
                      <span className="text-slate-700 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-orange-600" />
                        {rest.avgPrepMinutes || 25} min prep • {(rest.avgPrepMinutes || 25) + 10} min delivery
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      {rest.isPureVeg && (
                        <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-md text-[10px] font-black flex items-center gap-1">
                          <Leaf className="w-3 h-3" /> Pure Veg
                        </span>
                      )}
                      {rest.supportsJain && (
                        <span className="bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-md text-[10px] font-black">
                          Jain Verified
                        </span>
                      )}
                      <span className="text-[10px] text-slate-500 font-semibold flex items-center gap-0.5">
                        <MapPin className="w-3 h-3" /> {rest.store?.addressLine || 'Indore'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div className="text-slate-600 font-medium">
                      <span>Min {formatPaise(rest.minOrderPaise || 14900)}</span>
                      <span className="mx-1.5 text-slate-300">•</span>
                      <span>Delivery ₹25</span>
                    </div>
                    <span className="px-3 py-1.5 rounded-xl bg-orange-500 text-white font-black text-[11px] flex items-center gap-1">
                      View Menu <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Dedicated Restaurant Menu & Separate Food Checkout Modal */}
      {activeRestaurant && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setActiveRestaurant(null)}>
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-orange-50/70">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-black text-slate-900 text-base">{activeRestaurant.store?.name}</h3>
                  <span className="text-[10px] font-black uppercase bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                    Open • {activeRestaurant.openingTime}–{activeRestaurant.closingTime}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  {activeRestaurant.cuisineTypes} • {activeRestaurant.avgPrepMinutes} min prep • Separate Restaurant Cart
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveRestaurant(null)}
                aria-label="Close restaurant menu"
                className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-3">
              {!foodOrderSuccess && (
                <div className="flex items-center gap-2 pb-1">
                  <button
                    type="button"
                    onClick={() => setMenuVegOnly(!menuVegOnly)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer flex items-center gap-1 ${
                      menuVegOnly ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    <Leaf className="w-3 h-3" /> Veg Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setMenuJainOnly(!menuJainOnly)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      menuJainOnly ? 'bg-amber-500 text-slate-950 border-amber-500' : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    Jain Option
                  </button>
                </div>
              )}

              {foodOrderSuccess ? (
                <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                  <h4 className="font-black text-emerald-950">{foodOrderSuccess}</h4>
                  <p className="text-xs text-emerald-800">
                    Tracked separately under Restaurant Orders (`RESTAURANT_ORDER`). Your retail grocery cart was not modified.
                  </p>
                </div>
              ) : (
                (activeRestaurant.menuItems || [])
                  .filter((item: any) => (!menuVegOnly || item.isVeg) && (!menuJainOnly || item.isJain))
                  .map((item: any) => {
                    const entry = foodCart[item.id] || { item, qty: 0, portion: 'Regular', addons: [] };
                    return (
                      <div key={item.id} className="p-3.5 rounded-2xl border border-slate-200 space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className={`w-3 h-3 rounded-xs border flex items-center justify-center ${item.isVeg ? 'border-emerald-600' : 'border-rose-600'}`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${item.isVeg ? 'bg-emerald-600' : 'bg-rose-600'}`} />
                              </span>
                              <span className="font-bold text-slate-900 text-sm">{item.name}</span>
                              {item.isJain && (
                                <span className="text-[10px] font-black bg-amber-100 text-amber-900 px-1.5 py-0.5 rounded-md">JAIN</span>
                              )}
                            </div>
                            {item.description && <p className="text-xs text-slate-500 mt-1">{item.description}</p>}
                            <p className="text-sm font-extrabold text-slate-900 mt-1">{formatPaise(item.pricePaise)}</p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {entry.qty === 0 ? (
                              <button
                                type="button"
                                onClick={() => setFoodCart({ ...foodCart, [item.id]: { ...entry, qty: 1 } })}
                                className="px-3.5 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-black cursor-pointer"
                              >
                                + ADD
                              </button>
                            ) : (
                              <div className="flex items-center gap-2 bg-orange-500 text-white px-2.5 py-1 rounded-xl text-xs font-black">
                                <button
                                  type="button"
                                  onClick={() => setFoodCart({ ...foodCart, [item.id]: { ...entry, qty: Math.max(0, entry.qty - 1) } })}
                                  className="cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span>{entry.qty}</span>
                                <button
                                  type="button"
                                  onClick={() => setFoodCart({ ...foodCart, [item.id]: { ...entry, qty: entry.qty + 1 } })}
                                  className="cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {entry.qty > 0 && (
                          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-3 text-[11px]">
                            <div className="flex items-center gap-1">
                              <span className="font-bold text-slate-500">Portion:</span>
                              {['Regular', 'Full'].map((p) => (
                                <button
                                  key={p}
                                  type="button"
                                  onClick={() => setFoodCart({ ...foodCart, [item.id]: { ...entry, portion: p } })}
                                  className={`px-2 py-0.5 rounded-md font-bold border cursor-pointer ${
                                    entry.portion === p ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'
                                  }`}
                                >
                                  {p}
                                </button>
                              ))}
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              {ADDON_OPTIONS.map((ad) => {
                                const checked = entry.addons.includes(ad.id);
                                return (
                                  <label key={ad.id} className="inline-flex items-center gap-1 cursor-pointer text-slate-600 font-medium">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => {
                                        const nextAddons = checked
                                          ? entry.addons.filter((x) => x !== ad.id)
                                          : [...entry.addons, ad.id];
                                        setFoodCart({ ...foodCart, [item.id]: { ...entry, addons: nextAddons } });
                                      }}
                                    />
                                    <span>{ad.label} {ad.pricePaise > 0 ? `+${formatPaise(ad.pricePaise)}` : ''}</span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
              )}
            </div>

            {!foodOrderSuccess && cartTotalPaise > 0 && (
              <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-slate-600">Schedule:</span>
                  <input
                    type="text"
                    placeholder="Now or e.g. 8:30 PM"
                    value={scheduledFor}
                    onChange={(e) => setScheduledFor(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-300 text-xs bg-white"
                  />
                </div>
                <button
                  type="button"
                  disabled={placingFoodOrder}
                  onClick={handlePlaceFoodOrder}
                  className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-black text-xs flex items-center gap-2 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{placingFoodOrder ? 'Placing...' : `Place Restaurant Order • ${formatPaise(cartTotalPaise)}`}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
