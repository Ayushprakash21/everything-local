import React, { useState, useEffect, useCallback, useRef } from 'react';
import { request, formatPaise } from '../../api/client';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useLocation } from '../../context/LocationContext';
import {
  ArrowLeft,
  Camera,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Plus,
  ShoppingCart,
  Store as StoreIcon,
  RotateCw,
  Crop,
  Pencil,
  Copy,
  Check,
  X,
  Wallet,
  Clock,
  TrendingDown,
  Layers,
  Award,
  Loader2,
  Image as ImageIcon,
  FolderOpen,
  RefreshCw,
  Mic,
  MicOff,
  Settings,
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
  packageSize?: string | null;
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
    mrpPaise?: number | null;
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

interface StagedFile {
  id: string;
  file: File;
  previewUrl: string | null;
  rotationDeg: number;
  cropMode: 'full' | 'center';
  uploadStatus: 'pending' | 'uploading' | 'done';
}

const PROCESSING_STEPS = [
  'Uploading document',
  'Reading text',
  'Identifying products',
  'Understanding quantities',
  'Matching catalogue',
] as const;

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

  const [activeTab, setActiveTab] = useState<'workspace' | 'saved' | 'preferences'>(
    initialMode === 'saved' ? 'saved' : 'workspace'
  );
  const [lists, setLists] = useState<SmartListSummary[]>([]);
  const [reorderSuggestions, setReorderSuggestions] = useState<Array<{ type: string; message: string; sourceListId?: string }>>([]);
  const [preferences, setPreferences] = useState<{
    preferredBrands: string[];
    vegOnly: boolean;
    suggestionsEnabled: boolean;
  }>({ preferredBrands: [], vegOnly: false, suggestionsEnabled: true });
  const [prefBrandInput, setPrefBrandInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [autocompleteSuggestions, setAutocompleteSuggestions] = useState<
    Array<{ productId: string; name: string; brand?: string | null; packageSize?: string | null; pricePaise: number; storeName: string }>
  >([]);
  const [renamingListId, setRenamingListId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [budgetStats, setBudgetStats] = useState<{
    currentMonthSpendPaise: number;
    previousMonthSpendPaise: number;
    monthlyHistory?: Array<{ month: string; totalPaise: number }>;
    priceMovements?: {
      increases: Array<{ productName: string; deltaPaise: number; packSize: string }>;
      decreases: Array<{ productName: string; deltaPaise: number; packSize: string }>;
    };
    replenishmentRecommendations?: Array<{ productName: string; brand?: string | null; quantity: number; unit: string }>;
  }>({
    currentMonthSpendPaise: 0,
    previousMonthSpendPaise: 0,
    monthlyHistory: [],
    priceMovements: { increases: [], decreases: [] },
    replenishmentRecommendations: [],
  });
  const [activeListId, setActiveListId] = useState<string | null>(null);
  const [activeList, setActiveList] = useState<SmartListSummary | null>(null);
  const [items, setItems] = useState<SmartListItem[]>([]);
  const [matches, setMatches] = useState<MatchEntry[]>([]);
  const [verifiedAt, setVerifiedAt] = useState<string | null>(null);

  const [strategy, setStrategy] = useState<'LOWEST_COST' | 'FEWER_STORES' | 'PREFERRED_BRANDS'>('LOWEST_COST');
  const [optimisation, setOptimisation] = useState<{
    recommended: StrategyResult;
    estimatedSavingsPaise: number;
    strategies: Record<'LOWEST_COST' | 'FEWER_STORES' | 'PREFERRED_BRANDS' | 'SINGLE_STORE', StrategyResult>;
  } | null>(null);

  const [rawText, setRawText] = useState('');
  const [stagedFiles, setStagedFiles] = useState<StagedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [processingStepIdx, setProcessingStepIdx] = useState<number | null>(null);
  const [addedToCartSuccess, setAddedToCartSuccess] = useState<{ addedCount: number } | null>(null);

  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({ productName: '', brand: '', quantity: '1', unit: 'kg' });

  const [customBudgetInput, setCustomBudgetInput] = useState('');
  const [newItemName, setNewItemName] = useState('');
  const [newItemBrand, setNewItemBrand] = useState('');
  const [newItemQty, setNewItemQty] = useState('1');
  const [newItemUnit, setNewItemUnit] = useState('kg');

  const [loading, setLoading] = useState(false);
  const [optimising, setOptimising] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
        reorderSuggestions?: Array<{ type: string; message: string; sourceListId?: string }>;
        budgetGuardian: typeof budgetStats;
      }>('/v1/smart-lists');
      setLists(res.lists || []);
      setReorderSuggestions(res.reorderSuggestions || []);
      if (res.budgetGuardian) setBudgetStats(res.budgetGuardian);
      try {
        const prefRes = await request<{ preferences: typeof preferences }>('/v1/smart-lists/preferences');
        if (prefRes.preferences) setPreferences(prefRes.preferences);
      } catch {}
      if (res.lists?.length && !activeListId) {
        setActiveListId(res.lists[0].id);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not load saved grocery lists');
    } finally {
      setLoading(false);
    }
  }, [user, activeListId]);

  const runOptimise = useCallback(
    async (listId: string, selectedStrategy: 'LOWEST_COST' | 'FEWER_STORES' | 'PREFERRED_BRANDS') => {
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
    },
    [location]
  );

  const runMatchAndCompare = useCallback(
    async (listId: string, strat = strategy) => {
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
      await runOptimise(listId, strat);
    },
    [location, strategy, runOptimise]
  );

  const loadListDetail = useCallback(
    async (id: string) => {
      if (!user) return;
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await request<{ list: SmartListSummary; items: SmartListItem[] }>(`/v1/smart-lists/${id}`);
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
    },
    [user, runMatchAndCompare]
  );

  useEffect(() => {
    if (user) loadLists();
  }, [user, loadLists]);

  useEffect(() => {
    if (activeListId) loadListDetail(activeListId);
  }, [activeListId, loadListDetail]);

  useEffect(() => {
    if (!user || newItemName.trim().length < 2) {
      setAutocompleteSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await request<{ suggestions: typeof autocompleteSuggestions }>(
          `/v1/smart-lists/autocomplete?q=${encodeURIComponent(newItemName.trim())}`
        );
        setAutocompleteSuggestions(res.suggestions || []);
      } catch {
        setAutocompleteSuggestions([]);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [user, newItemName]);

  const toggleVoiceInput = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setErrorMsg('Voice input is not supported in this browser. You can type or upload your grocery list.');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'en-IN';
    rec.interimResults = false;
    setIsListening(true);
    rec.onresult = (event: any) => {
      const transcript = Array.from(event.results || [])
        .map((r: any) => r[0]?.transcript || '')
        .join('\n')
        .trim();
      if (transcript) {
        setRawText((prev) => (prev ? `${prev}\n${transcript}` : transcript));
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    rec.start();
  };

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

  const addFilesToQueue = (files: FileList | File[]) => {
    setErrorMsg(null);
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    Array.from(files).forEach((file) => {
      if (!allowed.includes(file.type)) {
        setErrorMsg(`Unsupported file "${file.name}". Allowed: JPG, JPEG, PNG, PDF.`);
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setErrorMsg(`"${file.name}" exceeds 10 MB limit.`);
        return;
      }
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      if (file.type.startsWith('image/')) {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
          if (img.width < 240 || img.height < 240) {
            setErrorMsg(`"${file.name}" is too blurry/low-res (<240px). Please retake.`);
            URL.revokeObjectURL(url);
            return;
          }
          setStagedFiles((prev) => [
            ...prev,
            { id, file, previewUrl: url, rotationDeg: 0, cropMode: 'full', uploadStatus: 'pending' },
          ]);
        };
        img.src = url;
      } else {
        setStagedFiles((prev) => [
          ...prev,
          { id, file, previewUrl: null, rotationDeg: 0, cropMode: 'full', uploadStatus: 'pending' },
        ]);
      }
    });
  };

  const prepareImageFile = async (staged: StagedFile): Promise<File> => {
    if (!staged.file.type.startsWith('image/')) return staged.file;
    const bitmap = await createImageBitmap(staged.file);
    const cropFactor = staged.cropMode === 'center' ? 0.8 : 1;
    const sx = Math.round((bitmap.width * (1 - cropFactor)) / 2);
    const sy = Math.round((bitmap.height * (1 - cropFactor)) / 2);
    const sw = Math.round(bitmap.width * cropFactor);
    const sh = Math.round(bitmap.height * cropFactor);
    const scale = Math.min(1, 1600 / Math.max(sw, sh));
    const dw = Math.round(sw * scale);
    const dh = Math.round(sh * scale);
    const swap = staged.rotationDeg % 180 !== 0;

    const canvas = document.createElement('canvas');
    canvas.width = swap ? dh : dw;
    canvas.height = swap ? dw : dh;
    const ctx = canvas.getContext('2d');
    if (!ctx) return staged.file;

    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((staged.rotationDeg * Math.PI) / 180);
    ctx.drawImage(bitmap, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh);

    const blob: Blob = await new Promise((resolve) =>
      canvas.toBlob((b) => resolve(b || staged.file), 'image/jpeg', 0.85)
    );
    return new File([blob], staged.file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' });
  };

  const handleUploadAndExtract = async () => {
    if (!user) {
      openAuth();
      return;
    }
    if (stagedFiles.length === 0 && !rawText.trim()) {
      setErrorMsg('Upload at least one grocery list image/PDF or type your items below.');
      return;
    }

    setErrorMsg(null);
    setAddedToCartSuccess(null);
    setProcessingStepIdx(0); // Uploading document
    try {
      const listId = await ensureListCreated();
      let lastUploadId: string | undefined;

      for (const sf of stagedFiles) {
        setStagedFiles((prev) => prev.map((x) => (x.id === sf.id ? { ...x, uploadStatus: 'uploading' } : x)));
        const finalFile = await prepareImageFile(sf);
        const fd = new FormData();
        fd.append('file', finalFile);
        const upRes = await request<{ upload: { id: string } }>(`/v1/smart-lists/${listId}/uploads`, {
          method: 'POST',
          body: fd,
        });
        lastUploadId = upRes.upload.id;
        setStagedFiles((prev) => prev.map((x) => (x.id === sf.id ? { ...x, uploadStatus: 'done' } : x)));
      }

      setProcessingStepIdx(1); // Reading text
      const procRes = await request<{ items: SmartListItem[] }>(`/v1/smart-lists/${listId}/process`, {
        method: 'POST',
        body: JSON.stringify({ uploadId: lastUploadId, rawText: rawText.trim() || undefined }),
      });

      setProcessingStepIdx(2); // Identifying products
      setItems(procRes.items || []);
      idempotencyKeyRef.current = `sg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      setProcessingStepIdx(3); // Understanding quantities
      await new Promise((r) => setTimeout(r, 150));

      setProcessingStepIdx(4); // Matching catalogue
      await runMatchAndCompare(listId);
      await loadLists();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not extract items. Try typing or pasting your list below.');
    } finally {
      setProcessingStepIdx(null);
    }
  };

  const handlePatchItem = async (itemId: string, patch: Record<string, unknown>) => {
    if (!activeListId) return;
    const res = await request<{ item: SmartListItem }>(`/v1/smart-lists/${activeListId}/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setItems((prev) => prev.map((it) => (it.id === itemId ? res.item : it)));
    setEditingItemId(null);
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
      const res = await request<{ addedCount: number }>(`/v1/smart-lists/${activeListId}/add-to-cart`, {
        method: 'POST',
        body: JSON.stringify({ idempotencyKey: idempotencyKeyRef.current, items: cartItems }),
      });
      await refreshCart();
      await loadLists();
      setAddedToCartSuccess({ addedCount: res.addedCount });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to add items to basket');
    } finally {
      setAddingToCart(false);
    }
  };

  const handleDuplicateSavedList = async (sourceId: string) => {
    const res = await request<{ list: SmartListSummary }>(`/v1/smart-lists/${sourceId}/duplicate`, {
      method: 'POST',
    });
    await loadLists();
    setActiveListId(res.list.id);
    setActiveTab('workspace');
  };

  const handleRenameSavedList = async (id: string) => {
    if (!renameDraft.trim()) return;
    await request(`/v1/smart-lists/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ title: renameDraft.trim() }),
    });
    setRenamingListId(null);
    setRenameDraft('');
    await loadLists();
  };

  const handleDeleteSavedList = async (id: string) => {
    await request(`/v1/smart-lists/${id}`, { method: 'DELETE' });
    setLists((prev) => prev.filter((l) => l.id !== id));
    if (activeListId === id) {
      setActiveListId(null);
      setItems([]);
      setOptimisation(null);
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
            Sign in to upload your grocery list, compare local Indore merchant prices, and optimise your basket.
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

  // SCREEN 8 — SUCCESS
  if (addedToCartSuccess) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-white rounded-3xl border border-emerald-200 p-8 text-center space-y-5 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-black text-slate-900">
            Your grocery list has been added to your basket.
          </h1>
          <p className="text-sm text-slate-600">
            {addedToCartSuccess.addedCount} approved item{addedToCartSuccess.addedCount === 1 ? '' : 's'} merged into your multi-store EveryBazaar basket.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setAddedToCartSuccess(null);
                setIsCartOpen(true);
              }}
              className="px-6 py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-black text-sm rounded-2xl inline-flex items-center gap-2 cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>View Basket</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAddedToCartSuccess(null);
                onBack();
              }}
              className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm rounded-2xl cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Header & View Switcher */}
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
            <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full">
              Indore Smart Basket
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">AI Smart Grocery List</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('workspace')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer ${
              activeTab === 'workspace' ? 'bg-[#0B1F3B] text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            Current List
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'saved' ? 'bg-[#0B1F3B] text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Saved Lists ({lists.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('preferences')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'preferences' ? 'bg-[#0B1F3B] text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Memory</span>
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

      {/* PREFERENCES MEMORY TAB */}
      {activeTab === 'preferences' ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-[#0B1F3B]">Customer Preferences Memory</h2>
              <p className="text-xs text-slate-500">
                Inspect, edit, disable, or delete your remembered brands and reorder suggestions.
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await request('/v1/smart-lists/preferences', { method: 'DELETE' });
                setPreferences({ preferredBrands: [], vegOnly: false, suggestionsEnabled: true });
              }}
              className="px-3 py-1.5 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-bold cursor-pointer"
            >
              Reset Memory
            </button>
          </div>

          <div className="flex flex-wrap gap-4 text-xs">
            <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.suggestionsEnabled}
                onChange={async (e) => {
                  const next = { ...preferences, suggestionsEnabled: e.target.checked };
                  setPreferences(next);
                  await request('/v1/smart-lists/preferences', { method: 'PUT', body: JSON.stringify(next) });
                  await loadLists();
                }}
              />
              <span>Enable Intelligent Reorder Suggestions</span>
            </label>
            <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.vegOnly}
                onChange={async (e) => {
                  const next = { ...preferences, vegOnly: e.target.checked };
                  setPreferences(next);
                  await request('/v1/smart-lists/preferences', { method: 'PUT', body: JSON.stringify(next) });
                }}
              />
              <span>Vegetarian Preference</span>
            </label>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-black text-slate-800">Preferred Brands</p>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add preferred brand (e.g. Aashirvaad)"
                value={prefBrandInput}
                onChange={(e) => setPrefBrandInput(e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!prefBrandInput.trim()) return;
                  const next = {
                    ...preferences,
                    preferredBrands: Array.from(new Set([...preferences.preferredBrands, prefBrandInput.trim()])),
                  };
                  setPreferences(next);
                  setPrefBrandInput('');
                  await request('/v1/smart-lists/preferences', { method: 'PUT', body: JSON.stringify(next) });
                }}
                className="px-4 py-2 rounded-xl bg-[#10B981] text-white text-xs font-black cursor-pointer"
              >
                Save Brand
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {preferences.preferredBrands.map((b) => (
                <span
                  key={b}
                  className="px-2.5 py-1 rounded-xl bg-[#F3F4F6] text-slate-800 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <span>{b}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      const next = {
                        ...preferences,
                        preferredBrands: preferences.preferredBrands.filter((x) => x !== b),
                      };
                      setPreferences(next);
                      await request('/v1/smart-lists/preferences', { method: 'PUT', body: JSON.stringify(next) });
                    }}
                    className="text-slate-500 hover:text-red-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>
      ) : activeTab === 'saved' ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-slate-900">Saved Grocery Lists</h2>
              <p className="text-xs text-slate-500">Reuse, duplicate, or delete your previous monthly lists.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveListId(null);
                setItems([]);
                setOptimisation(null);
                setActiveTab('workspace');
              }}
              className="px-3.5 py-2 bg-emerald-700 text-white text-xs font-black rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New List</span>
            </button>
          </div>

          {lists.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">No saved lists yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {lists.map((l) => (
                <div key={l.id} className="rounded-2xl border border-slate-200 p-4 bg-slate-50/70 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      {renamingListId === l.id ? (
                        <div className="flex gap-1.5 mb-1">
                          <input
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            className="flex-1 rounded-lg border border-slate-300 px-2 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleRenameSavedList(l.id)}
                            className="px-2.5 py-1 rounded-lg bg-[#10B981] text-white text-[11px] font-black cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <h3 className="text-sm font-black text-[#0B1F3B]">{l.title}</h3>
                      )}
                      <p className="text-[11px] text-slate-500">
                        Uploaded {new Date(l.createdAt).toLocaleDateString('en-IN')} • {l.itemCount ?? 0} products • Status: {l.status}
                      </p>
                      {l.totalEstimatedPaise ? (
                        <p className="text-xs font-bold text-emerald-700 mt-1">
                          Last basket: {formatPaise(l.totalEstimatedPaise)}
                        </p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setRenamingListId(l.id);
                        setRenameDraft(l.title);
                      }}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 cursor-pointer"
                      title="Rename List"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveListId(l.id);
                        setActiveTab('workspace');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Reuse List</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicateSavedList(l.id)}
                      className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Duplicate List</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSavedList(l.id)}
                      className="px-3 py-1.5 rounded-xl bg-white border border-red-200 text-red-600 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Delete List</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* INTELLIGENT REORDER SUGGESTIONS */}
          {reorderSuggestions.length > 0 && (
            <div className="bg-[#0B1F3B] text-white rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#F5B82E]">
                  Smart Reorder Memory
                </span>
                <p className="text-xs font-semibold text-slate-100">{reorderSuggestions[0].message}</p>
              </div>
              {reorderSuggestions[0].sourceListId && (
                <button
                  type="button"
                  onClick={() => setActiveListId(reorderSuggestions[0].sourceListId!)}
                  className="px-3.5 py-2 rounded-xl bg-[#F5B82E] text-slate-950 text-xs font-black cursor-pointer"
                >
                  Load Monthly List
                </button>
              )}
            </div>
          )}

          {/* SCREEN 2 — UPLOAD + BUDGET GUARDIAN */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (e.dataTransfer.files?.length) addFilesToQueue(e.dataTransfer.files);
              }}
              className={`lg:col-span-2 bg-white rounded-3xl border-2 p-5 space-y-4 shadow-xs transition ${
                isDragging ? 'border-emerald-500 bg-emerald-50/40' : 'border-slate-200'
              }`}
            >
              <div>
                <h2 className="text-base font-black text-slate-900">1. Upload or Scan Your Grocery List</h2>
                <p className="text-xs text-slate-500">
                  Drag &amp; drop multiple photos or PDFs here, or capture with your camera (JPG, PNG, PDF up to 10 MB).
                </p>
              </div>

              <input
                ref={galleryInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/jpg"
                className="hidden"
                onChange={(e) => e.target.files && addFilesToQueue(e.target.files)}
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => e.target.files && addFilesToQueue(e.target.files)}
              />
              <input
                ref={pdfInputRef}
                type="file"
                multiple
                accept="application/pdf"
                className="hidden"
                onChange={(e) => e.target.files && addFilesToQueue(e.target.files)}
              />

              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-900 text-xs font-bold cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-emerald-700" />
                  <span>Camera</span>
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
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  onClick={toggleVoiceInput}
                  className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border text-xs font-bold cursor-pointer ${
                    isListening
                      ? 'border-amber-400 bg-[#F5B82E]/20 text-amber-900'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800'
                  }`}
                >
                  {isListening ? <MicOff className="w-4 h-4 text-amber-700" /> : <Mic className="w-4 h-4 text-[#0B1F3B]" />}
                  <span>{isListening ? 'Listening...' : 'Voice Entry'}</span>
                </button>
              </div>

              {stagedFiles.length > 0 && (
                <div className="space-y-2">
                  {stagedFiles.map((sf) => (
                    <div
                      key={sf.id}
                      className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {sf.previewUrl ? (
                          <img
                            src={sf.previewUrl}
                            alt={sf.file.name}
                            style={{ transform: `rotate(${sf.rotationDeg}deg)` }}
                            className={`w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0 transition-transform ${
                              sf.cropMode === 'center' ? 'scale-90 ring-2 ring-emerald-500' : ''
                            }`}
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                            <FileText className="w-6 h-6" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">{sf.file.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {(sf.file.size / 1024).toFixed(0)} KB • {sf.uploadStatus}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {sf.previewUrl && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setStagedFiles((prev) =>
                                  prev.map((x) =>
                                    x.id === sf.id ? { ...x, cropMode: x.cropMode === 'full' ? 'center' : 'full' } : x
                                  )
                                )
                              }
                              className="p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                              title="Toggle Center Crop"
                            >
                              <Crop className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setStagedFiles((prev) =>
                                  prev.map((x) => (x.id === sf.id ? { ...x, rotationDeg: (x.rotationDeg + 90) % 360 } : x))
                                )
                              }
                              className="p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                              title="Rotate 90°"
                            >
                              <RotateCw className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setStagedFiles((prev) => prev.filter((x) => x.id !== sf.id))}
                          className="p-2 rounded-xl bg-white border border-slate-200 text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Remove"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                rows={3}
                placeholder={'Or type/paste list (English or Hindi):\nAashirvaad Atta 5kg\nToor Dal 2kg\nDoodh 1L'}
                className="w-full rounded-2xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />

              {/* SCREEN 3 — AI PROCESSING */}
              {processingStepIdx !== null ? (
                <div className="bg-emerald-950 text-white rounded-2xl p-4 space-y-2">
                  {PROCESSING_STEPS.map((label, idx) => (
                    <div key={label} className="flex items-center gap-2.5 text-xs">
                      {idx < processingStepIdx ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : idx === processingStepIdx ? (
                        <Loader2 className="w-4 h-4 text-amber-300 animate-spin shrink-0" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border border-emerald-700 shrink-0" />
                      )}
                      <span className={idx <= processingStepIdx ? 'font-bold text-white' : 'text-emerald-400'}>
                        {label}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleUploadAndExtract}
                  className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs rounded-2xl inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Extract &amp; Compare Local Prices</span>
                </button>
              )}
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
                    onClick={async () => {
                      if (!activeListId) return;
                      await request(`/v1/smart-lists/${activeListId}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ monthlyBudgetPaise: p.paise }),
                      });
                      setActiveList((prev) => (prev ? { ...prev, monthlyBudgetPaise: p.paise } : prev));
                    }}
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
                  onClick={async () => {
                    const rupees = Number(customBudgetInput);
                    if (rupees >= 100 && activeListId) {
                      const paise = Math.round(rupees * 100);
                      await request(`/v1/smart-lists/${activeListId}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ monthlyBudgetPaise: paise }),
                      });
                      setActiveList((prev) => (prev ? { ...prev, monthlyBudgetPaise: paise } : prev));
                    }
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
                  <p className="text-[11px] font-bold text-red-600">Exceeds budget by {formatPaise(overBudgetPaise)}</p>
                ) : (
                  <p className="text-[11px] font-semibold text-emerald-700">
                    {formatPaise(Math.max(0, monthlyBudget - projectedMonthSpend))} remaining
                  </p>
                )}
              </div>

              {/* Monthly Spending History Chart */}
              {budgetStats.monthlyHistory && budgetStats.monthlyHistory.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-black text-slate-700">Monthly Spending History</p>
                  <div className="space-y-1">
                    {budgetStats.monthlyHistory.map((m) => (
                      <div key={m.month} className="flex items-center gap-2 text-[10px]">
                        <span className="w-14 text-slate-500 font-semibold">{m.month}</span>
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-600"
                            style={{ width: `${Math.min(100, Math.round((m.totalPaise / Math.max(1, monthlyBudget)) * 100))}%` }}
                          />
                        </div>
                        <span className="font-bold text-slate-800">{formatPaise(m.totalPaise)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Price Movements */}
              {((budgetStats.priceMovements?.increases?.length || 0) > 0 ||
                (budgetStats.priceMovements?.decreases?.length || 0) > 0) && (
                <div className="text-[11px] space-y-1">
                  <p className="font-black text-slate-700">Price Movements (Same Pack Size)</p>
                  {budgetStats.priceMovements?.decreases?.slice(0, 2).map((d, i) => (
                    <p key={i} className="text-emerald-700 font-semibold">
                      ↓ {d.productName} ({d.packSize}): -{formatPaise(d.deltaPaise)}
                    </p>
                  ))}
                  {budgetStats.priceMovements?.increases?.slice(0, 2).map((u, i) => (
                    <p key={i} className="text-amber-700 font-semibold">
                      ↑ {u.productName} ({u.packSize}): +{formatPaise(u.deltaPaise)}
                    </p>
                  ))}
                </div>
              )}

              {/* Replenishment Recommendations */}
              {budgetStats.replenishmentRecommendations && budgetStats.replenishmentRecommendations.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-black text-slate-700">Monthly Replenishment</p>
                  <div className="flex flex-wrap gap-1.5">
                    {budgetStats.replenishmentRecommendations.slice(0, 4).map((rep) => (
                      <button
                        key={rep.productName}
                        type="button"
                        onClick={async () => {
                          const lid = await ensureListCreated();
                          const added = await request<{ item: SmartListItem }>(`/v1/smart-lists/${lid}/items`, {
                            method: 'POST',
                            body: JSON.stringify(rep),
                          });
                          setItems((prev) => [...prev, added.item]);
                          await runMatchAndCompare(lid);
                        }}
                        className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[10px] font-bold border border-emerald-200 cursor-pointer"
                      >
                        + {rep.productName} ({rep.quantity} {rep.unit})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeListId && (
                <button
                  type="button"
                  onClick={() => runMatchAndCompare(activeListId)}
                  className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh Current Prices</span>
                </button>
              )}
            </div>
          </div>

          {/* SCREEN 4 & 5 — EXTRACTION REVIEW & PRICE COMPARISON */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-black text-slate-900">
                  2. Extraction Review &amp; Merchant Price Comparison ({items.length} items)
                </h2>
                <p className="text-xs text-slate-500">
                  Edit or remove extracted items and compare live Indore store prices, MRP, discounts, and ETAs.
                </p>
              </div>
              {verifiedAt && (
                <span className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  Updated {new Date(verifiedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
            </div>

            <form
              onSubmit={handleAddManualItem}
              className="relative grid grid-cols-2 sm:grid-cols-6 gap-2 bg-[#F3F4F6] p-3 rounded-2xl border border-slate-200/80"
            >
              <div className="col-span-2 relative">
                <input
                  type="text"
                  placeholder="Type product (e.g. Aashirvaad Atta)"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
                {autocompleteSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-2xl shadow-lg z-20 max-h-48 overflow-y-auto divide-y divide-slate-100">
                    {autocompleteSuggestions.map((s) => (
                      <button
                        key={s.productId}
                        type="button"
                        onClick={() => {
                          setNewItemName(s.name);
                          if (s.brand) setNewItemBrand(s.brand);
                          setAutocompleteSuggestions([]);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-emerald-50 text-xs flex justify-between gap-2 cursor-pointer"
                      >
                        <span className="font-bold text-slate-900 truncate">{s.name}</span>
                        <span className="text-[11px] text-emerald-700 font-bold shrink-0">{formatPaise(s.pricePaise)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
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
                No items yet. Upload a list photo/PDF or type items above.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {items.map((item) => {
                  const match = matches.find((m) => m.item.id === item.id);
                  const best = match?.bestMatch;
                  const isEditing = editingItemId === item.id;

                  return (
                    <div key={item.id} className="py-3.5 space-y-3">
                      {isEditing ? (
                        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 bg-slate-50 p-3 rounded-2xl">
                          <input
                            value={editDraft.productName}
                            onChange={(e) => setEditDraft((d) => ({ ...d, productName: e.target.value }))}
                            className="col-span-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <input
                            value={editDraft.brand}
                            placeholder="Brand"
                            onChange={(e) => setEditDraft((d) => ({ ...d, brand: e.target.value }))}
                            className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <input
                            type="number"
                            value={editDraft.quantity}
                            onChange={(e) => setEditDraft((d) => ({ ...d, quantity: e.target.value }))}
                            className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <input
                            value={editDraft.unit}
                            onChange={(e) => setEditDraft((d) => ({ ...d, unit: e.target.value }))}
                            className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                handlePatchItem(item.id, {
                                  productName: editDraft.productName,
                                  brand: editDraft.brand || null,
                                  quantity: Number(editDraft.quantity) || 1,
                                  unit: editDraft.unit,
                                })
                              }
                              className="px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-black cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingItemId(null)}
                              className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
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
                                {item.brand && <span className="text-[11px] font-bold text-slate-500">({item.brand})</span>}
                                <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-lg">
                                  {item.quantity} {item.unit}
                                </span>
                                <span className="text-[10px] font-bold text-slate-500">
                                  OCR {Math.round((item.ocrConfidence || 0) * 100)}%
                                </span>
                              </div>
                              {best ? (
                                <p className="text-xs text-slate-600 mt-0.5">
                                  Matched: <strong>{best.productName}</strong>
                                </p>
                              ) : (
                                <p className="text-xs text-amber-700 mt-0.5 font-semibold">
                                  No direct match — review alternatives or edit name.
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingItemId(item.id);
                                setEditDraft({
                                  productName: item.productName,
                                  brand: item.brand || '',
                                  quantity: String(item.quantity),
                                  unit: item.unit,
                                });
                              }}
                              className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
                              title="Edit item"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteItem(item.id)}
                              className="p-1.5 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                              title="Delete item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Merchant Price Comparison Grid */}
                      {match && match.merchantQuotes.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                          {match.merchantQuotes.slice(0, 3).map((q) => {
                            const selected = item.selectedProductId === q.productId;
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
                                className={`text-left p-2.5 rounded-2xl border flex items-center gap-2.5 transition cursor-pointer ${
                                  selected
                                    ? 'bg-emerald-950 text-white border-emerald-900'
                                    : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                                }`}
                              >
                                {q.imageUrl && (
                                  <img
                                    src={q.imageUrl}
                                    alt={q.productName}
                                    className="w-10 h-10 rounded-lg object-cover shrink-0 bg-white"
                                  />
                                )}
                                <div className="min-w-0 flex-1 text-[11px]">
                                  <div className="font-black truncate">{q.storeName}</div>
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-black">{formatPaise(q.pricePaise)}</span>
                                    {q.mrpPaise && q.mrpPaise > q.pricePaise && (
                                      <span className="line-through opacity-60">{formatPaise(q.mrpPaise)}</span>
                                    )}
                                    {q.discountPct > 0 && (
                                      <span className="text-[10px] font-black text-amber-400">{q.discountPct}% OFF</span>
                                    )}
                                  </div>
                                  <div className="opacity-75 truncate">
                                    {q.packageSize || 'Std'} • {q.stock} left • {formatPaise(q.unitPricePaisePer100)}/100u • ~{q.etaMinutes}m
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* SCREEN 6 & 7 — OPTIMISATION & BASKET APPROVAL */}
          {optimisation && (
            <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-black text-slate-900">3. Optimise &amp; Approve Basket</h2>
                  <p className="text-xs text-slate-500">
                    Choose your strategy and review store allocations, delivery charges, and savings.
                  </p>
                </div>
                {optimisation.estimatedSavingsPaise > 0 && (
                  <span className="px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-900 text-xs font-black">
                    Savings: {formatPaise(optimisation.estimatedSavingsPaise)}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(
                  [
                    { id: 'LOWEST_COST', icon: TrendingDown, title: 'Lowest Total Cost' },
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
                          ? 'bg-emerald-950 text-white border-emerald-900'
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

              <div className="space-y-2.5">
                {optimisation.recommended.allocations.map((st) => (
                  <div key={st.storeId} className="rounded-2xl border border-slate-200 p-4 bg-slate-50/70 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-black text-slate-900">{st.storeName}</span>
                      <span className="text-xs font-bold text-slate-800">
                        Subtotal {formatPaise(st.subtotalPaise)} + Delivery{' '}
                        {st.deliveryFeePaise === 0 ? 'FREE' : formatPaise(st.deliveryFeePaise)}
                      </span>
                    </div>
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

              <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
                <div className="text-xs space-y-0.5 text-slate-600">
                  <div>
                    Product Subtotal: <strong>{formatPaise(optimisation.recommended.subtotalPaise)}</strong> • Delivery:{' '}
                    <strong>{formatPaise(optimisation.recommended.deliveryFeesPaise)}</strong> • Discounts/Savings:{' '}
                    <strong className="text-emerald-700">{formatPaise(optimisation.estimatedSavingsPaise)}</strong>
                  </div>
                  <div className="text-lg font-black text-slate-900">
                    Total Payable: {formatPaise(optimisation.recommended.totalPayablePaise)}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={addingToCart || optimising || optimisation.recommended.allocations.length === 0}
                  onClick={handleAddApprovedToCart}
                  className="px-6 py-3.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-black text-sm rounded-2xl inline-flex items-center gap-2 shadow-sm cursor-pointer"
                >
                  {addingToCart ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShoppingCart className="w-4 h-4" />}
                  <span>{addingToCart ? 'Adding...' : 'Approve & Add to Basket'}</span>
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
