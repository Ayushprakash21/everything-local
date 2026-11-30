import React, { useEffect, useState } from 'react';
import { request } from '../../api/client';
import { UtensilsCrossed, Plus, Upload, Eye, EyeOff, Save, Trash2 } from 'lucide-react';

interface FoodCat {
  id: string;
  name: string;
  slug: string;
  imageUrl: string;
  keywords: string;
  isVeg: number | boolean;
  displayOrder: number;
  isActive: number | boolean;
}

export const AdminFoodCategoriesView: React.FC = () => {
  const [categories, setCategories] = useState<FoodCat[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newKeywords, setNewKeywords] = useState('');
  const [newIsVeg, setNewIsVeg] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await request<{ categories: FoodCat[] }>('/admin/console/food-categories');
      setCategories(res.categories || []);
    } catch (e: any) {
      setMsg(e?.message || 'Could not load food categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await request('/admin/console/food-categories', {
      method: 'POST',
      body: JSON.stringify({
        name: newName.trim(),
        keywords: newKeywords.trim() || newName.trim().toLowerCase(),
        isVeg: newIsVeg,
        displayOrder: categories.length + 1,
      }),
    });
    setNewName('');
    setNewKeywords('');
    await load();
    setMsg('Food category created');
  };

  const handleUpdate = async (cat: FoodCat, patch: Partial<FoodCat>) => {
    await request(`/admin/console/food-categories/${cat.id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await load();
  };

  const handleUploadImage = async (catId: string, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    await request(`/admin/console/food-categories/${catId}/image`, { method: 'POST', body: fd });
    await load();
    setMsg('Category image updated in R2');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-orange-500 text-white flex items-center justify-center">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900">Food Categories &amp; Dishes ({categories.length})</h2>
            <p className="text-xs text-slate-500">Manage all 48 Food categories, display order, R2 images, and visibility.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setPreviewOpen((p) => !p)}
          className="px-4 py-2 rounded-xl bg-zinc-900 text-white text-xs font-black cursor-pointer"
        >
          {previewOpen ? 'Hide Dark Grid Preview' : 'Preview Dark Grid'}
        </button>
      </div>

      {msg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-2.5 rounded-2xl text-xs font-bold">
          {msg}
        </div>
      )}

      {previewOpen && (
        <div className="bg-[#161618] text-white rounded-3xl p-5 space-y-3">
          <h3 className="text-sm font-black">Customer Dark Sheet Preview (Active Categories)</h3>
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3 max-h-80 overflow-y-auto">
            {categories
              .filter((c) => Boolean(c.isActive))
              .map((c) => (
                <div key={c.id} className="flex flex-col items-center text-center">
                  <img src={c.imageUrl} alt={c.name} className="w-14 h-14 rounded-full object-cover bg-zinc-800" />
                  <span className="mt-1 text-[10px] font-semibold text-zinc-200 line-clamp-1">{c.name}</span>
                </div>
              ))}
          </div>
        </div>
      )}

      <form onSubmit={handleCreate} className="bg-white rounded-3xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-5 gap-2">
        <input
          type="text"
          placeholder="Category name (e.g. Dal Bafla)"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          className="sm:col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-xs"
        />
        <input
          type="text"
          placeholder="Search keywords"
          value={newKeywords}
          onChange={(e) => setNewKeywords(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
        />
        <label className="flex items-center gap-2 text-xs font-bold text-slate-700 px-2">
          <input type="checkbox" checked={newIsVeg} onChange={(e) => setNewIsVeg(e.target.checked)} />
          <span>Pure Veg</span>
        </label>
        <button
          type="submit"
          className="rounded-xl bg-emerald-700 text-white text-xs font-black px-3 py-2 inline-flex items-center justify-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Category</span>
        </button>
      </form>

      <div className="bg-white rounded-3xl border border-slate-200 divide-y divide-slate-100">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading food categories...</div>
        ) : (
          categories.map((cat) => (
            <div key={cat.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img src={cat.imageUrl} alt={cat.name} className="w-11 h-11 rounded-full object-cover bg-zinc-900 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-black text-slate-900">{cat.name}</div>
                  <div className="text-[11px] text-slate-500 truncate">
                    #{cat.displayOrder} • /{cat.slug} • {cat.isVeg ? 'Veg' : 'Mixed/Non-Veg'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <label className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer inline-flex items-center gap-1">
                  <Upload className="w-3 h-3" />
                  <span>Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadImage(cat.id, f);
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => handleUpdate(cat, { isActive: !cat.isActive })}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1 ${
                    cat.isActive ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {cat.isActive ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  <span>{cat.isActive ? 'Visible' : 'Hidden'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdate(cat, { displayOrder: Math.max(1, cat.displayOrder - 1) })}
                  className="px-2 py-1.5 rounded-xl bg-slate-100 text-xs font-bold cursor-pointer"
                  title="Move up"
                >
                  ↑
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
