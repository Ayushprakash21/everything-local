import React, { useState, useEffect, useCallback, useRef } from 'react';
import { request, formatPaise } from '../../api/client';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useLocation } from '../../context/LocationContext';
import {
  ArrowLeft,
  Camera,
  Upload,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Plus,
  ShoppingCart,
  Store as StoreIcon,
  RotateCw,
  RefreshCw,
  Check,
  X,
  Wallet,
  Clock,
  ShieldCheck,
  TrendingDown,
  Layers,
  Award,
  Loader2,
  ChevronRight,
  Image as ImageIcon,
} from 'lucide-react';

interface SmartGroceryListViewProps {
  onBack: () => void;
  openAuth: () => void;
  initialMode?: 'upload' | 'camera' | 'pdf' | 'saved';
}

interface SmartListSummary {
  id: string;
  title: string;
  status: string;
  monthlyBudgetPaise?: number | null;
  totalEstimatedPaise?: number;
  estimatedSavingsPaise?: number;
  itemCount?: number;
  createdAt: string;
}

interface SmartListItem {
  id: string;
  rawText: string;
  productName: string;
  brand?: string | null;
  quantity: number;
  unit: string;
  packSize?: string | null;
  writtenPricePaise?: number | null;
  notes?: string | null;
  ocrConfidence: number;
  matchConfidence: number;
  isAmbiguous: boolean | number;
  isEssential: boolean | number;
  isApproved: boolean | number;
  selectedProductId?: string | null;
  selectedStoreId?: string | null;
  substitutionStatus?: string;
}

interface MerchantQuote {
  productId: string;
  storeId: string;
  storeName: string;
  locality: string;
  productName: string;
  brand?: string;
  imageUrl?: string | null;
  pricePaise: number;
  mrpPaise?: number | null;
  discountPct: number;
  stock: number;
  unitPricePaisePer100: number;
  etaMinutes: number;
  distanceKm: number;
  verifiedAt: string;
}

interface MatchEntry {
  item: SmartListItem;
  matchConfidence: number;
  bestMatch: MerchantQuote | null;
  merchantQuotes: MerchantQuote[];
  alternatives: MerchantQuote[];
}

interface StoreAllocation {
  storeId: string;
  storeName: string;
  subtotalPaise: number;
  deliveryFeePaise: number;
  meetsMinOrder: boolean;
  shortfallPaise: number;
  items: Array<{
    listItemId: string;
    productId: string;
    productName: string;
    requestedQty: number;
    pricePaise: number;
    lineTotalPaise: number;
    imageUrl?: string | null;
  }>;
}

interface StrategyResult {
  strategy: 'LOWEST_COST' | 'FEWER_STORES' | 'PREFERRED_BRANDS' | 'SINGLE_STORE';
  description: string;
  allocations: StoreAllocation[];
  subtotalPaise: number;
  deliveryFeesPaise: number;
  totalPayablePaise: number;
  merchantCount: number;
  unmatchedCount: number;
}

const BUDGET_PRESETS = [
  { label: '₹5,000', paise: 500000 },
  { label: '₹8,000', paise: 800000 },
  { label: '₹10,000', paise: 1000000 },
];

