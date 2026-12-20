"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft, Plus, Search, Building2, Edit3, Trash2, Eye, EyeOff,
  X, Save, Check, MapPin, Bed, Bath, Car, Ruler, RefreshCw, Home, Tag
} from "lucide-react";
import ImageUpload from "@/components/ImageUpload";
import { adminFetch } from "@/lib/adminFetch";
import type { Property } from "@/app/api/admin/properties/route";

const UID = () => `prop_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
const emptyProp = (): Property => ({
  id: "", title: "", type: "sale", propertyType: "house",
  price: 0, pricePeriod: "total", location: "", address: "", description: "",
  bedrooms: 0, bathrooms: 0, size: 0, floors: 1, parking: 0,
  images: [], features: [], status: "available", isNew: true, isFeatured: false,
  agent: "", agentPhone: "", createdAt: "", updatedAt: "",
});

const PROP_TYPES = ["apartment", "house", "commercial", "land", "office", "warehouse"] as const;
const FEATURES = ["Swimming Pool", "Garden", "Security", "Generator", "Solar Power", "Gym", "CCTV", "Water Supply", "Gated Community", "Furnished", "Air Conditioning", "Parking Lot", "Storage", "Elevator", "Balcony", "Terrace"];

export default function AdminPropertiesPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState<Property>(emptyProp());
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [toast, setToast] = useState("");

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(""), 2500); };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/admin/properties?admin=1", { credentials: "include", cache: "no-store" });
      const d = await r.json();
      if (d.ok) setProperties(d.data || []);
    } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = properties.filter(p => {
    if (filterType !== "all" && p.type !== filterType) return false;
    if (search && !`${p.title} ${p.location}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const save = async () => {
    if (!form.title || !form.location || !form.price) { flash("Title, location and price required"); return; }
    setSaving(true);
    try {
      const item = { ...form, id: form.id || UID() };
      await adminFetch("/api/admin/properties", {
        method: "POST",
        body: JSON.stringify({ action: "upsert", property: item }),
      });
      setDrawerOpen(false);
      await load();
      flash(form.id ? "Property updated ✓" : "Property listed ✓");
      setSaved(true); setTimeout(() => setSaved(false), 2000);
    } catch { flash("Error saving property"); } finally { setSaving(false); }
  };

  const del = async (id: string, title: string) => {
    if (!confirm(`Remove "${title}"?`)) return;
    await adminFetch("/api/admin/properties", { method: "POST", body: JSON.stringify({ action: "delete", id }) });
    await load(); flash("Removed.");
  };

  const toggleFeature = (f: string) => {
    setForm(p => ({ ...p, features: p.features.includes(f) ? p.features.filter(x => x !== f) : [...p.features, f] }));
  };

  const inp = "w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10";

  return (
    <div className="min-h-screen bg-[#eaeef5]">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="p-2 rounded-lg hover:bg-slate-100"><ArrowLeft className="w-5 h-5 text-slate-600" /></Link>
            <div>
              <p className="text-[10px] uppercase tracking-[0.28em] text-blue-600 font-semibold">Real Estate</p>
              <h1 className="font-display text-2xl text-slate-900 leading-none">Properties</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {saved && <span className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-semibold"><Check className="w-3 h-3" /> Saved</span>}
            <span className="text-xs text-slate-500 hidden md:block">{properties.length} listings</span>
            <button onClick={() => { setForm(emptyProp()); setDrawerOpen(true); }} className="px-4 py-2.5 rounded-full bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 flex items-center gap-2"><Plus className="w-4 h-4" /> Add Property</button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 px-6 py-3 border-t border-slate-100">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search title, location…" className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-100 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-200" />
          </div>
          {["all", "sale", "rent"].map(t => (
            <button key={t} onClick={() => setFilterType(t)} className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${filterType === t ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-700"}`}>
              {t === "all" ? "All" : t === "sale" ? "🏷️ For Sale" : "🔑 For Rent"}
            </button>
          ))}
        </div>
      </header>

      <main className="p-6">
        {loading ? (
          <div className="py-20 text-center"><RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-400" /></div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-3xl border-2 border-dashed border-slate-200 py-20 text-center">
            <Building2 className="w-14 h-14 text-slate-300 mx-auto mb-4" />
            <h3 className="font-display text-2xl text-slate-900 mb-2">No properties listed</h3>
            <p className="text-slate-500 max-w-sm mx-auto mb-5">Add properties for rent or sale — clients will be able to browse, view specs, and submit enquiries.</p>
            <button onClick={() => { setForm(emptyProp()); setDrawerOpen(true); }} className="px-5 py-2.5 rounded-full bg-blue-600 text-white font-semibold hover:bg-blue-700 text-sm">Add First Property</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map(p => (
              <div key={p.id} className={`group bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-xl transition-all ${p.status !== "available" ? "opacity-60" : ""}`}>
                <div className="relative aspect-[4/3] bg-slate-100">
                  {p.images?.[0] ? (
                    <img src={p.images[0]} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-blue-100 to-slate-200 flex items-center justify-center">
                      <Building2 className="w-12 h-12 text-slate-400" />
                    </div>
                  )}
                  <div className="absolute top-3 left-3 flex gap-1.5">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold text-white ${p.type === "rent" ? "bg-blue-600" : "bg-orange-500"}`}>
                      {p.type === "rent" ? "FOR RENT" : "FOR SALE"}
                    </span>
                    {p.isNew && <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500 text-white">NEW</span>}
                    {p.isFeatured && <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500 text-white">⭐ FEATURED</span>}
                    {p.status !== "available" && <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-700 text-white capitalize">{p.status.replace("_", " ")}</span>}
                  </div>
                  <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => { setForm({ ...p }); setDrawerOpen(true); }} className="w-8 h-8 rounded-full bg-white shadow flex items-center justify-center hover:bg-blue-500 hover:text-white transition-colors"><Edit3 className="w-3.5 h-3.5" /></button>
                    <button onClick={() => del(p.id, p.title)} className="w-8 h-8 rounded-full bg-white shadow flex items-center justify-center hover:bg-red-500 hover:text-white transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
                <div className="p-4">
                  <p className="text-xs text-slate-500 flex items-center gap-1 mb-1"><MapPin className="w-3 h-3" /> {p.location}</p>
                  <h3 className="font-display text-base text-slate-900 mb-2 leading-tight">{p.title}</h3>
                  <div className="flex flex-wrap gap-2 text-xs text-slate-500 mb-3">
                    {p.bedrooms !== undefined && p.bedrooms > 0 && <span className="flex items-center gap-1"><Bed className="w-3 h-3" /> {p.bedrooms} bed</span>}
                    {p.bathrooms !== undefined && p.bathrooms > 0 && <span className="flex items-center gap-1"><Bath className="w-3 h-3" /> {p.bathrooms} bath</span>}
                    {p.size && p.size > 0 && <span className="flex items-center gap-1"><Ruler className="w-3 h-3" /> {p.size} sqm</span>}
                    {p.parking && p.parking > 0 && <span className="flex items-center gap-1"><Car className="w-3 h-3" /> {p.parking} car{p.parking > 1 ? "s" : ""}</span>}
                    <span className="flex items-center gap-1"><Home className="w-3 h-3" /> <span className="capitalize">{p.propertyType}</span></span>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-end justify-between">
                    <div>
                      <p className="font-bold text-slate-900 text-lg">GH₵{p.price.toLocaleString()}</p>
                      {p.type === "rent" && p.pricePeriod && <p className="text-xs text-slate-500">/{p.pricePeriod === "monthly" ? "month" : p.pricePeriod === "yearly" ? "year" : "total"}</p>}
                    </div>
                    <span className={`px-2 py-1 rounded-full text-[10px] font-semibold capitalize ${p.status === "available" ? "bg-emerald-100 text-emerald-700" : p.status === "sold" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}>
                      {p.status.replace("_", " ")}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-full max-w-2xl bg-white h-full overflow-y-auto shadow-2xl">
            <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-blue-600 font-semibold">{form.id ? "Edit" : "New"} Listing</p>
                <h2 className="font-display text-xl text-slate-900">{form.title || "Untitled Property"}</h2>
              </div>
              <button onClick={() => setDrawerOpen(false)} className="p-2 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-5">
              {/* Type */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">Listing Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(["sale", "rent"] as const).map(t => (
                      <button key={t} type="button" onClick={() => setForm(p => ({...p, type: t}))}
                        className={`py-2.5 rounded-xl border-2 text-sm font-semibold capitalize transition-all ${form.type === t ? "border-blue-500 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-600 hover:border-slate-300"}`}>
                        {t === "sale" ? "🏷️ For Sale" : "🔑 For Rent"}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">Property Type</label>
                  <select value={form.propertyType} onChange={e => setForm(p => ({...p, propertyType: e.target.value as Property["propertyType"]}))} className={inp}>
                    {PROP_TYPES.map(t => <option key={t} value={t} className="capitalize">{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">Title *</label>
                <input required value={form.title} onChange={e => setForm(p => ({...p, title: e.target.value}))} className={inp} placeholder="e.g. 3-Bedroom Executive House in East Legon" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">Location *</label>
                  <input required value={form.location} onChange={e => setForm(p => ({...p, location: e.target.value}))} className={inp} placeholder="East Legon, Accra" />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">Full Address</label>
                  <input value={form.address || ""} onChange={e => setForm(p => ({...p, address: e.target.value}))} className={inp} placeholder="Street address (optional)" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">Price (GH₵) *</label>
                  <input type="number" required value={form.price || ""} onChange={e => setForm(p => ({...p, price: parseFloat(e.target.value) || 0}))} className={inp} placeholder="850000" />
                </div>
                {form.type === "rent" && (
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">Per</label>
                    <select value={form.pricePeriod} onChange={e => setForm(p => ({...p, pricePeriod: e.target.value as Property["pricePeriod"]}))} className={inp}>
                      <option value="monthly">Month</option>
                      <option value="yearly">Year</option>
                      <option value="total">Total</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-4 gap-3">
                {[
                  { key: "bedrooms", label: "Beds" },
                  { key: "bathrooms", label: "Baths" },
                  { key: "size", label: "Size (sqm)" },
                  { key: "parking", label: "Parking" },
                ].map(f => (
                  <div key={f.key}>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">{f.label}</label>
                    <input type="number" value={(form as Record<string, unknown>)[f.key] as number || ""} onChange={e => setForm(p => ({...p, [f.key]: parseInt(e.target.value) || 0}))} className={inp} placeholder="0" />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">Description</label>
                <textarea value={form.description} onChange={e => setForm(p => ({...p, description: e.target.value}))} rows={4} className={`${inp} resize-none`} placeholder="Describe the property — layout, finishes, neighbourhood, transport links…" />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">Features</label>
                <div className="flex flex-wrap gap-2">
                  {FEATURES.map(f => (
                    <button key={f} type="button" onClick={() => toggleFeature(f)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${form.features.includes(f) ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">Photos</label>
                <ImageUpload value={form.images?.[0] || ""} onChange={url => setForm(p => ({...p, images: url ? [url, ...(p.images || []).slice(1)] : (p.images || []).slice(1)}))} label="Main Photo" hint="High quality exterior or interior photo" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">Agent Name</label>
                  <input value={form.agent || ""} onChange={e => setForm(p => ({...p, agent: e.target.value}))} className={inp} placeholder="Kwame Mensah" />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">Agent Phone</label>
                  <input type="tel" value={form.agentPhone || ""} onChange={e => setForm(p => ({...p, agentPhone: e.target.value}))} className={inp} placeholder="0244..." />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">Status</label>
                  <select value={form.status} onChange={e => setForm(p => ({...p, status: e.target.value as Property["status"]}))} className={inp}>
                    <option value="available">Available</option>
                    <option value="under_offer">Under Offer</option>
                    <option value="rented">Rented</option>
                    <option value="sold">Sold</option>
                  </select>
                </div>
                <div className="flex items-end gap-4 pb-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form.isNew || false} onChange={e => setForm(p => ({...p, isNew: e.target.checked}))} className="w-4 h-4 accent-blue-600 rounded" />
                    <span className="text-sm text-slate-700">Mark as New</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form.isFeatured || false} onChange={e => setForm(p => ({...p, isFeatured: e.target.checked}))} className="w-4 h-4 accent-amber-500 rounded" />
                    <span className="text-sm text-slate-700">Featured</span>
                  </label>
                </div>
              </div>
            </div>
            <div className="sticky bottom-0 bg-white border-t border-slate-200 px-6 py-4 flex gap-3">
              <button onClick={() => setDrawerOpen(false)} className="flex-1 py-3 rounded-full border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50">Cancel</button>
              <button onClick={save} disabled={saving} className="flex-1 py-3 rounded-full bg-blue-600 text-white font-semibold hover:bg-blue-700 flex items-center justify-center gap-2 disabled:opacity-50">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} {form.id ? "Update" : "Publish"} Listing
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-[60] bg-slate-900 text-white px-5 py-3 rounded-full shadow-xl flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" /> {toast}
        </div>
      )}
    </div>
  );
}
