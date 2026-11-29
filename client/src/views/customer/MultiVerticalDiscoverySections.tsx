import React, { useEffect, useState } from 'react';
import { request, formatPaise } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { ProductCard } from '../../components/ProductCard';
import { ProductDetailModal } from '../../components/ProductDetailModal';
import { FoodDiningSection } from './FoodDiningSection';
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
  onOpenFood?: () => void;
  onOpenAuth: () => void;
}

export const MultiVerticalDiscoverySections: React.FC<MultiVerticalProps> = ({
  lat,
  lng,
  onAddToCart,
  onSelectCategorySlug,
  onOpenServices,
  onOpenFood,
  onOpenAuth
}) => {
  const { user } = useAuth();
  const [sections, setSections] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Dairy subscription state
  const [subModalProduct, setSubModalProduct] = useState<any>(null);
  const [subFrequency, setSubFrequency] = useState<'DAILY' | 'ALTERNATE_DAY'>('DAILY');
  const [subSlot, setSubSlot] = useState<'MORNING' | 'EVENING'>('MORNING');
  const [subQty, setSubQty] = useState(1);
  const [mySubscriptions, setMySubscriptions] = useState<any[]>([]);
  const [subSaving, setSubSaving] = useState(false);

  // Fashion filter & selected product modal
  const [fashionFilter, setFashionFilter] = useState<string>('ALL');
  const [sweetsBakeryTab, setSweetsBakeryTab] = useState<string>('ALL');
  const [poojaFilter, setPoojaFilter] = useState<string>('ALL');
  const [selectedProduct, setSelectedProduct] = useState<any>(null);

  useEffect(() => {
    let mounted = true;
    const loadData = async () => {
      try {
        const qs = lat && lng ? `?lat=${lat}&lng=${lng}` : '';
        const discRes = await request<{ sections: any }>(`/verticals/discover${qs}`);
        if (!mounted) return;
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
  }, [user]);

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
      {/* 1. Dedicated Food & Dining Vertical (Separated from Retail Shopping) */}
      <FoodDiningSection
        lat={lat}
        lng={lng}
        onOpenAuth={onOpenAuth}
        onOpenFullFoodPage={onOpenFood}
      />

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

      {/* 5. Dedicated Sweet Shops & Bakeries Section */}
      {sections.sweets && sections.sweets.length > 0 && (
        <section id="sweet-shops-bakeries-section">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900">Sweet Shops &amp; Bakeries</h3>
                <p className="text-xs text-slate-500">Local mithai, Indori namkeen, cakes, pastries, ice cream &amp; festival gift hampers</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {['ALL', 'Mithai', 'Namkeen', 'Cakes & Bakery', 'Gift Hampers'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSweetsBakeryTab(tab)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border cursor-pointer whitespace-nowrap ${
                    sweetsBakeryTab === tab ? 'bg-amber-500 text-slate-950 border-amber-500' : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {tab === 'ALL' ? 'All' : tab}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onSelectCategorySlug('sweet-shops-mithai')}
                className="text-xs font-black text-forest-800 hover:underline cursor-pointer ml-1"
              >
                Mithai →
              </button>
              <button
                type="button"
                onClick={() => onSelectCategorySlug('bakery-desserts')}
                className="text-xs font-black text-forest-800 hover:underline cursor-pointer"
              >
                Bakeries →
              </button>
            </div>
          </div>
          <div className="product-grid-responsive">
            {sections.sweets
              .filter((p: any) => {
                if (sweetsBakeryTab === 'ALL') return true;
                const hay = `${p.name} ${p.description || ''} ${p.category || ''}`.toLowerCase();
                if (sweetsBakeryTab === 'Mithai') return hay.includes('katli') || hay.includes('ladoo') || hay.includes('jamun') || hay.includes('barfi') || hay.includes('mithai') || hay.includes('jalebi');
                if (sweetsBakeryTab === 'Namkeen') return hay.includes('sev') || hay.includes('namkeen') || hay.includes('mixture');
                if (sweetsBakeryTab === 'Cakes & Bakery') return hay.includes('cake') || hay.includes('pastry') || hay.includes('bread') || hay.includes('bakery') || hay.includes('ice cream');
                if (sweetsBakeryTab === 'Gift Hampers') return hay.includes('gift') || hay.includes('hamper') || hay.includes('box') || hay.includes('festival');
                return true;
              })
              .map((p: any) => (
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
