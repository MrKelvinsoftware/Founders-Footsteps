"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft, Plus, Search, Package, Edit3, Trash2, Eye, EyeOff, X,
  Save, Image as ImageIcon, Tag, Check, RefreshCw,
} from "lucide-react";
import { categories, products as seedProducts, type Product } from "@/lib/products";
import ImageUpload from "@/components/ImageUpload";

function uid(prefix = "cms"): string {
  const rand = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function slugify(s: string): string {
  return s.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-");
}

type FormState = {
  id: string;
  name: string;
  slug: string;
  category: string;
  brand: string;
  price: string;
  comparePrice: string;
  description: string;
  image: string;
  inStock: string;
  specs: { label: string; value: string }[];
};

const emptyForm = (): FormState => ({
  id: "",
  name: "",
  slug: "",
  category: "electronics",
  brand: "",
  price: "",
  comparePrice: "",
  description: "",
  image: "",
  inStock: "0",
  specs: [],
});

export default function AdminProductsPage() {
  const [custom, setCustom] = useState<Product[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<string>("all");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [toast, setToast] = useState<string>("");

  // Load products from server
  const loadProducts = useCallback(async () => {
    try {
      const res = await fetch("/api/cms/products", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.ok) {
        setCustom(data.products || []);
        setHidden(data.hidden || []);
      }
    } catch (e) {
      console.error("Failed to load products:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Save products to server
  const saveToServer = async (newCustom: Product[], newHidden: string[]) => {
    setSaving(true);
    try {
      const response = await fetch("/api/cms/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ products: newCustom, hidden: newHidden }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) {
        throw new Error(result.error || "The server rejected the catalogue update.");
      }
      return true;
    } catch (e) {
      console.error("Failed to save catalogue:", e);
      return false;
    } finally {
      setSaving(false);
    }
  };

  // Merge custom products with seed products
  const all = useMemo(() => {
    const hiddenSet = new Set(hidden);
    const customById = new Map(custom.map((c) => [c.id, c]));
    const seedById = new Map(seedProducts.map((s) => [s.id, s]));

    const visibleSeeds = seedProducts
      .filter((s) => !hiddenSet.has(s.id))
      .map((s) => (customById.has(s.id) ? { ...s, ...customById.get(s.id)! } : s));

    const newCustoms = custom.filter((c) => !seedById.has(c.id));

    return [...newCustoms, ...visibleSeeds];
  }, [custom, hidden]);

  const filtered = all.filter((p) => {
    if (catFilter !== "all" && p.category !== catFilter) return false;
    if (query && !(`${p.name} ${p.brand ?? ""}`.toLowerCase().includes(query.toLowerCase()))) return false;
    return true;
  });

  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(""), 2200);
  };

  const openNew = () => {
    setForm(emptyForm());
    setDrawerOpen(true);
  };

  /**
   * Quick stock increment/decrement — no full editor needed.
   *
   * The admin clicks + or − directly on the card. The product data, images
   * and everything else stay the same — only inStock changes. So restocking
   * never requires re-uploading photos or re-entering descriptions.
   */
  const adjustStock = async (product: Product, delta: number) => {
    const updated: Product = {
      ...product,
      inStock: Math.max(0, (product.inStock ?? 0) + delta),
    };

    // If it's a custom product, update it in the custom list.
    // If it's a seed product, create a custom override with just the new stock.
    const isCustom = custom.some((c) => c.id === product.id);
    let newCustom: Product[];
    if (isCustom) {
      newCustom = custom.map((c) => (c.id === product.id ? updated : c));
    } else {
      newCustom = [updated, ...custom];
    }

    const saved = await saveToServer(newCustom, hidden);
    if (!saved) {
      flash("Stock update failed. The saved catalogue was not changed.");
      return;
    }
    setCustom(newCustom);
    flash(`${product.name}: stock → ${updated.inStock}`);
  };

  const openEdit = (p: Product) => {
    setForm({
      id: p.id,
      name: p.name,
      slug: p.slug,
      category: p.category,
      brand: p.brand || "",
      price: p.price,
      comparePrice: p.comparePrice || "",
      description: p.description,
      image: p.images[0] || "",
      inStock: String(p.inStock ?? 0),
      specs: p.specs ? p.specs.map((s) => ({ ...s })) : [],
    });
    setDrawerOpen(true);
  };

  const onNameChange = (v: string) => {
    setForm((f) => ({
      ...f,
      name: v,
      slug: f.id && custom.some((c) => c.id === f.id) ? f.slug : slugify(v),
    }));
  };

  const save = async () => {
    const numericPrice = Number(form.price.replace(/,/g, ""));
    const numericStock = Number(form.inStock);
    if (!form.name.trim() || !form.price.trim() || !form.image) {
      flash("Name, price and image are required.");
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      flash("Enter a valid product price greater than zero.");
      return;
    }
    if (!Number.isSafeInteger(numericStock) || numericStock < 0) {
      flash("Stock must be a non-negative whole number.");
      return;
    }

    const payload: Product = {
      id: form.id || uid("prd"),
      name: form.name.trim(),
      slug: form.slug || slugify(form.name),
      category: form.category,
      brand: form.brand || undefined,
      price: form.price,
      comparePrice: form.comparePrice || undefined,
      description: form.description,
      images: [form.image],
      inStock: Math.max(0, parseInt(form.inStock, 10) || 0),
      specs: form.specs.filter((s) => s.label && s.value),
    };

    let newCustom: Product[];
    const existingIdx = custom.findIndex((c) => c.id === payload.id);
    
    if (existingIdx >= 0) {
      newCustom = [...custom];
      newCustom[existingIdx] = payload;
    } else {
      newCustom = [payload, ...custom];
    }

    const saved = await saveToServer(newCustom, hidden);
    if (!saved) {
      flash("Save failed. Please retry; the catalogue was not changed.");
      return;
    }
    setCustom(newCustom);
    setDrawerOpen(false);
    flash("Saved and synced to live catalogue!");
  };

  const onDelete = async (p: Product) => {
    if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    const newCustom = custom.filter((c) => c.id !== p.id);
    const saved = await saveToServer(newCustom, hidden);
    if (!saved) {
      flash("Delete failed. The catalogue was not changed.");
      return;
    }
    setCustom(newCustom);
    flash("Deleted.");
  };

  const onHide = async (p: Product) => {
    let newHidden: string[];
    if (hidden.includes(p.id)) {
      newHidden = hidden.filter((x) => x !== p.id);
    } else {
      newHidden = [...hidden, p.id];
    }
    const saved = await saveToServer(custom, newHidden);
    if (!saved) {
      flash("Visibility update failed. The catalogue was not changed.");
      return;
    }
    setHidden(newHidden);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#eaeef5] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-slate-300 border-t-slate-900 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#eaeef5]">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="p-2 rounded-lg hover:bg-slate-100"><ArrowLeft className="w-5 h-5 text-slate-600" /></Link>
            <div>
              <p className="text-[10px] uppercase tracking-[0.28em] text-orange-600 font-semibold">Catalogue</p>
              <h1 className="font-display text-2xl text-slate-900 leading-none">Products</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {saving && <RefreshCw className="w-4 h-4 text-orange-500 animate-spin" />}
            <span className="text-xs text-slate-500 hidden md:block">{all.length} live · {custom.length} custom</span>
            <button onClick={openNew} className="px-4 py-2.5 rounded-full bg-slate-900 text-white text-sm font-semibold hover:bg-orange-500 flex items-center gap-2">
              <Plus className="w-4 h-4" /> New product
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 px-6 py-3 border-t border-slate-100">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search catalogue…" className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-100 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-orange-200" />
          </div>
          <div className="flex gap-1 overflow-x-auto">
            <button onClick={() => setCatFilter("all")} className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${catFilter === "all" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"}`}>All</button>
            {categories.map((c) => (
              <button key={c.id} onClick={() => setCatFilter(c.id)} className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${catFilter === c.id ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"}`}>{c.icon} {c.name}</button>
            ))}
          </div>
        </div>
      </header>

      <main className="p-6">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filtered.map((p) => {
            const isCustom = custom.some((c) => c.id === p.id);
            const isHidden = hidden.includes(p.id);
            return (
              <div key={p.id} className={`group relative bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-xl transition-all ${isHidden ? "opacity-50" : ""}`}>
                <div className="relative aspect-square bg-slate-100">
                  <img src={p.images?.[0] ?? ""} alt={p.name} className="w-full h-full object-cover" />
                  <div className="absolute top-2 left-2 flex gap-1">
                    {isCustom && <span className="px-2 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-bold uppercase tracking-wider">Custom</span>}
                    {isHidden && <span className="px-2 py-0.5 rounded-full bg-slate-900 text-white text-[10px] font-bold uppercase tracking-wider">Hidden</span>}
                  </div>
                  <div className="absolute top-2 right-2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEdit(p)} title="Edit" className="w-8 h-8 rounded-full bg-white shadow flex items-center justify-center hover:bg-orange-500 hover:text-white"><Edit3 className="w-3.5 h-3.5" /></button>
                    <button onClick={() => onHide(p)} title={isHidden ? "Show" : "Hide"} className="w-8 h-8 rounded-full bg-white shadow flex items-center justify-center hover:bg-slate-900 hover:text-white">{isHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}</button>
                    {isCustom && <button onClick={() => onDelete(p)} title="Delete" className="w-8 h-8 rounded-full bg-white shadow flex items-center justify-center hover:bg-red-500 hover:text-white"><Trash2 className="w-3.5 h-3.5" /></button>}
                  </div>
                </div>
                <div className="p-3">
                  <p className="text-[10px] uppercase tracking-widest text-slate-400">{categories.find((c) => c.id === p.category)?.name}</p>
                  <p className="text-sm font-semibold text-slate-900 line-clamp-1 mt-0.5">{p.name}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="font-display text-base text-orange-600">GH₵{parseFloat(p.price).toLocaleString()}</span>
                    <div className="flex items-center gap-1.5">
                      {/* Quick stock adjustment — no need to open the full editor */}
                      <button
                        onClick={(e) => { e.stopPropagation(); adjustStock(p, -1); }}
                        disabled={(p.inStock ?? 0) <= 0}
                        title="Remove 1 unit"
                        className="w-8 h-8 rounded-lg bg-slate-200 text-slate-700 text-base font-black hover:bg-red-100 hover:text-red-600 transition-colors disabled:opacity-30 flex items-center justify-center"
                      >−</button>
                      <span className={`text-sm font-black tabular-nums min-w-[32px] text-center ${
                        (p.inStock ?? 0) <= 0 ? "text-red-600" : (p.inStock ?? 0) <= 3 ? "text-amber-600" : "text-slate-900"
                      }`}>
                        {p.inStock ?? 0}
                      </span>
                      <button
                        onClick={(e) => { e.stopPropagation(); adjustStock(p, 1); }}
                        title="Add 1 unit"
                        className="w-8 h-8 rounded-lg bg-slate-200 text-slate-700 text-base font-black hover:bg-emerald-100 hover:text-emerald-600 transition-colors flex items-center justify-center"
                      >+</button>
                    </div>
                  </div>
                  {(p.inStock ?? 0) <= 0 && (
                    <div className="mt-1.5 flex items-center gap-1 text-[10px] font-bold text-red-600 bg-red-50 rounded px-2 py-1">
                      <span>⚠</span> OUT OF STOCK — restock or mark hidden
                    </div>
                  )}
                  {(p.inStock ?? 0) > 0 && (p.inStock ?? 0) <= 3 && (
                    <div className="mt-1.5 flex items-center gap-1 text-[10px] font-bold text-amber-600 bg-amber-50 rounded px-2 py-1">
                      <span>⚡</span> LOW STOCK — only {p.inStock} left
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-full max-w-xl bg-white h-full overflow-y-auto shadow-2xl animate-[slideInRight_.3s_ease]">
            <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.28em] text-orange-600 font-semibold">{form.id && custom.some((c) => c.id === form.id) ? "Edit" : "New"} product</p>
                <h2 className="font-display text-xl text-slate-900 leading-none mt-1">{form.name || "Untitled"}</h2>
              </div>
              <button onClick={() => setDrawerOpen(false)} className="p-2 rounded-lg hover:bg-slate-100"><X className="w-5 h-5 text-slate-600" /></button>
            </div>

            <div className="p-6 space-y-5">
              <ImageUpload value={form.image} onChange={(v) => setForm({ ...form, image: v })} label="Product image" hint="Square works best. Auto-resized." />

              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="text-xs font-semibold uppercase tracking-widest text-slate-700 block mb-1.5">Name</label>
                  <input value={form.name} onChange={(e) => onNameChange(e.target.value)} className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-orange-500" placeholder="e.g. Air Fryer 5.5L Digital" />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-widest text-slate-700 block mb-1.5">Category</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-orange-500">
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-widest text-slate-700 block mb-1.5">Brand</label>
                  <input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-orange-500" placeholder="e.g. Samsung" />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-widest text-slate-700 block mb-1.5">Price (GH₵)</label>
                  <input value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-orange-500" placeholder="899" />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-widest text-slate-700 block mb-1.5">Compare price</label>
                  <input value={form.comparePrice} onChange={(e) => setForm({ ...form, comparePrice: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-orange-500" placeholder="1199" />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-widest text-slate-700 block mb-1.5">Stock</label>
                  <input value={form.inStock} onChange={(e) => setForm({ ...form, inStock: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-orange-500" placeholder="Enter actual quantity" />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-widest text-slate-700 block mb-1.5">Description</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={4} className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-orange-500 resize-none" placeholder="Describe the item — features, warranty, what's in the box…" />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold uppercase tracking-widest text-slate-700 flex items-center gap-1"><Tag className="w-3 h-3" /> Specifications</label>
                  <button type="button" onClick={() => setForm({ ...form, specs: [...form.specs, { label: "", value: "" }] })} className="text-xs text-orange-600 font-semibold hover:text-orange-700">+ Add row</button>
                </div>
                <div className="space-y-2">
                  {form.specs.map((s, i) => (
                    <div key={i} className="flex gap-2">
                      <input value={s.label} onChange={(e) => { const n = [...form.specs]; n[i] = { ...n[i], label: e.target.value }; setForm({ ...form, specs: n }); }} placeholder="Label (e.g. Capacity)" className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-orange-500" />
                      <input value={s.value} onChange={(e) => { const n = [...form.specs]; n[i] = { ...n[i], value: e.target.value }; setForm({ ...form, specs: n }); }} placeholder="Value (e.g. 5.5L)" className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-orange-500" />
                      <button type="button" onClick={() => setForm({ ...form, specs: form.specs.filter((_, j) => j !== i) })} className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50"><X className="w-4 h-4" /></button>
                    </div>
                  ))}
                  {form.specs.length === 0 && <p className="text-xs text-slate-400">No specs yet. Add key/value rows to show on the product page.</p>}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-widest text-slate-700 block mb-2 flex items-center gap-1"><ImageIcon className="w-3 h-3" /> Live preview</label>
                <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white max-w-[220px]">
                  <div className="aspect-square bg-slate-100">{form.image && <img src={form.image} alt="" className="w-full h-full object-cover" />}</div>
                  <div className="p-3">
                    <p className="text-[10px] uppercase tracking-widest text-slate-400">{categories.find((c) => c.id === form.category)?.name}</p>
                    <p className="text-sm font-semibold text-slate-900 line-clamp-2 h-10 mt-0.5">{form.name || "Product name"}</p>
                    <p className="text-orange-600 font-bold mt-1">GH₵{parseFloat(form.price || "0").toLocaleString()}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 bg-white border-t border-slate-200 px-6 py-4 flex gap-3">
              <button onClick={() => setDrawerOpen(false)} className="flex-1 px-4 py-3 rounded-full border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50">Cancel</button>
              <button onClick={save} disabled={saving} className="flex-1 px-4 py-3 rounded-full bg-slate-900 text-white font-semibold hover:bg-orange-500 flex items-center justify-center gap-2 disabled:opacity-50">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save & publish
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-[60] bg-slate-900 text-white px-5 py-3 rounded-full shadow-xl flex items-center gap-2 animate-[rise_.3s_ease]">
          <Check className="w-4 h-4 text-emerald-400" /> {toast}
        </div>
      )}

      <style jsx global>{`
        @keyframes slideInRight { from { transform: translateX(100%); } to { transform: translateX(0); } }
      `}</style>
    </div>
  );
}
