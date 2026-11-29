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

interface FoodDiningSectionProps {
  lat?: number;
  lng?: number;
  fullPage?: boolean;
  onOpenAuth: () => void;
  onOpenFullFoodPage?: () => void;
}

const R2_FOOD_BASE = 'https://everything-local-api.everything-local.workers.dev/media/public/demo-products/food-delivery-restaurants';
const R2_BAKERY_BASE = 'https://everything-local-api.everything-local.workers.dev/media/public/demo-products/bakery-desserts';

export const CUISINE_CARDS = [
  { id: 'North Indian', label: 'North Indian', img: `${R2_FOOD_BASE}/food-delivery-restaurants-016-paneer-butter-masala.webp` },
  { id: 'South Indian', label: 'South Indian', img: `${R2_FOOD_BASE}/food-delivery-restaurants-061-masala-dosa-sambar-edition-61.webp` },
  { id: 'Chinese', label: 'Chinese', img: `${R2_FOOD_BASE}/food-delivery-restaurants-002-indori-poha-jalebi-combo.webp` },
  { id: 'Italian', label: 'Italian', img: `${R2_FOOD_BASE}/food-delivery-restaurants-017-paneer-butter-masala.webp` },
  { id: 'Pizza', label: 'Pizza', img: `${R2_FOOD_BASE}/food-delivery-restaurants-018-paneer-butter-masala.webp` },
  { id: 'Burgers', label: 'Burgers', img: `${R2_FOOD_BASE}/food-delivery-restaurants-076-chole-bhature-plate-edition-76.webp` },
  { id: 'Biryani', label: 'Biryani', img: `${R2_FOOD_BASE}/food-delivery-restaurants-046-hyderabadi-veg-biryani-edition-46.webp` },
  { id: 'Street Food', label: 'Street Food', img: `${R2_FOOD_BASE}/food-delivery-restaurants-001-indori-poha-jalebi-combo.webp` },
  { id: 'Chaat', label: 'Chaat', img: `${R2_FOOD_BASE}/food-delivery-restaurants-077-chole-bhature-plate-edition-77.webp` },
  { id: 'Fast Food', label: 'Fast Food', img: `${R2_FOOD_BASE}/food-delivery-restaurants-003-indori-poha-jalebi-combo.webp` },
  { id: 'Healthy Food', label: 'Healthy Food', img: `${R2_FOOD_BASE}/food-delivery-restaurants-031-dal-bafla-thali-edition-31.webp` },
  { id: 'Pure Vegetarian', label: 'Pure Vegetarian', img: `${R2_FOOD_BASE}/food-delivery-restaurants-032-dal-bafla-thali-edition-32.webp` },
  { id: 'Jain Food', label: 'Jain Food', img: `${R2_FOOD_BASE}/food-delivery-restaurants-033-dal-bafla-thali-edition-33.webp` },
  { id: 'Non-Vegetarian', label: 'Non-Vegetarian', img: `${R2_FOOD_BASE}/food-delivery-restaurants-047-hyderabadi-veg-biryani-edition-47.webp` },
  { id: 'Cafe & Coffee', label: 'Cafe & Coffee', img: `${R2_BAKERY_BASE}/bakery-desserts-010-butter-croissants-fresh-baked.webp` },
];

const ADDON_OPTIONS = [
  { id: 'extra-butter', label: 'Extra Butter / Ghee', pricePaise: 2000 },
  { id: 'extra-cheese', label: 'Extra Cheese', pricePaise: 3000 },
  { id: 'jain-prep', label: 'Jain Prep (No Onion/Garlic)', pricePaise: 0 },
];

export const FoodDiningSection: React.FC<FoodDiningSectionProps> = ({
  lat,
  lng,
  fullPage = false,
  onOpenAuth,
  onOpenFullFoodPage,
}) => {
  const { user } = useAuth();
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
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

      {/* Cuisine Discovery Cards (15 cuisines) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black uppercase tracking-wider text-slate-500">
            Browse by Cuisine &amp; Cravings
          </span>
          {selectedCuisine !== 'ALL' && (
            <button
              type="button"
              onClick={() => setSelectedCuisine('ALL')}
              className="text-xs font-bold text-orange-700 hover:underline cursor-pointer"
            >
              Clear Cuisine ({selectedCuisine})
            </button>
          )}
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-8 lg:grid-cols-15 gap-2.5">
          {CUISINE_CARDS.map((c) => {
            const active = selectedCuisine === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCuisine(active ? 'ALL' : c.id)}
                className={`group flex flex-col items-center text-center p-1.5 rounded-2xl border transition cursor-pointer ${
                  active
                    ? 'bg-orange-50 border-orange-500 ring-2 ring-orange-300/60'
                    : 'bg-white border-slate-200/80 hover:border-orange-300'
                }`}
              >
                <div className="w-full aspect-square rounded-xl overflow-hidden bg-slate-100">
                  <img
                    src={c.img}
                    alt={c.label}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
                <span className="mt-1.5 text-[10px] sm:text-[11px] font-bold text-slate-800 line-clamp-1">
                  {c.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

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
