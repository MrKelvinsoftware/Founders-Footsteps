"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Edit3, Trash2, Eye, EyeOff, X, Save, Check, Tag, RefreshCw } from "lucide-react";
import ImageUpload from "@/components/ImageUpload";
import { useAdminCms } from "@/lib/useAdminCms";

export type Deal = {
  id: string; title: string; slug: string; description: string; image: string;
  originalPrice: string; dealPrice: string; discount: number; isHotDeal: boolean;
  badge: string; startDate: string; endDate: string; isActive: boolean;
};

const SEED: Deal[] = [
  { id: "d1", title: "Greece Tour", slug: "greece-tour", description: "5 Days / 4 Nights in Santorini & Athens", originalPrice: "6300", dealPrice: "4410", discount: 30, image: "https://images.unsplash.com/photo-1516483638261-f4dbaf036963?w=1000&q=80", isHotDeal: true, badge: "Best Seller", startDate: "", endDate: "", isActive: true },
  { id: "d2", title: "Thailand Escape", slug: "thailand-escape", description: "6 Days / 5 Nights in Bangkok & Phuket", originalPrice: "5300", dealPrice: "3763", discount: 29, image: "https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?w=1000&q=80", isHotDeal: true, badge: "Hot Deal", startDate: "", endDate: "", isActive: true },
  { id: "d3", title: "Japan Discovery", slug: "japan-discovery", description: "7 Days / 6 Nights in Tokyo & Kyoto", originalPrice: "9200", dealPrice: "6348", discount: 31, image: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1000&q=80", isHotDeal: true, badge: "New Offer", startDate: "", endDate: "", isActive: true },
  { id: "d4", title: "Luxury Safari", slug: "luxury-safari", description: "8 Days / 7 Nights in Kenya & Tanzania", originalPrice: "17500", dealPrice: "13300", discount: 24, image: "https://images.unsplash.com/photo-1516426122078-c23e76319801?w=1000&q=80", isHotDeal: false, badge: "", startDate: "", endDate: "", isActive: true },
];

type CmsStore = { custom: Deal[]; hidden: string[] };
const DEFAULTS: CmsStore = { custom: [], hidden: [] };
const uid = () => `deal_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-");
const inp = "w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-rose-500";
const empty = (): Deal => ({ id: "", title: "", slug: "", description: "", image: "", originalPrice: "", dealPrice: "", discount: 0, isHotDeal: false, badge: "", startDate: "", endDate: "", isActive: true });

export default function AdminDealsPage() {
  const { data: cms, setData, save, saving, saved, loading } = useAdminCms<CmsStore>("admin-deals", DEFAULTS);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Deal>(empty());
  const [toast, setToast] = useState("");

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(""), 2200); };
  const all: Deal[] = [...cms.custom, ...SEED.filter((s) => !cms.custom.some((c) => c.id === s.id))];

  const onPrice = (k: "originalPrice" | "dealPrice", v: string) => {
    const nx = { ...form, [k]: v };
    const o = parseFloat(nx.originalPrice), d = parseFloat(nx.dealPrice);
    nx.discount = o > 0 && d > 0 && o > d ? Math.round((1 - d / o) * 100) : 0;
    setForm(nx);
  };

  const saveForm = async () => {
    if (!form.title.trim() || !form.dealPrice) { flash("Title and deal price required."); return; }
    const item: Deal = { ...form, id: form.id || uid(), slug: form.slug || slugify(form.title) };
    const isEdit = cms.custom.some((c) => c.id === item.id);
    const next: CmsStore = { ...cms, custom: isEdit ? cms.custom.map((c) => c.id === item.id ? item : c) : [item, ...cms.custom] };
    setData(next);
    await save(next);
    setOpen(false);
    flash(isEdit ? "Deal updated." : "Deal published.");
  };

  const toggleHide = async (id: string) => {
    const hidden = cms.hidden.includes(id) ? cms.hidden.filter((x) => x !== id) : [...cms.hidden, id];
    const next = { ...cms, hidden };
    setData(next); await save(next);
  };

  const del = async (id: string) => {
    if (!confirm("Delete this deal?")) return;
    const next = { ...cms, custom: cms.custom.filter((c) => c.id !== id), hidden: cms.hidden.filter((x) => x !== id) };
    setData(next); await save(next); flash("Deleted.");
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-2 border-slate-300 border-t-rose-500 rounded-full animate-spin" /></div>;

  return (
    <div className="min-h-screen bg-[#fafaf7]">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="p-2 rounded-lg hover:bg-slate-100"><ArrowLeft className="w-5 h-5 text-slate-600" /></Link>
            <div><p className="text-[10px] uppercase tracking-[0.28em] text-rose-600 font-semibold">Promotions</p><h1 className="font-display text-2xl text-slate-900 leading-none">Deals</h1></div>
          </div>
          <div className="flex items-center gap-2">
            {saved && <span className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-semibold"><Check className="w-3 h-3" /> Saved</span>}
            {saving && <RefreshCw className="w-4 h-4 animate-spin text-slate-400" />}
            <button onClick={() => { setForm(empty()); setOpen(true); }} className="px-4 py-2.5 rounded-full bg-slate-900 text-white text-sm font-semibold hover:bg-rose-500 flex items-center gap-2"><Plus className="w-4 h-4" /> New deal</button>
          </div>
        </div>
      </header>

      <main className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {all.map((d) => {
          const isCustom = cms.custom.some((c) => c.id === d.id);
          const isHidden = cms.hidden.includes(d.id);
          return (
            <div key={d.id} className={`group relative bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-xl transition ${isHidden ? "opacity-50" : ""}`}>
              <div className="relative aspect-[4/3] bg-slate-100">
                {d.image ? <img src={d.image} alt={d.title} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-gradient-to-br from-rose-100 to-slate-200 flex items-center justify-center"><Tag className="w-10 h-10 text-rose-300" /></div>}
                {d.discount > 0 && <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-rose-500 text-white text-xs font-bold">-{d.discount}%</span>}
                {d.badge && <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-slate-900/80 text-white text-[10px] font-bold uppercase tracking-wider">{d.badge}</span>}
                <div className="absolute bottom-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition">
                  <button onClick={() => { setForm({ ...d }); setOpen(true); }} className="w-8 h-8 rounded-full bg-white shadow flex items-center justify-center hover:bg-rose-500 hover:text-white"><Edit3 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => toggleHide(d.id)} className="w-8 h-8 rounded-full bg-white shadow flex items-center justify-center hover:bg-slate-900 hover:text-white">{isHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}</button>
                  {isCustom && <button onClick={() => del(d.id)} className="w-8 h-8 rounded-full bg-white shadow flex items-center justify-center hover:bg-red-500 hover:text-white"><Trash2 className="w-3.5 h-3.5" /></button>}
                </div>
              </div>
              <div className="p-4">
                <p className="text-[10px] uppercase tracking-widest text-slate-400">{isCustom ? "Custom" : "Default"}{isHidden ? " · hidden" : ""}</p>
                <h3 className="font-display text-lg text-slate-900 mt-0.5">{d.title}</h3>
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{d.description}</p>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="font-display text-lg text-rose-600">GH₵{parseFloat(d.dealPrice).toLocaleString()}</span>
                  <span className="text-slate-400 line-through text-sm">GH₵{parseFloat(d.originalPrice).toLocaleString()}</span>
                </div>
              </div>
            </div>
          );
        })}
      </main>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-xl bg-white h-full overflow-y-auto shadow-2xl">
            <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <div><p className="text-[10px] uppercase tracking-[0.28em] text-rose-600 font-semibold">{form.id && cms.custom.some((c) => c.id === form.id) ? "Edit" : "New"} deal</p><h2 className="font-display text-xl text-slate-900 leading-none mt-1">{form.title || "Untitled"}</h2></div>
              <button onClick={() => setOpen(false)} className="p-2 rounded-lg hover:bg-slate-100"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <ImageUpload value={form.image} onChange={(v) => setForm({ ...form, image: v })} label="Banner image" />
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-[10px] uppercase tracking-widest text-slate-500 font-semibold mb-1.5">Title</label>
                  <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value, slug: slugify(e.target.value) })} className={inp} placeholder="Greece Tour" />
                </div>
                <div className="col-span-2">
                  <label className="block text-[10px] uppercase tracking-widest text-slate-500 font-semibold mb-1.5">Description</label>
                  <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inp} placeholder="5 Days / 4 Nights" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-slate-500 font-semibold mb-1.5">Original Price (GH₵)</label>
                  <input value={form.originalPrice} onChange={(e) => onPrice("originalPrice", e.target.value)} className={inp} placeholder="6300" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-slate-500 font-semibold mb-1.5">Deal Price (GH₵)</label>
                  <input value={form.dealPrice} onChange={(e) => onPrice("dealPrice", e.target.value)} className={inp} placeholder="4410" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-slate-500 font-semibold mb-1.5">Badge Label</label>
                  <input value={form.badge} onChange={(e) => setForm({ ...form, badge: e.target.value })} className={inp} placeholder="Hot Deal" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-slate-500 font-semibold mb-1.5">Discount %</label>
                  <input value={form.discount} readOnly className={inp + " bg-slate-50"} />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-slate-500 font-semibold mb-1.5">Start Date</label>
                  <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className={inp} />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-slate-500 font-semibold mb-1.5">End Date</label>
                  <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className={inp} />
                </div>
              </div>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="checkbox" checked={form.isHotDeal} onChange={(e) => setForm({ ...form, isHotDeal: e.target.checked })} className="accent-rose-500 w-4 h-4" /> Hot deal</label>
                <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-rose-500 w-4 h-4" /> Active</label>
              </div>
            </div>
            <div className="sticky bottom-0 bg-white border-t border-slate-200 px-6 py-4 flex gap-3">
              <button onClick={() => setOpen(false)} className="flex-1 px-4 py-3 rounded-full border border-slate-200 text-slate-700 font-semibold">Cancel</button>
              <button onClick={saveForm} disabled={saving} className="flex-1 px-4 py-3 rounded-full bg-slate-900 text-white font-semibold hover:bg-rose-500 flex items-center justify-center gap-2 disabled:opacity-50">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save deal
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="fixed bottom-6 right-6 z-[60] bg-slate-900 text-white px-5 py-3 rounded-full shadow-xl flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> {toast}</div>}
    </div>
  );
}
