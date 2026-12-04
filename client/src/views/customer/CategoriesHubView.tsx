import React, { useState, useEffect, useMemo } from 'react';
import { Product, ProductCategory } from '../../types';
import { request } from '../../api/client';
import { ProductCard } from '../../components/ProductCard';
import { ProductDetailModal } from '../../components/ProductDetailModal';
import { useCart } from '../../context/CartContext';
import { Search, ArrowLeft, LayoutGrid, Package, X } from 'lucide-react';

interface CategoriesHubViewProps {
  onBack: () => void;
  initialCategorySlug?: string;
}

const GROCERY_KEYWORDS = ['grocery', 'staple', 'fruit', 'veg', 'atta', 'rice', 'dal', 'oil', 'ghee', 'masala', 'dairy', 'bakery', 'bread', 'egg', 'dry fruit', 'cereal', 'meat', 'fish', 'kitchen', 'fresh produce'];
const SNACK_KEYWORDS = ['snack', 'biscuit', 'sweet', 'chocolate', 'drink', 'juice', 'tea', 'coffee', 'beverage', 'instant', 'sauce', 'spread', 'ice cream', 'paan'];

function classifyGroup(name: string): 'Grocery & Kitchen' | 'Snacks & Drinks' | 'Household, Care & More' {
  const lower = name.toLowerCase();
  if (GROCERY_KEYWORDS.some((k) => lower.includes(k))) return 'Grocery & Kitchen';
  if (SNACK_KEYWORDS.some((k) => lower.includes(k))) return 'Snacks & Drinks';
  return 'Household, Care & More';
}

export const CategoriesHubView: React.FC<CategoriesHubViewProps> = ({ onBack, initialCategorySlug }) => {
  const { addItem } = useCart();
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(initialCategorySlug || null);
  const [catSearch, setCatSearch] = useState('');
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc'>('default');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [catRes, prodRes] = await Promise.all([
          request<{ categories: ProductCategory[] }>('/categories').catch(() => ({ categories: [] })),
          request<{ products: Product[] }>('/customer/products?limit=120').catch(() => ({ products: [] })),
        ]);
        if (cancelled) return;
        setCategories(catRes.categories || []);
        setProducts(prodRes.products || []);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const countsByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      if (p.categoryId) map.set(p.categoryId, (map.get(p.categoryId) || 0) + 1);
      if (p.category) {
        const k = p.category.toLowerCase();
        map.set(k, (map.get(k) || 0) + 1);
      }
    }
    return map;
  }, [products]);

  const grouped = useMemo(() => {
    const filtered = categories.filter((c) =>
      !catSearch.trim() || c.name.toLowerCase().includes(catSearch.trim().toLowerCase())
    );
    const groups: Record<string, ProductCategory[]> = {
      'Grocery & Kitchen': [],
      'Snacks & Drinks': [],
      'Household, Care & More': [],
    };
    for (const c of filtered) {
      groups[classifyGroup(c.name)].push(c);
    }
    return groups;
  }, [categories, catSearch]);

  const activeCategory = useMemo(
    () => categories.find((c) => c.slug === selectedSlug || c.id === selectedSlug) || null,
    [categories, selectedSlug]
  );

  const categoryProducts = useMemo(() => {
    if (!activeCategory) return [];
    let list = products.filter(
      (p) =>
        p.categoryId === activeCategory.id ||
        (p.category && p.category.toLowerCase() === activeCategory.name.toLowerCase())
    );
    if (onlyInStock) {
      list = list.filter((p) => p.isAvailable && p.stock > 0);
    }
    if (sortBy === 'price_asc') list = [...list].sort((a, b) => a.pricePaise - b.pricePaise);
    if (sortBy === 'price_desc') list = [...list].sort((a, b) => b.pricePaise - a.pricePaise);
    return list;
  }, [activeCategory, products, onlyInStock, sortBy]);

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-5 pb-24 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => (selectedSlug ? setSelectedSlug(null) : onBack())}
            className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700"
            aria-label="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight">
              {activeCategory ? activeCategory.name : 'All Categories'}
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              {activeCategory
                ? `${categoryProducts.length} available items from neighbourhood stores`
                : `${categories.length} aisles across EveryBazar Indore`}
            </p>
          </div>
        </div>
      </div>

      {!activeCategory ? (
        <>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={catSearch}
              onChange={(e) => setCatSearch(e.target.value)}
              placeholder="Search categories (e.g., Dairy, Vegetables, Snacks)..."
              className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-white border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-forest-700"
            />
            {catSearch && (
              <button
                onClick={() => setCatSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="h-28 rounded-2xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="space-y-6">
              {Object.entries(grouped).map(([groupTitle, items]) =>
                items.length === 0 ? null : (
                  <section key={groupTitle} className="space-y-3">
                    <h2 className="text-sm sm:text-base font-black text-slate-900">{groupTitle}</h2>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5 sm:gap-3.5">
                      {items.map((cat) => {
                        const count = countsByCategory.get(cat.id) ?? countsByCategory.get(cat.name.toLowerCase()) ?? 0;
                        return (
                          <button
                            key={cat.id}
                            onClick={() => setSelectedSlug(cat.slug)}
                            className="bg-white hover:bg-emerald-50/40 border border-slate-200 hover:border-forest-600 rounded-2xl p-2.5 flex flex-col items-center text-center gap-2 transition shadow-2xs"
                          >
                            <div className="w-full aspect-square rounded-xl bg-slate-50 flex items-center justify-center overflow-hidden p-1.5">
                              {cat.imageUrl ? (
                                <img
                                  src={cat.imageUrl}
                                  alt={cat.name}
                                  className="w-full h-full object-contain"
                                  onError={(e) => { (e.target as HTMLImageElement).src = '/brand/product-placeholder.svg'; }}
                                />
                              ) : (
                                <LayoutGrid className="w-6 h-6 text-forest-700" />
                              )}
                            </div>
                            <div className="w-full">
                              <div className="text-[11px] sm:text-xs font-bold text-slate-900 line-clamp-2 leading-tight">
                                {cat.name}
                              </div>
                              {count > 0 && (
                                <div className="text-[10px] font-semibold text-forest-700 mt-0.5">{count} items</div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )
              )}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-2xl border border-slate-200">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setOnlyInStock(!onlyInStock)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                  onlyInStock
                    ? 'bg-forest-800 text-white border-forest-800'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                In Stock Only
              </button>
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50 text-slate-700"
            >
              <option value="default">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>

          {categoryProducts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-2">
              <Package className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-sm font-black text-slate-800">No products in this aisle right now</div>
              <p className="text-xs text-slate-500">Try another category or reset your stock filter.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
              {categoryProducts.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  storeName={p.store?.name}
                  onAddToCart={(sid, pid) => addItem(sid, pid, 1)}
                  onSelectProduct={(prod) => setSelectedProduct(prod)}
                />
              ))}
            </div>
          )}
        </>
      )}

      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          isOpen={!!selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </div>
  );
};