export const SmartGroceryListView: React.FC<SmartGroceryListViewProps> = ({
  onBack,
  openAuth,
  initialMode,
}) => {
  const { user } = useAuth();
  const { refreshCart, setIsCartOpen } = useCart();
  const { location } = useLocation();

  const [lists, setLists] = useState<SmartListSummary[]>([]);
  const [budgetStats, setBudgetStats] = useState<{
    currentMonthSpendPaise: number;
    previousMonthSpendPaise: number;
  }>({ currentMonthSpendPaise: 0, previousMonthSpendPaise: 0 });
  const [activeListId, setActiveListId] = useState<string | null>(null);
  const [activeList, setActiveList] = useState<SmartListSummary | null>(null);
  const [items, setItems] = useState<SmartListItem[]>([]);
  const [matches, setMatches] = useState<MatchEntry[]>([]);
  const [verifiedAt, setVerifiedAt] = useState<string | null>(null);

  const [strategy, setStrategy] = useState<'LOWEST_COST' | 'FEWER_STORES' | 'PREFERRED_BRANDS'>('LOWEST_COST');
  const [optimisation, setOptimisation] = useState<{
    recommended: StrategyResult;
    estimatedSavingsPaise: number;
    strategies: {
      LOWEST_COST: StrategyResult;
      FEWER_STORES: StrategyResult;
      PREFERRED_BRANDS: StrategyResult;
      SINGLE_STORE: StrategyResult;
    };
  } | null>(null);

  const [rawText, setRawText] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [customBudgetInput, setCustomBudgetInput] = useState('');

  const [newItemName, setNewItemName] = useState('');
  const [newItemBrand, setNewItemBrand] = useState('');
  const [newItemQty, setNewItemQty] = useState('1');
  const [newItemUnit, setNewItemUnit] = useState('kg');

  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [optimising, setOptimising] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const idempotencyKeyRef = useRef<string>(`sg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  const loadLists = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await request<{
        lists: SmartListSummary[];
        budgetGuardian: { currentMonthSpendPaise: number; previousMonthSpendPaise: number };
      }>('/v1/smart-lists');
      setLists(res.lists || []);
      if (res.budgetGuardian) setBudgetStats(res.budgetGuardian);
      if (res.lists?.length && !activeListId) {
        setActiveListId(res.lists[0].id);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not load saved grocery lists');
    } finally {
      setLoading(false);
    }
  }, [user, activeListId]);

  const loadListDetail = useCallback(async (id: string) => {
    if (!user) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await request<{
        list: SmartListSummary;
        items: SmartListItem[];
      }>(`/v1/smart-lists/${id}`);
      setActiveList(res.list);
      setItems(res.items || []);
      setMatches([]);
      setOptimisation(null);
      if ((res.items || []).length > 0) {
        await runMatchAndCompare(id);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to load list details');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) loadLists();
  }, [user, loadLists]);

  useEffect(() => {
    if (activeListId) loadListDetail(activeListId);
  }, [activeListId, loadListDetail]);

  const ensureListCreated = async (): Promise<string> => {
    if (activeListId) return activeListId;
    const res = await request<{ list: SmartListSummary }>('/v1/smart-lists', {
      method: 'POST',
      body: JSON.stringify({
        title: `Monthly Grocery List • ${new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}`,
        monthlyBudgetPaise: 800000,
      }),
    });
    setActiveListId(res.list.id);
    setActiveList(res.list);
    setLists((prev) => [res.list, ...prev]);
    return res.list.id;
  };

  const handleFileChosen = async (file: File | undefined) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!file) return;

    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      setErrorMsg('Unsupported file type. Please upload JPG, JPEG, PNG, or PDF.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('File exceeds 10 MB limit. Please choose a smaller file.');
      return;
    }

    if (file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        if (img.width < 240 || img.height < 240) {
          setErrorMsg('Image resolution is too low/blurry (<240px). Please retake a clearer photo.');
          URL.revokeObjectURL(url);
          return;
        }
        setPreviewUrl(url);
        setSelectedFile(file);
        setRotationDeg(0);
      };
      img.onerror = () => {
        setErrorMsg('Could not read image file. Please try another photo.');
        URL.revokeObjectURL(url);
      };
      img.src = url;
    } else {
      setPreviewUrl(null);
      setSelectedFile(file);
      setRotationDeg(0);
    }
  };

  const buildCompressedImageBlob = async (file: File, deg: number): Promise<File> => {
    if (!file.type.startsWith('image/')) return file;
    const bitmap = await createImageBitmap(file);
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const swap = deg % 180 !== 0;

    const canvas = document.createElement('canvas');
    canvas.width = swap ? h : w;
    canvas.height = swap ? w : h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((deg * Math.PI) / 180);
    ctx.drawImage(bitmap, -w / 2, -h / 2, w, h);

    const blob: Blob = await new Promise((resolve) =>
      canvas.toBlob((b) => resolve(b || file), 'image/jpeg', 0.85)
    );
    return new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' });
  };

  const handleUploadAndExtract = async () => {
    if (!user) {
      openAuth();
      return;
    }
    if (!selectedFile && !rawText.trim()) {
      setErrorMsg('Upload a grocery list photo/PDF or type/paste your grocery list items.');
      return;
    }

    setProcessing(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const listId = await ensureListCreated();
      let uploadId: string | undefined;

      if (selectedFile) {
        const finalFile = await buildCompressedImageBlob(selectedFile, rotationDeg);
        const formData = new FormData();
        formData.append('file', finalFile);
        const upRes = await request<{ upload: { id: string } }>(`/v1/smart-lists/${listId}/uploads`, {
          method: 'POST',
          body: formData,
        });
        uploadId = upRes.upload.id;
      }

      const procRes = await request<{ items: SmartListItem[] }>(`/v1/smart-lists/${listId}/process`, {
        method: 'POST',
        body: JSON.stringify({
          uploadId,
          rawText: rawText.trim() || undefined,
        }),
      });

      setItems(procRes.items || []);
      idempotencyKeyRef.current = `sg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      await runMatchAndCompare(listId);
      setSuccessMsg(`Extracted ${(procRes.items || []).length} grocery items and fetched live Indore prices.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not extract items. Try typing or pasting your list below.');
    } finally {
      setProcessing(false);
    }
  };

  const runMatchAndCompare = async (listId: string) => {
    const lat = location?.lat ?? 22.7196;
    const lng = location?.lng ?? 75.8577;
    const matchRes = await request<{ matches: MatchEntry[] }>(`/v1/smart-lists/${listId}/match-products`, {
      method: 'POST',
      body: JSON.stringify({ lat, lng }),
    });
    setMatches(matchRes.matches || []);
    const compRes = await request<{ verifiedAt: string }>(`/v1/smart-lists/${listId}/compare-prices`, {
      method: 'POST',
      body: JSON.stringify({ lat, lng }),
    });
    setVerifiedAt(compRes.verifiedAt);
    await runOptimise(listId, strategy);
  };

  const runOptimise = async (
    listId: string,
    selectedStrategy: 'LOWEST_COST' | 'FEWER_STORES' | 'PREFERRED_BRANDS'
  ) => {
    setOptimising(true);
    try {
      const lat = location?.lat ?? 22.7196;
      const lng = location?.lng ?? 75.8577;
      const res = await request<typeof optimisation>(`/v1/smart-lists/${listId}/optimise`, {
        method: 'POST',
        body: JSON.stringify({ strategy: selectedStrategy, lat, lng }),
      });
      setOptimisation(res);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Basket optimisation failed');
    } finally {
      setOptimising(false);
    }
  };

  const handleCreateNewList = async () => {
    if (!user) {
      openAuth();
      return;
    }
    setActiveListId(null);
    setActiveList(null);
    setItems([]);
    setMatches([]);
    setOptimisation(null);
    setRawText('');
    setSelectedFile(null);
    setPreviewUrl(null);
    await ensureListCreated();
  };

  const handleUpdateBudget = async (budgetPaise: number) => {
    if (!activeListId) return;
    await request(`/v1/smart-lists/${activeListId}`, {
      method: 'PATCH',
      body: JSON.stringify({ monthlyBudgetPaise: budgetPaise }),
    });
    setActiveList((prev) => (prev ? { ...prev, monthlyBudgetPaise: budgetPaise } : prev));
  };

  const handlePatchItem = async (itemId: string, patch: Record<string, unknown>) => {
    if (!activeListId) return;
    const res = await request<{ item: SmartListItem }>(`/v1/smart-lists/${activeListId}/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setItems((prev) => prev.map((it) => (it.id === itemId ? res.item : it)));
    await runMatchAndCompare(activeListId);
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!activeListId) return;
    await request(`/v1/smart-lists/${activeListId}/items/${itemId}`, { method: 'DELETE' });
    setItems((prev) => prev.filter((it) => it.id !== itemId));
    await runMatchAndCompare(activeListId);
  };

  const handleAddManualItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    const listId = await ensureListCreated();
    const res = await request<{ item: SmartListItem }>(`/v1/smart-lists/${listId}/items`, {
      method: 'POST',
      body: JSON.stringify({
        productName: newItemName.trim(),
        brand: newItemBrand.trim() || undefined,
        quantity: Number(newItemQty) || 1,
        unit: newItemUnit,
        isEssential: true,
      }),
    });
    setItems((prev) => [...prev, res.item]);
    setNewItemName('');
    setNewItemBrand('');
    setNewItemQty('1');
    await runMatchAndCompare(listId);
  };

  const handleAddApprovedToCart = async () => {
    if (!user) {
      openAuth();
      return;
    }
    if (!activeListId || !optimisation) return;
    setAddingToCart(true);
    setErrorMsg(null);
    try {
      await request(`/v1/smart-lists/${activeListId}/approve`, { method: 'POST' });
      const cartItems = optimisation.recommended.allocations.flatMap((st) =>
        st.items.map((it) => ({ productId: it.productId, quantity: it.requestedQty }))
      );
      const res = await request<{
        success: boolean;
        addedCount: number;
        unavailable: Array<{ productId: string; reason: string }>;
      }>(`/v1/smart-lists/${activeListId}/add-to-cart`, {
        method: 'POST',
        body: JSON.stringify({
          idempotencyKey: idempotencyKeyRef.current,
          items: cartItems,
        }),
      });
      await refreshCart();
      setIsCartOpen(true);
      setSuccessMsg(
        `Added ${res.addedCount} item${res.addedCount === 1 ? '' : 's'} to your multi-store cart!` +
          (res.unavailable?.length ? ` (${res.unavailable.length} unavailable)` : '')
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to add items to cart');
    } finally {
      setAddingToCart(false);
    }
  };

  const monthlyBudget = activeList?.monthlyBudgetPaise ?? 800000;
  const basketTotal = optimisation?.recommended?.totalPayablePaise ?? 0;
  const projectedMonthSpend = budgetStats.currentMonthSpendPaise + basketTotal;
  const budgetRatio = monthlyBudget > 0 ? Math.min(100, Math.round((projectedMonthSpend / monthlyBudget) * 100)) : 0;
  const overBudgetPaise = Math.max(0, projectedMonthSpend - monthlyBudget);

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-slate-900 mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
            <Sparkles className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-black text-slate-900">AI Smart Grocery List</h1>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Sign in to upload your handwritten or printed monthly grocery list, compare live Indore merchant prices, and optimise your basket.
          </p>
          <button
            onClick={openAuth}
            className="px-6 py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-black text-sm rounded-xl cursor-pointer"
          >
            Sign In to Continue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
            aria-label="Back to Home"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full">
                Indore Smart Basket
              </span>
              {initialMode && (
                <span className="text-[10px] font-bold text-slate-500 uppercase">{initialMode}</span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">
              AI Smart Grocery List
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {lists.length > 0 && (
            <select
              value={activeListId || ''}
              onChange={(e) => setActiveListId(e.target.value)}
              className="text-xs font-bold bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
              aria-label="Saved Grocery Lists"
            >
              {lists.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title} ({l.itemCount ?? 0} items)
                </option>
              ))}
            </select>
          )}
          <button
            onClick={handleCreateNewList}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-black rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New List</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-2xl px-4 py-3 text-xs font-semibold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-red-500 hover:text-red-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl px-4 py-3 text-xs font-semibold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-600 hover:text-emerald-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Step 1: Upload / Scan / Type List + Budget Guardian */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-slate-900">1. Upload or Type Your Grocery List</h2>
              <p className="text-xs text-slate-500">
                Supports handwritten or printed English &amp; Hindi lists (JPG, PNG, PDF up to 10 MB).
              </p>
            </div>
          </div>

          <input
            ref={galleryInputRef}
            type="file"
            accept="image/jpeg,image/png,image/jpg"
            className="hidden"
            onChange={(e) => handleFileChosen(e.target.files?.[0])}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => handleFileChosen(e.target.files?.[0])}
          />
          <input
            ref={pdfInputRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => handleFileChosen(e.target.files?.[0])}
          />

          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-900 text-xs font-bold cursor-pointer"
            >
              <Camera className="w-4 h-4 text-emerald-700" />
              <span>Take a Photo</span>
            </button>
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold cursor-pointer"
            >
              <ImageIcon className="w-4 h-4 text-slate-600" />
              <span>Gallery</span>
            </button>
            <button
              type="button"
              onClick={() => pdfInputRef.current?.click()}
              className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold cursor-pointer"
            >
              <FileText className="w-4 h-4 text-slate-600" />
              <span>Upload PDF</span>
            </button>
          </div>

          {selectedFile && (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Grocery list preview"
                    style={{ transform: `rotate(${rotationDeg}deg)` }}
                    className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0 transition-transform"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                    <FileText className="w-6 h-6" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">{selectedFile.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {(selectedFile.size / 1024).toFixed(0)} KB
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {previewUrl && (
                  <button
                    type="button"
                    onClick={() => setRotationDeg((d) => (d + 90) % 360)}
                    className="p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                    title="Rotate 90°"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setPreviewUrl(null);
                  }}
                  className="p-2 rounded-xl bg-white border border-slate-200 text-red-600 hover:bg-red-50 cursor-pointer"
                  title="Remove file"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Or paste / type your grocery list (English, Hindi, or mixed — one item per line)
            </label>
            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              rows={4}
              placeholder={'Example:\nAashirvaad Atta 5kg\nToor Dal 2 kg\nAmul Milk 2 L\nDoodh 1 l\nFortune Oil 1L'}
              className="w-full rounded-2xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <button
            type="button"
            disabled={processing}
            onClick={handleUploadAndExtract}
            className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-black text-xs rounded-2xl inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {processing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Extracting &amp; Comparing Live Indore Prices...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Extract &amp; Compare Local Prices</span>
              </>
            )}
          </button>
        </div>

        {/* Monthly Budget Guardian */}
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-xs">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900">Monthly Budget Guardian</h2>
              <p className="text-[11px] text-slate-500">Live Indore order history check</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {BUDGET_PRESETS.map((p) => (
              <button
                key={p.paise}
                type="button"
                onClick={() => handleUpdateBudget(p.paise)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                  monthlyBudget === p.paise
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex gap-1.5">
            <input
              type="number"
              min={500}
              placeholder="Custom ₹"
              value={customBudgetInput}
              onChange={(e) => setCustomBudgetInput(e.target.value)}
              className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={() => {
                const rupees = Number(customBudgetInput);
                if (rupees >= 100) handleUpdateBudget(Math.round(rupees * 100));
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 cursor-pointer"
            >
              Set
            </button>
          </div>

          <div className="space-y-2 bg-slate-50 rounded-2xl p-3.5 border border-slate-200/80 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">This month spent:</span>
              <span className="font-bold text-slate-900">{formatPaise(budgetStats.currentMonthSpendPaise)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Last month spent:</span>
              <span className="font-bold text-slate-700">{formatPaise(budgetStats.previousMonthSpendPaise)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Current basket:</span>
              <span className="font-bold text-emerald-700">{formatPaise(basketTotal)}</span>
            </div>
            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${overBudgetPaise > 0 ? 'bg-red-500' : 'bg-emerald-600'}`}
                style={{ width: `${budgetRatio}%` }}
              />
            </div>
            {overBudgetPaise > 0 ? (
              <p className="text-[11px] font-bold text-red-600">
                Exceeds monthly budget by {formatPaise(overBudgetPaise)}
              </p>
            ) : (
              <p className="text-[11px] font-semibold text-emerald-700">
                Within budget ({formatPaise(Math.max(0, monthlyBudget - projectedMonthSpend))} remaining)
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Step 2: Editable Extraction Review Checklist */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-slate-900">
              2. Extraction Review Checklist ({items.length} items)
            </h2>
            <p className="text-xs text-slate-500">
              Verify OCR items, confirm ambiguous entries, mark essential vs optional, or add more items.
            </p>
          </div>
          {verifiedAt && (
            <span className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Live prices verified {new Date(verifiedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>

        {/* Add item inline */}
        <form onSubmit={handleAddManualItem} className="grid grid-cols-2 sm:grid-cols-6 gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
          <input
            type="text"
            placeholder="Product name (e.g. Besan)"
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            className="col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
          />
          <input
            type="text"
            placeholder="Brand (optional)"
            value={newItemBrand}
            onChange={(e) => setNewItemBrand(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
          />
          <input
            type="number"
            min="0.1"
            step="0.1"
            value={newItemQty}
            onChange={(e) => setNewItemQty(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
          />
          <select
            value={newItemUnit}
            onChange={(e) => setNewItemUnit(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
          >
            <option value="kg">kg</option>
            <option value="g">g</option>
            <option value="l">L</option>
            <option value="ml">ml</option>
            <option value="pcs">pcs</option>
            <option value="dozen">dozen</option>
            <option value="pack">pack</option>
          </select>
          <button
            type="submit"
            className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black px-3 py-2 inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Item</span>
          </button>
        </form>

        {loading ? (
          <div className="py-8 text-center text-xs text-slate-500">Loading items...</div>
        ) : items.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            No items yet. Upload a list photo/PDF or type items above to get started.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((item) => {
              const match = matches.find((m) => m.item.id === item.id);
              const best = match?.bestMatch;
              const isAmbiguous = Boolean(item.isAmbiguous);
              const isEssential = Boolean(item.isEssential);
              return (
                <div key={item.id} className="py-3.5 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {best?.imageUrl ? (
                        <img
                          src={best.imageUrl}
                          alt={best.productName}
                          className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center shrink-0">
                          <StoreIcon className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-black text-slate-900">{item.productName}</span>
                          {item.brand && (
                            <span className="text-[11px] font-bold text-slate-500">({item.brand})</span>
                          )}
                          <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-lg">
                            {item.quantity} {item.unit}
                          </span>
                          <span className="text-[10px] font-bold text-slate-500">
                            OCR {Math.round((item.ocrConfidence || 0) * 100)}% • Match {Math.round((match?.matchConfidence ?? item.matchConfidence ?? 0) * 100)}%
                          </span>
                          {isAmbiguous && (
                            <span className="text-[10px] font-black uppercase bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">
                              Needs Confirmation
                            </span>
                          )}
                        </div>
                        {best ? (
                          <p className="text-xs text-slate-600 mt-0.5">
                            Best match: <strong className="text-slate-900">{best.productName}</strong> at{' '}
                            <strong className="text-emerald-700">{formatPaise(best.pricePaise)}</strong> ({best.storeName} • {best.etaMinutes} min • {best.stock} in stock)
                          </p>
                        ) : (
                          <p className="text-xs text-amber-700 mt-0.5 font-semibold">
                            No direct stock match in Indore stores — review alternatives or edit name.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isAmbiguous && (
                        <button
                          type="button"
                          onClick={() => handlePatchItem(item.id, { isAmbiguous: false, isApproved: true })}
                          className="px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black cursor-pointer"
                        >
                          Confirm Item
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handlePatchItem(item.id, { isEssential: !isEssential })}
                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
                          isEssential
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {isEssential ? 'Essential' : 'Optional'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(item.id)}
                        className="p-1.5 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        title="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Merchant quotes comparison */}
                  {match && match.merchantQuotes.length > 1 && (
                    <div className="pl-0 sm:pl-15 flex flex-wrap gap-2">
                      {match.merchantQuotes.slice(0, 4).map((q) => {
                        const isSelected = item.selectedProductId === q.productId;
                        return (
                          <button
                            key={q.productId}
                            type="button"
                            onClick={() =>
                              handlePatchItem(item.id, {
                                selectedProductId: q.productId,
                                selectedStoreId: q.storeId,
                              })
                            }
                            className={`text-left px-3 py-1.5 rounded-xl border text-[11px] transition cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-700 text-white border-emerald-700 font-bold'
                                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            <span>{q.storeName}: </span>
                            <strong>{formatPaise(q.pricePaise)}</strong>
                            <span className="opacity-80"> ({formatPaise(q.unitPricePaisePer100)}/100u)</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Explicit Customer-Approved Substitution Engine */}
                  {match && !best && match.alternatives.length > 0 && (
                    <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-3 space-y-2">
                      <p className="text-[11px] font-black text-amber-900">
                        Suggested Alternatives (Requires your approval — never substituted silently):
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {match.alternatives.slice(0, 3).map((alt) => (
                          <div
                            key={alt.productId}
                            className="bg-white border border-amber-200 rounded-xl px-3 py-2 flex items-center gap-2 text-xs"
                          >
                            <span className="font-bold text-slate-900">
                              {alt.productName} ({formatPaise(alt.pricePaise)} at {alt.storeName})
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handlePatchItem(item.id, {
                                  selectedProductId: alt.productId,
                                  selectedStoreId: alt.storeId,
                                  substitutionStatus: 'ACCEPTED',
                                  isApproved: true,
                                })
                              }
                              className="px-2 py-1 rounded-lg bg-emerald-700 text-white text-[10px] font-black cursor-pointer"
                            >
                              Accept
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            handlePatchItem(item.id, { substitutionStatus: 'SKIPPED', isApproved: false })
                          }
                          className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 text-[11px] font-bold cursor-pointer"
                        >
                          Skip Item
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Step 3: 3-Mode Basket Optimisation + Add Approved to Multi-Store Cart */}
      {optimisation && (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-slate-900">3. Basket Optimisation &amp; Checkout</h2>
              <p className="text-xs text-slate-500">
                Compare Lowest Cost, Fewer Stores, and Preferred Brands vs Single-Store baseline (₹199 min order, ₹25 delivery below ₹299).
              </p>
            </div>
            {optimisation.estimatedSavingsPaise > 0 && (
              <span className="px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-900 text-xs font-black">
                Save {formatPaise(optimisation.estimatedSavingsPaise)} vs Single Store
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(
              [
                { id: 'LOWEST_COST', icon: TrendingDown, title: 'Lowest Cost' },
                { id: 'FEWER_STORES', icon: Layers, title: 'Fewer Stores' },
                { id: 'PREFERRED_BRANDS', icon: Award, title: 'Preferred Brands' },
              ] as const
            ).map((opt) => {
              const s = optimisation.strategies[opt.id];
              const active = strategy === opt.id;
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setStrategy(opt.id);
                    if (activeListId) runOptimise(activeListId, opt.id);
                  }}
                  className={`text-left p-4 rounded-2xl border transition cursor-pointer ${
                    active
                      ? 'bg-emerald-950 text-white border-emerald-900 shadow-sm'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-900 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="inline-flex items-center gap-1.5 text-xs font-black">
                      <Icon className="w-4 h-4" />
                      {opt.title}
                    </span>
                    <span className="text-sm font-black">{formatPaise(s.totalPayablePaise)}</span>
                  </div>
                  <p className={`text-[11px] ${active ? 'text-emerald-200' : 'text-slate-500'}`}>
                    {s.merchantCount} store{s.merchantCount === 1 ? '' : 's'} • Delivery {formatPaise(s.deliveryFeesPaise)}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Store breakdown */}
          <div className="space-y-3">
            {optimisation.recommended.allocations.map((st) => (
              <div key={st.storeId} className="rounded-2xl border border-slate-200 p-4 bg-slate-50/70 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StoreIcon className="w-4 h-4 text-emerald-700" />
                    <span className="text-sm font-black text-slate-900">{st.storeName}</span>
                  </div>
                  <div className="text-xs font-bold text-slate-800">
                    Items {formatPaise(st.subtotalPaise)} + Delivery{' '}
                    {st.deliveryFeePaise === 0 ? 'FREE' : formatPaise(st.deliveryFeePaise)}
                  </div>
                </div>
                {!st.meetsMinOrder && (
                  <p className="text-[11px] font-bold text-amber-800 bg-amber-100 px-3 py-1 rounded-xl inline-block">
                    Add {formatPaise(st.shortfallPaise)} more to meet ₹199 minimum order for this store.
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  {st.items.map((it) => (
                    <span
                      key={it.listItemId}
                      className="text-[11px] bg-white border border-slate-200 px-2.5 py-1 rounded-xl text-slate-700 font-semibold"
                    >
                      {it.productName} × {it.requestedQty} — {formatPaise(it.lineTotalPaise)}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <div>
              <p className="text-xs text-slate-500">
                Single-store baseline: {formatPaise(optimisation.strategies.SINGLE_STORE.totalPayablePaise)}
              </p>
              <p className="text-lg font-black text-slate-900">
                Total Optimised Basket: {formatPaise(optimisation.recommended.totalPayablePaise)}
              </p>
            </div>
            <button
              type="button"
              disabled={addingToCart || optimising || optimisation.recommended.allocations.length === 0}
              onClick={handleAddApprovedToCart}
              className="px-6 py-3.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-black text-sm rounded-2xl inline-flex items-center gap-2 shadow-sm cursor-pointer"
            >
              {addingToCart ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Adding to Cart...</span>
                </>
              ) : (
                <>
                  <ShoppingCart className="w-4 h-4" />
                  <span>Add Approved Products to Cart</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
