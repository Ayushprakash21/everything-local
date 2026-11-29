import React, { useEffect, useState } from 'react';
import { request, formatPaise } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { ProductCard } from '../../components/ProductCard';
import { ProductDetailModal } from '../../components/ProductDetailModal';
import {
  Shirt,
  Home,
  Cpu,
  Milk,
  Sparkles,
  UtensilsCrossed,
  Flame,
  Wrench,
  Clock,
  Star,
  Calendar,
  Pause,
  Play,
  Plus,
  Minus,
  X,
  CheckCircle2,
  ArrowRight,
  Leaf,
  ShoppingBag
} from 'lucide-react';

interface MultiVerticalProps {
  lat?: number;
  lng?: number;
  onAddToCart: (storeId: string, productId: string) => void;
  onSelectCategorySlug: (slug: string) => void;
  onOpenServices: () => void;
  onOpenAuth: () => void;
}

export const MultiVerticalDiscoverySections: React.FC<MultiVerticalProps> = ({
  lat,
  lng,
  onAddToCart,
  onSelectCategorySlug,
  onOpenServices,
  onOpenAuth
}) => {
  const { user } = useAuth();
  const [categories, setCategories] = useState<any[]>([]);
  const [sections, setSections] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Food vertical state
  const [vegOnly, setVegOnly] = useState(false);
  const [jainOnly, setJainOnly] = useState(false);
  const [activeRestaurant, setActiveRestaurant] = useState<any>(null);
  const [foodCart, setFoodCart] = useState<Record<string, { item: any; qty: number }>>({});
  const [scheduledFor, setScheduledFor] = useState('');
  const [foodOrderSuccess, setFoodOrderSuccess] = useState<string | null>(null);
  const [placingFoodOrder, setPlacingFoodOrder] = useState(false);

  // Dairy subscription state
  const [subModalProduct, setSubModalProduct] = useState<any>(null);
  const [subFrequency, setSubFrequency] = useState<'DAILY' | 'ALTERNATE_DAY'>('DAILY');
  const [subSlot, setSubSlot] = useState<'MORNING' | 'EVENING'>('MORNING');
  const [subQty, setSubQty] = useState(1);
  const [mySubscriptions, setMySubscriptions] = useState<any[]>([]);
  const [subSaving, setSubSaving] = useState(false);

  // Fashion filter & selected product modal
  const [fashionFilter, setFashionFilter] = useState<string>('ALL');
  const [poojaFilter, setPoojaFilter] = useState<string>('ALL');
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [myFoodOrders, setMyFoodOrders] = useState<any[]>([]);
  const [menuVegOnly, setMenuVegOnly] = useState(false);
  const [menuJainOnly, setMenuJainOnly] = useState(false);

  useEffect(() => {
    let mounted = true;
    const loadData = async () => {
      try {
        const qs = lat && lng ? `?lat=${lat}&lng=${lng}` : '';
        const [catRes, discRes] = await Promise.all([
          request<{ categories: any[] }>('/verticals/categories'),
          request<{ sections: any }>(`/verticals/discover${qs}`)
        ]);
        if (!mounted) return;
        setCategories(catRes.categories || []);
        setSections(discRes.sections || null);
      } catch (err) {
        console.warn('Failed to load multi-vertical discovery:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadData();
    return () => { mounted = false; };
  }, [lat, lng]);

  useEffect(() => {
    if (!user) return;
    request<{ subscriptions: any[] }>('/verticals/dairy/subscriptions')
      .then((res) => setMySubscriptions(res.subscriptions || []))
      .catch(() => {});
    request<{ orders: any[] }>('/verticals/food-orders')
      .then((res) => setMyFoodOrders(res.orders || []))
      .catch(() => {});
  }, [user]);

  const handleOpenRestaurant = async (rest: any) => {
    try {
      const res = await request<{ restaurant: any }>(`/verticals/restaurants/${rest.id}/menu`);
      setActiveRestaurant(res.restaurant || rest);
      setFoodCart({});
      setFoodOrderSuccess(null);
    } catch {
      setActiveRestaurant(rest);
    }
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
          items: entries.map((e) => ({
            menuItemId: e.item.id,
            quantity: e.qty,
            unitPricePaise: e.item.pricePaise
          })),
          scheduledFor: scheduledFor || null,
          paymentMethod: 'UPI'
        })
      });
      setFoodOrderSuccess(`Food Order ${res.order?.orderNumber || ''} placed! Estimated prep: ${activeRestaurant.avgPrepMinutes || 25} mins.`);
      if (res.order) {
        setMyFoodOrders((prev) => [res.order, ...prev]);
      }
      setFoodCart({});
    } catch (err: any) {
      alert(err.message || 'Could not place food order');
    } finally {
      setPlacingFoodOrder(false);
    }
  };

  const handleCreateDairySubscription = async () => {
    if (!user) {
      onOpenAuth();
      return;
    }
    if (!subModalProduct) return;
    setSubSaving(true);
    try {
      const res = await request<{ subscription: any }>('/verticals/dairy/subscriptions', {
        method: 'POST',
        body: JSON.stringify({
          storeId: subModalProduct.storeId,
          productId: subModalProduct.id,
          productName: subModalProduct.name,
          unitLabel: subModalProduct.packageSize || '1 Litre',
          quantityPerDelivery: subQty,
          pricePerUnitPaise: subModalProduct.pricePaise,
          frequency: subFrequency,
          slot: subSlot
        })
      });
      setMySubscriptions((prev) => [res.subscription, ...prev]);
      setSubModalProduct(null);
    } catch (err: any) {
      alert(err.message || 'Failed to start subscription');
    } finally {
      setSubSaving(false);
    }
  };

  const handleToggleSubStatus = async (sub: any) => {
    const nextStatus = sub.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    try {
      const res = await request<{ subscription: any }>(`/verticals/dairy/subscriptions/${sub.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus })
      });
      setMySubscriptions((prev) => prev.map((s) => (s.id === sub.id ? res.subscription : s)));
    } catch {}
  };

  if (loading || !sections) return null;

  const fashionItems = (sections.fashion || []).filter((p: any) => {
    if (fashionFilter === 'ALL') return true;
    const text = `${p.name} ${p.attributesJson || ''}`.toLowerCase();
    return text.includes(fashionFilter.toLowerCase());
  });

  const filteredRestaurants = (sections.restaurants || []).filter((r: any) => {
    if (vegOnly && !r.isPureVeg) return false;
    if (jainOnly && !r.supportsJain) return false;
    return true;
  });

  return (
    <div className="space-y-10 mt-8">
      {/* 1. Centralized 15-Vertical Quick Strip */}
      {categories.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900">Indore Marketplace Verticals</h3>
              <p className="text-xs text-slate-500">15 hyperlocal verticals curated for Indore</p>
            </div>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
            {categories.map((cat: any) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  if (cat.slug === 'home-services') onOpenServices();
                  else onSelectCategorySlug(cat.slug);
                }}
                className="shrink-0 px-3.5 py-2 rounded-xl bg-white hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-xs font-bold text-slate-800 shadow-2xs transition cursor-pointer whitespace-nowrap"
              >
                {cat.name}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 2. Restaurants Near You (Food Delivery Vertical) */}
      {sections.restaurants && sections.restaurants.length > 0 && (
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-orange-100 text-orange-700 flex items-center justify-center">
                <UtensilsCrossed className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900">Restaurants Near You</h3>
                <p className="text-xs text-slate-500">Fresh Indore kitchens, Pure Veg &amp; Jain specials</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setVegOnly(!vegOnly)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1 ${
                  vegOnly ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                <Leaf className="w-3.5 h-3.5" />
                <span>Pure Veg</span>
              </button>
              <button
                type="button"
                onClick={() => setJainOnly(!jainOnly)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  jainOnly ? 'bg-amber-500 text-slate-950 border-amber-500' : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                Jain Food
              </button>
            </div>
          </div>

          {myFoodOrders.length > 0 && (
            <div className="mb-4 bg-orange-50/80 border border-orange-200 rounded-2xl p-3.5 space-y-2">
              <div className="text-xs font-black text-orange-950 flex items-center gap-1.5">
                <UtensilsCrossed className="w-3.5 h-3.5" /> Your Restaurant Orders ({myFoodOrders.length})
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
                    <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900 font-bold text-[10px] shrink-0">
                      FOOD
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRestaurants.map((rest: any) => (
              <div
                key={rest.id}
                onClick={() => handleOpenRestaurant(rest)}
                className="bg-white rounded-2xl border border-slate-200 hover:border-amber-400 p-4 shadow-xs hover:shadow-md transition cursor-pointer flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-black text-slate-900 text-sm">{rest.store?.name}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">{rest.cuisineTypes}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-lg text-[11px] font-black shrink-0">
                      <Star className="w-3 h-3 fill-emerald-600 text-emerald-600" />
                      {rest.rating}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-2.5 text-[11px] font-bold">
                    <span className="text-slate-600 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-amber-600" />
                      {rest.avgPrepMinutes} min prep
                    </span>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-600">{rest.openingTime}–{rest.closingTime}</span>
                    {rest.isPureVeg && (
                      <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md text-[10px]">PURE VEG</span>
                    )}
                    {rest.supportsJain && (
                      <span className="bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md text-[10px]">JAIN MENU</span>
                    )}
                  </div>
                </div>
                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">Min order {formatPaise(rest.minOrderPaise)}</span>
                  <span className="font-black text-forest-800 flex items-center gap-1">
                    View Menu <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. Local Dairy & Subscriptions */}
      {sections.dairy && sections.dairy.length > 0 && (
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
                <Milk className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900">Local Dairy &amp; Milk Subscriptions</h3>
                <p className="text-xs text-slate-500">Morning &amp; evening farm-fresh delivery slots in Indore</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSelectCategorySlug('local-dairy')}
              className="text-xs font-black text-forest-800 hover:underline cursor-pointer flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {mySubscriptions.length > 0 && (
            <div className="mb-4 bg-sky-50/80 border border-sky-200 rounded-2xl p-3.5 space-y-2">
              <div className="text-xs font-black text-sky-900 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" /> Your Active Dairy Subscriptions ({mySubscriptions.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {mySubscriptions.map((sub) => (
                  <div key={sub.id} className="bg-white rounded-xl p-2.5 border border-sky-100 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{sub.productName}</p>
                      <p className="text-[11px] text-slate-500">
                        {sub.quantityPerDelivery} × {sub.unitLabel} • {sub.frequency} • {sub.slot}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleSubStatus(sub)}
                      className={`px-2.5 py-1 rounded-lg font-bold text-[11px] flex items-center gap-1 shrink-0 cursor-pointer ${
                        sub.status === 'ACTIVE' ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'
                      }`}
                    >
                      {sub.status === 'ACTIVE' ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      {sub.status === 'ACTIVE' ? 'Pause' : 'Resume'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="product-grid-responsive">
            {sections.dairy.map((p: any) => (
              <div key={p.id} className="flex flex-col gap-1.5">
                <ProductCard
                  product={p}
                  storeName={p.store?.name}
                  onAddToCart={() => onAddToCart(p.storeId, p.id)}
                  onSelectProduct={setSelectedProduct}
                />
                <button
                  type="button"
                  onClick={() => setSubModalProduct(p)}
                  className="w-full py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer transition"
                >
                  <Calendar className="w-3 h-3" /> Subscribe Daily / Alt-Day
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. Fashion for Everyone */}
      {sections.fashion && sections.fashion.length > 0 && (
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-pink-100 text-pink-700 flex items-center justify-center">
                <Shirt className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900">Fashion for Everyone</h3>
                <p className="text-xs text-slate-500">Men, Women, Kids, Baby, Ethnic, Footwear &amp; Accessories</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {['ALL', 'Men', 'Women', 'Kids', 'Baby', 'Sneakers', 'Belt'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFashionFilter(tab)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border cursor-pointer whitespace-nowrap ${
                    fashionFilter === tab ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {tab === 'ALL' ? 'All' : tab}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onSelectCategorySlug('fashion-clothing')}
                className="text-xs font-black text-forest-800 hover:underline cursor-pointer ml-1 whitespace-nowrap"
              >
                View All →
              </button>
            </div>
          </div>
          <div className="product-grid-responsive">
            {fashionItems.map((p: any) => (
              <ProductCard key={p.id} product={p} storeName={p.store?.name} onAddToCart={() => onAddToCart(p.storeId, p.id)} onSelectProduct={setSelectedProduct} />
            ))}
          </div>
        </section>
      )}

      {/* 5. Famous Indore Sweets & Mithai */}
      {sections.sweets && sections.sweets.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900">Famous Indore Sweets &amp; Mithai</h3>
                <p className="text-xs text-slate-500">Weight-based packs (250g/500g/1kg), festival gift boxes &amp; fresh Indori namkeen</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSelectCategorySlug('sweet-shops-mithai')}
              className="text-xs font-black text-forest-800 hover:underline cursor-pointer"
            >
              View All →
            </button>
          </div>
          <div className="product-grid-responsive">
            {sections.sweets.map((p: any) => (
              <ProductCard key={p.id} product={p} storeName={p.store?.name} onAddToCart={() => onAddToCart(p.storeId, p.id)} onSelectProduct={setSelectedProduct} />
            ))}
          </div>
        </section>
      )}

      {/* 6. Electronics & Electricals Near You */}
      {sections.electronics && sections.electronics.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                <Cpu className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900">Electronics &amp; Electricals Near You</h3>
                <p className="text-xs text-slate-500">Audio, fast chargers, LED lighting &amp; hardware with warranty</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSelectCategorySlug('electronics-gadgets')}
              className="text-xs font-black text-forest-800 hover:underline cursor-pointer"
            >
              View All →
            </button>
          </div>
          <div className="product-grid-responsive">
            {sections.electronics.map((p: any) => (
              <ProductCard key={p.id} product={p} storeName={p.store?.name} onAddToCart={() => onAddToCart(p.storeId, p.id)} onSelectProduct={setSelectedProduct} />
            ))}
          </div>
        </section>
      )}

      {/* 7. Home Decor, Pooja Samagri & Home Services */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {sections.homeDecor && sections.homeDecor.length > 0 && (
          <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Home className="w-4 h-4 text-emerald-700" />
                <h3 className="text-sm sm:text-base font-black text-slate-900">Home &amp; Lifestyle</h3>
              </div>
              <button onClick={() => onSelectCategorySlug('home-decor-living')} className="text-xs font-bold text-forest-800 hover:underline cursor-pointer">
                View All →
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {sections.homeDecor.slice(0, 2).map((p: any) => (
                <ProductCard key={p.id} product={p} storeName={p.store?.name} onAddToCart={() => onAddToCart(p.storeId, p.id)} onSelectProduct={setSelectedProduct} />
              ))}
            </div>
          </div>
        )}

        {sections.pooja && sections.pooja.length > 0 && (
          <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-orange-600" />
                <h3 className="text-sm sm:text-base font-black text-slate-900">Pooja Samagri, Flowers &amp; Services</h3>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={onOpenServices} className="text-xs font-bold text-amber-700 hover:underline cursor-pointer flex items-center gap-1">
                  <Wrench className="w-3 h-3" /> Services
                </button>
                <button onClick={() => onSelectCategorySlug('pooja-samagri-spiritual')} className="text-xs font-bold text-forest-800 hover:underline cursor-pointer">
                  View All →
                </button>
              </div>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-2">
              {['ALL', 'Daily', 'Diwali', 'Navratri', 'Holi'].map((season) => (
                <button
                  key={season}
                  type="button"
                  onClick={() => setPoojaFilter(season)}
                  className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold border cursor-pointer whitespace-nowrap ${
                    poojaFilter === season ? 'bg-orange-600 text-white border-orange-600' : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  {season === 'ALL' ? 'All Collections' : season}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              {(poojaFilter === 'ALL'
                ? sections.pooja
                : sections.pooja.filter((p: any) => `${p.name} ${p.description || ''} ${p.attributesJson || ''}`.toLowerCase().includes(poojaFilter.toLowerCase()))
              )
                .slice(0, 2)
                .map((p: any) => (
                  <ProductCard key={p.id} product={p} storeName={p.store?.name} onAddToCart={() => onAddToCart(p.storeId, p.id)} onSelectProduct={setSelectedProduct} />
                ))}
            </div>
          </div>
        )}
      </section>

      {/* Restaurant Menu & Food Order Modal */}
      {activeRestaurant && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-black text-slate-900 text-base">{activeRestaurant.store?.name}</h3>
                <p className="text-xs text-slate-500">
                  {activeRestaurant.cuisineTypes} • {activeRestaurant.avgPrepMinutes} min prep • {activeRestaurant.openingTime}–{activeRestaurant.closingTime}
                </p>
              </div>
              <button onClick={() => setActiveRestaurant(null)} className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center cursor-pointer">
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
                  <p className="text-xs text-emerald-800">Tracked separately under Restaurant Orders.</p>
                </div>
              ) : (
                (activeRestaurant.menuItems || [])
                  .filter((item: any) => (!menuVegOnly || item.isVeg) && (!menuJainOnly || item.isJain))
                  .map((item: any) => {
                  const qty = foodCart[item.id]?.qty || 0;
                  return (
                    <div key={item.id} className="p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between gap-3">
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
                        <p className="text-sm font-extrabold text-slate-900 mt-1.5">{formatPaise(item.pricePaise)}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {qty === 0 ? (
                          <button
                            type="button"
                            onClick={() => setFoodCart({ ...foodCart, [item.id]: { item, qty: 1 } })}
                            className="px-3.5 py-1.5 rounded-xl bg-forest-900 text-white text-xs font-black cursor-pointer"
                          >
                            + ADD
                          </button>
                        ) : (
                          <div className="flex items-center gap-2 bg-forest-900 text-white px-2.5 py-1 rounded-xl text-xs font-black">
                            <button onClick={() => setFoodCart({ ...foodCart, [item.id]: { item, qty: Math.max(0, qty - 1) } })} className="cursor-pointer"><Minus className="w-3 h-3" /></button>
                            <span>{qty}</span>
                            <button onClick={() => setFoodCart({ ...foodCart, [item.id]: { item, qty: qty + 1 } })} className="cursor-pointer"><Plus className="w-3 h-3" /></button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {!foodOrderSuccess && Object.values(foodCart).some((e) => e.qty > 0) && (
              <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-slate-600">Schedule (optional):</span>
                  <input
                    type="text"
                    placeholder="e.g. Today 8:30 PM"
                    value={scheduledFor}
                    onChange={(e) => setScheduledFor(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-300 text-xs bg-white"
                  />
                </div>
                <button
                  type="button"
                  disabled={placingFoodOrder}
                  onClick={handlePlaceFoodOrder}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs flex items-center gap-2 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>
                    {placingFoodOrder
                      ? 'Placing...'
                      : `Place Food Order • ${formatPaise(
                          Object.values(foodCart).reduce((sum, e) => sum + e.item.pricePaise * e.qty, 0)
                        )}`}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Dairy Subscription Modal */}
      {subModalProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-slate-900 text-base">Start Dairy Subscription</h3>
              <button onClick={() => setSubModalProduct(null)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200 text-xs">
              <p className="font-black text-sky-950">{subModalProduct.name}</p>
              <p className="text-sky-800 mt-0.5">{formatPaise(subModalProduct.pricePaise)} per {subModalProduct.packageSize || 'unit'}</p>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Delivery Frequency</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['DAILY', 'ALTERNATE_DAY'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setSubFrequency(f)}
                      className={`py-2 rounded-xl font-bold border cursor-pointer ${
                        subFrequency === f ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {f === 'DAILY' ? 'Daily' : 'Alternate Days'}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Delivery Slot</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['MORNING', 'EVENING'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSubSlot(s)}
                      className={`py-2 rounded-xl font-bold border cursor-pointer ${
                        subSlot === s ? 'bg-amber-500 text-slate-950 border-amber-500' : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {s === 'MORNING' ? 'Morning (6–8 AM)' : 'Evening (5–7 PM)'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700">Quantity per delivery</span>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setSubQty(Math.max(1, subQty - 1))} className="w-7 h-7 rounded-lg bg-slate-100 font-bold cursor-pointer">-</button>
                  <span className="font-black text-sm w-6 text-center">{subQty}</span>
                  <button type="button" onClick={() => setSubQty(subQty + 1)} className="w-7 h-7 rounded-lg bg-slate-100 font-bold cursor-pointer">+</button>
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={subSaving}
              onClick={handleCreateDairySubscription}
              className="w-full py-2.5 rounded-xl bg-forest-900 hover:bg-forest-950 text-white font-black text-xs cursor-pointer"
            >
              {subSaving ? 'Activating...' : 'Confirm Subscription'}
            </button>
          </div>
        </div>
      )}
      {/* Product Detail Modal with Variants & Specs */}
      <ProductDetailModal
        product={selectedProduct}
        store={selectedProduct?.store}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={onAddToCart}
      />
    </div>
  );
};
