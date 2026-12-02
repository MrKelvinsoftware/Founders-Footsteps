"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft, Plus, Search, FileText, Send, CheckCircle2, XCircle,
  Clock, Eye, Edit3, Trash2, RefreshCw, X, Download, AlertCircle,
  Printer, ChevronRight, Package, User, Calendar, DollarSign, Check,
} from "lucide-react";
import { adminFetch } from "@/lib/adminFetch";

// ── Types ─────────────────────────────────────────────────────────────────
type QuotationStatus = "draft" | "sent" | "viewed" | "approved" | "rejected" | "expired" | "invoiced";

type QuotationItem = {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
};

type Quotation = {
  id: string;
  reference: string;
  title: string;
  description?: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  category: string;
  items: QuotationItem[];
  subtotal: number;
  discount?: number;
  tax?: number;
  total: number;
  currency: string;
  status: QuotationStatus;
  validUntil: string;
  notes?: string;
  terms?: string;
  createdAt: string;
  updatedAt: string;
};

// We store quotations in the CMS as a JSON blob (same pattern as shipments/cars/trips)
const SLUG = "admin-quotations";
type Store = { quotations: Quotation[] };
const EMPTY_STORE: Store = { quotations: [] };

// ── Status config ─────────────────────────────────────────────────────────
const STATUS: Record<QuotationStatus, { label: string; style: string; icon: React.ReactNode }> = {
  draft:    { label: "Draft",    style: "bg-slate-100 text-slate-600",      icon: <Edit3 className="w-3 h-3" /> },
  sent:     { label: "Sent",     style: "bg-blue-100 text-blue-700",        icon: <Send className="w-3 h-3" /> },
  viewed:   { label: "Viewed",   style: "bg-amber-100 text-amber-700",      icon: <Eye className="w-3 h-3" /> },
  approved: { label: "Approved", style: "bg-emerald-100 text-emerald-700",  icon: <CheckCircle2 className="w-3 h-3" /> },
  rejected: { label: "Rejected", style: "bg-red-100 text-red-700",          icon: <XCircle className="w-3 h-3" /> },
  expired:  { label: "Expired",  style: "bg-orange-100 text-orange-700",    icon: <Clock className="w-3 h-3" /> },
  invoiced: { label: "Invoiced", style: "bg-purple-100 text-purple-700",    icon: <FileText className="w-3 h-3" /> },
};

const CATEGORIES = ["General", "Construction", "Technology", "Events", "Graphic Design", "Logistics", "Travel", "Other"];

// ── Helpers ───────────────────────────────────────────────────────────────
function generateRef(): string {
  const d = new Date();
  const y = String(d.getFullYear()).slice(-2);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const rand = Math.floor(Math.random() * 9000 + 1000);
  return `FF-QT-${y}${m}-${rand}`;
}

const emptyItem = (): QuotationItem => ({ description: "", quantity: 1, unitPrice: 0, total: 0 });

const emptyQuotation = (): Omit<Quotation, "id" | "reference" | "createdAt" | "updatedAt"> => ({
  title: "",
  description: "",
  customerName: "",
  customerEmail: "",
  customerPhone: "",
  category: "General",
  items: [emptyItem()],
  subtotal: 0,
  discount: 0,
  tax: 0,
  total: 0,
  currency: "GHS",
  status: "draft",
  validUntil: new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0],
  notes: "",
  terms: "• This quotation is valid for 30 days.\n• A 50% deposit is required to commence work.\n• Final payment is due upon completion.\n• Prices are subject to change if scope of work changes.",
});

// ── Main component ─────────────────────────────────────────────────────────
export default function AdminQuotationsPage() {
  const [store, setStore] = useState<Store>(EMPTY_STORE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [query, setQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [viewing, setViewing] = useState<Quotation | null>(null);
  const [toast, setToast] = useState("");
  const [form, setForm] = useState<Omit<Quotation, "id" | "reference" | "createdAt" | "updatedAt">>(emptyQuotation());
  const [editingId, setEditingId] = useState<string | null>(null);

  const flash = (msg: string) => { setToast(msg); setTimeout(() => setToast(""), 3000); };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/cms?slug=${SLUG}`);
      const data = await res.json();
      if (data.ok && data.data) setStore(data.data as Store);
    } catch { /* use empty store */ }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const persist = async (next: Store) => {
    setSaving(true);
    try {
      await adminFetch("/api/admin/cms", {
        method: "POST",
        body: JSON.stringify({ slug: SLUG, title: "Quotations", data: next }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch { flash("Save failed"); }
    setSaving(false);
  };

  // ── Item calculations ───────────────────────────────────────────────────
  const recalcItems = (items: QuotationItem[]): QuotationItem[] =>
    items.map((i) => ({ ...i, total: parseFloat((i.quantity * i.unitPrice).toFixed(2)) }));

  const calcTotals = (items: QuotationItem[], discount = 0, tax = 0) => {
    const subtotal = items.reduce((s, i) => s + i.total, 0);
    const discountAmt = (discount / 100) * subtotal;
    const afterDiscount = subtotal - discountAmt;
    const taxAmt = (tax / 100) * afterDiscount;
    const total = afterDiscount + taxAmt;
    return { subtotal: parseFloat(subtotal.toFixed(2)), total: parseFloat(total.toFixed(2)) };
  };

  const updateItem = (idx: number, field: keyof QuotationItem, value: string | number) => {
    const items = recalcItems(form.items.map((item, i) => i === idx ? { ...item, [field]: typeof value === "string" ? parseFloat(value) || value : value } : item));
    const { subtotal, total } = calcTotals(items, form.discount, form.tax);
    setForm((f) => ({ ...f, items, subtotal, total }));
  };

  const addItem = () => {
    const items = [...form.items, emptyItem()];
    setForm((f) => ({ ...f, items }));
  };

  const removeItem = (idx: number) => {
    const items = recalcItems(form.items.filter((_, i) => i !== idx));
    const { subtotal, total } = calcTotals(items, form.discount, form.tax);
    setForm((f) => ({ ...f, items, subtotal, total }));
  };

  const updateDiscount = (val: number) => {
    const { subtotal, total } = calcTotals(form.items, val, form.tax);
    setForm((f) => ({ ...f, discount: val, subtotal, total }));
  };

  const updateTax = (val: number) => {
    const { subtotal, total } = calcTotals(form.items, form.discount, val);
    setForm((f) => ({ ...f, tax: val, subtotal, total }));
  };

  // ── Save quotation ────────────────────────────────────────────────────────
  const saveQuotation = async () => {
    if (!form.customerName || !form.customerEmail || !form.title) {
      flash("Customer name, email and title are required");
      return;
    }
    if (form.items.every((i) => !i.description)) {
      flash("Add at least one line item");
      return;
    }
    const now = new Date().toISOString();
    let next: Store;
    if (editingId) {
      next = { quotations: store.quotations.map((q) => q.id === editingId ? { ...q, ...form, updatedAt: now } : q) };
    } else {
      const newQ: Quotation = { id: `qt_${Date.now()}`, reference: generateRef(), ...form, createdAt: now, updatedAt: now };
      next = { quotations: [newQ, ...store.quotations] };
    }
    setStore(next);
    await persist(next);
    setDrawerOpen(false);
    setEditingId(null);
    setForm(emptyQuotation());
    flash(editingId ? "Quotation updated ✓" : "Quotation created ✓");
  };

  // ── Update status ─────────────────────────────────────────────────────────
  const updateStatus = async (id: string, status: QuotationStatus) => {
    const next = { quotations: store.quotations.map((q) => q.id === id ? { ...q, status, updatedAt: new Date().toISOString() } : q) };
    setStore(next);
    if (viewing?.id === id) setViewing((v) => v ? { ...v, status } : null);
    await persist(next);
  };

  const deleteQuotation = async (id: string) => {
    if (!confirm("Delete this quotation?")) return;
    const next = { quotations: store.quotations.filter((q) => q.id !== id) };
    setStore(next);
    if (viewing?.id === id) setViewing(null);
    await persist(next);
    flash("Deleted");
  };

  const openEdit = (q: Quotation) => {
    setEditingId(q.id);
    setForm({ title: q.title, description: q.description, customerName: q.customerName, customerEmail: q.customerEmail, customerPhone: q.customerPhone, category: q.category, items: q.items, subtotal: q.subtotal, discount: q.discount, tax: q.tax, total: q.total, currency: q.currency, status: q.status, validUntil: q.validUntil, notes: q.notes, terms: q.terms });
    setDrawerOpen(true);
  };

  // ── Filtered list ─────────────────────────────────────────────────────────
  const filtered = useMemo(() => store.quotations.filter((q) => {
    if (filterStatus !== "all" && q.status !== filterStatus) return false;
    if (filterCategory !== "all" && q.category !== filterCategory) return false;
    if (query) {
      const s = query.toLowerCase();
      if (!`${q.reference} ${q.customerName} ${q.customerEmail} ${q.title}`.toLowerCase().includes(s)) return false;
    }
    return true;
  }), [store.quotations, filterStatus, filterCategory, query]);

  const counts = useMemo(() => ({
    draft: store.quotations.filter((q) => q.status === "draft").length,
    sent: store.quotations.filter((q) => q.status === "sent").length,
    approved: store.quotations.filter((q) => q.status === "approved").length,
    total: store.quotations.length,
  }), [store.quotations]);

  const totalApprovedValue = useMemo(() =>
    store.quotations.filter((q) => q.status === "approved").reduce((s, q) => s + q.total, 0),
    [store.quotations]
  );

  return (
    <div className="min-h-screen bg-[#eaeef5]">
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-slate-900 text-white text-sm font-medium shadow-lg">{toast}</div>
      )}

      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="p-2 hover:bg-slate-100 rounded-lg"><ArrowLeft className="w-5 h-5 text-slate-600" /></Link>
            <div>
              <p className="text-[11px] uppercase tracking-widest text-slate-500">Finance</p>
              <h1 className="font-display text-2xl text-slate-900">Quotations</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {saved && <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-700 text-sm font-medium"><Check className="w-3.5 h-3.5" /> Saved</span>}
            {saving && <RefreshCw className="w-4 h-4 animate-spin text-slate-400" />}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search quotations…" className="pl-9 pr-3 py-2 rounded-lg bg-slate-100 text-sm w-52 focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-200" />
            </div>
            <button onClick={() => { setEditingId(null); setForm(emptyQuotation()); setDrawerOpen(true); }} className="px-4 py-2.5 rounded-full bg-slate-900 text-white text-sm font-semibold hover:bg-blue-600 flex items-center gap-2 transition-colors">
              <Plus className="w-4 h-4" /> New Quotation
            </button>
          </div>
        </div>
      </header>

      <main className="p-6 lg:p-8">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: "Total",    value: counts.total,    color: "text-slate-700" },
            { label: "Drafts",   value: counts.draft,    color: "text-slate-500" },
            { label: "Sent",     value: counts.sent,     color: "text-blue-600" },
            { label: "Approved value", value: `GH₵${totalApprovedValue.toLocaleString()}`, color: "text-emerald-600" },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-4">
              <p className={`font-display text-2xl ${s.color}`}>{s.value}</p>
              <p className="text-xs text-slate-500 mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-3">
          {["all", ...Object.keys(STATUS)].map((s) => (
            <button key={s} onClick={() => setFilterStatus(s)} className={`px-3 py-1.5 rounded-full text-xs font-medium capitalize transition-colors ${filterStatus === s ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
              {s === "all" ? "All" : STATUS[s as QuotationStatus]?.label ?? s}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 mb-6">
          {["all", ...CATEGORIES].map((c) => (
            <button key={c} onClick={() => setFilterCategory(c)} className={`px-3 py-1.5 rounded-full text-[11px] font-medium transition-colors ${filterCategory === c ? "bg-blue-600 text-white" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
              {c === "all" ? "All categories" : c}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border py-20 text-center"><RefreshCw className="w-6 h-6 animate-spin text-slate-400 mx-auto mb-3" /><p className="text-slate-500">Loading…</p></div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 py-20 text-center">
            <FileText className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="font-display text-2xl text-slate-900">No quotations yet</p>
            <p className="text-slate-500 mt-2 text-sm max-w-sm mx-auto">Create your first quotation — link it to a project inquiry, construction estimate, event, or any custom service.</p>
            <button onClick={() => { setEditingId(null); setForm(emptyQuotation()); setDrawerOpen(true); }} className="mt-5 px-5 py-2.5 rounded-full bg-slate-900 text-white text-sm font-semibold hover:bg-blue-600 inline-flex items-center gap-2 transition-colors">
              <Plus className="w-4 h-4" /> Create Quotation
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-widest text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="text-left px-5 py-3">Reference</th>
                  <th className="text-left px-5 py-3 hidden md:table-cell">Customer</th>
                  <th className="text-left px-5 py-3 hidden lg:table-cell">Category</th>
                  <th className="text-right px-5 py-3">Total</th>
                  <th className="text-center px-5 py-3">Status</th>
                  <th className="text-left px-5 py-3 hidden md:table-cell">Valid Until</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((q) => {
                  const meta = STATUS[q.status];
                  const expired = new Date(q.validUntil) < new Date() && q.status !== "approved" && q.status !== "invoiced";
                  return (
                    <tr key={q.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-4">
                        <p className="font-mono text-xs font-bold text-slate-900">{q.reference}</p>
                        <p className="text-xs text-slate-500 truncate max-w-[180px]">{q.title}</p>
                      </td>
                      <td className="px-5 py-4 hidden md:table-cell">
                        <p className="font-medium text-slate-900">{q.customerName}</p>
                        <p className="text-xs text-slate-500">{q.customerEmail}</p>
                      </td>
                      <td className="px-5 py-4 hidden lg:table-cell">
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-medium">{q.category}</span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <p className="font-display font-bold text-slate-900">GH₵{q.total.toLocaleString()}</p>
                        <p className="text-[10px] text-slate-400">{q.currency}</p>
                      </td>
                      <td className="px-5 py-4 text-center">
                        <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-full ${expired && q.status !== "approved" ? "bg-orange-100 text-orange-700" : meta.style}`}>
                          {expired && q.status !== "approved" ? <><Clock className="w-3 h-3" /> Expired</> : <>{meta.icon} {meta.label}</>}
                        </span>
                      </td>
                      <td className="px-5 py-4 hidden md:table-cell text-xs text-slate-500">
                        {new Date(q.validUntil).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1 justify-end">
                          <button onClick={() => setViewing(q)} className="p-1.5 hover:bg-slate-100 rounded-lg" title="View"><Eye className="w-3.5 h-3.5 text-slate-500" /></button>
                          <button onClick={() => openEdit(q)} className="p-1.5 hover:bg-slate-100 rounded-lg" title="Edit"><Edit3 className="w-3.5 h-3.5 text-slate-500" /></button>
                          <button onClick={() => deleteQuotation(q.id)} className="p-1.5 hover:bg-red-50 rounded-lg" title="Delete"><Trash2 className="w-3.5 h-3.5 text-red-500" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* ── Create / Edit Drawer ───────────────────────────────────────────── */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-full max-w-2xl bg-white shadow-2xl overflow-y-auto flex flex-col">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
              <h2 className="font-display text-xl text-slate-900">{editingId ? "Edit Quotation" : "New Quotation"}</h2>
              <button onClick={() => setDrawerOpen(false)} className="p-2 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5 text-slate-500" /></button>
            </div>

            <div className="p-6 space-y-5 flex-1">
              {/* Customer */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-3">Customer Details</p>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="text-xs text-slate-600 mb-1 block">Full name *</label><input required value={form.customerName} onChange={(e) => setForm((f) => ({ ...f, customerName: e.target.value }))} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm" /></div>
                  <div><label className="text-xs text-slate-600 mb-1 block">Email *</label><input required type="email" value={form.customerEmail} onChange={(e) => setForm((f) => ({ ...f, customerEmail: e.target.value }))} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm" /></div>
                  <div><label className="text-xs text-slate-600 mb-1 block">Phone</label><input value={form.customerPhone} onChange={(e) => setForm((f) => ({ ...f, customerPhone: e.target.value }))} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm" /></div>
                  <div><label className="text-xs text-slate-600 mb-1 block">Category</label>
                    <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm bg-white">
                      {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              {/* Quotation details */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-3">Quotation Details</p>
                <div className="space-y-3">
                  <div><label className="text-xs text-slate-600 mb-1 block">Title / Subject *</label><input required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Website Development Project" className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm" /></div>
                  <div><label className="text-xs text-slate-600 mb-1 block">Description</label><textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={2} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm resize-none" /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className="text-xs text-slate-600 mb-1 block">Valid Until *</label><input type="date" value={form.validUntil} onChange={(e) => setForm((f) => ({ ...f, validUntil: e.target.value }))} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm" /></div>
                    <div><label className="text-xs text-slate-600 mb-1 block">Currency</label>
                      <select value={form.currency} onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm bg-white">
                        {["GHS", "USD", "EUR", "GBP"].map((c) => <option key={c}>{c}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Line items */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Line Items</p>
                  <button onClick={addItem} className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium"><Plus className="w-3.5 h-3.5" /> Add item</button>
                </div>
                <div className="space-y-2">
                  <div className="grid grid-cols-12 gap-2 text-[10px] uppercase tracking-widest text-slate-400 px-1">
                    <span className="col-span-5">Description</span>
                    <span className="col-span-2 text-right">Qty</span>
                    <span className="col-span-3 text-right">Unit Price</span>
                    <span className="col-span-1 text-right">Total</span>
                    <span />
                  </div>
                  {form.items.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <input value={item.description} onChange={(e) => updateItem(idx, "description", e.target.value)} placeholder="Item description" className="col-span-5 px-3 py-2 rounded-lg border border-slate-200 text-xs" />
                      <input type="number" min="1" value={item.quantity} onChange={(e) => updateItem(idx, "quantity", parseFloat(e.target.value) || 1)} className="col-span-2 px-2 py-2 rounded-lg border border-slate-200 text-xs text-right" />
                      <input type="number" min="0" step="0.01" value={item.unitPrice} onChange={(e) => updateItem(idx, "unitPrice", parseFloat(e.target.value) || 0)} className="col-span-3 px-2 py-2 rounded-lg border border-slate-200 text-xs text-right" />
                      <span className="col-span-1 text-xs font-semibold text-right text-slate-900">{item.total.toLocaleString()}</span>
                      <button onClick={() => removeItem(idx)} disabled={form.items.length === 1} className="p-1 hover:bg-red-50 rounded text-red-400 disabled:opacity-30">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Totals */}
                <div className="mt-4 border-t border-slate-200 pt-4 space-y-2">
                  <div className="flex justify-between text-sm"><span className="text-slate-500">Subtotal</span><span className="font-semibold">{form.currency} {form.subtotal.toLocaleString()}</span></div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">Discount (%)</span>
                    <input type="number" min="0" max="100" value={form.discount ?? 0} onChange={(e) => updateDiscount(parseFloat(e.target.value) || 0)} className="w-20 px-2 py-1.5 rounded-lg border border-slate-200 text-xs text-right" />
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">Tax (%)</span>
                    <input type="number" min="0" max="100" value={form.tax ?? 0} onChange={(e) => updateTax(parseFloat(e.target.value) || 0)} className="w-20 px-2 py-1.5 rounded-lg border border-slate-200 text-xs text-right" />
                  </div>
                  <div className="flex justify-between text-base font-bold border-t border-slate-200 pt-2">
                    <span>Total</span><span className="text-slate-900">{form.currency} {form.total.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Notes & Terms */}
              <div className="grid grid-cols-1 gap-3">
                <div><label className="text-xs text-slate-600 mb-1 block">Notes for customer</label><textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} rows={2} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm resize-none" /></div>
                <div><label className="text-xs text-slate-600 mb-1 block">Terms &amp; Conditions</label><textarea value={form.terms} onChange={(e) => setForm((f) => ({ ...f, terms: e.target.value }))} rows={4} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-xs resize-none font-mono" /></div>
              </div>
            </div>

            <div className="sticky bottom-0 bg-white border-t border-slate-200 px-6 py-4 flex gap-3">
              <button onClick={() => setDrawerOpen(false)} className="px-4 py-2.5 rounded-lg border border-slate-200 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition-colors">Cancel</button>
              <button onClick={saveQuotation} disabled={saving} className="flex-1 py-2.5 rounded-lg bg-slate-900 text-white font-semibold text-sm hover:bg-blue-600 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors">
                {saving ? <><RefreshCw className="w-4 h-4 animate-spin" /> Saving</> : <><Check className="w-4 h-4" /> {editingId ? "Update" : "Create"} Quotation</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── View Quotation Panel ──────────────────────────────────────────── */}
      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setViewing(null)} />
          <div className="relative bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between">
              <div>
                <p className="font-mono text-xs text-slate-400">{viewing.reference}</p>
                <h2 className="font-display text-xl text-slate-900">{viewing.title}</h2>
              </div>
              <button onClick={() => setViewing(null)} className="p-2 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5 text-slate-500" /></button>
            </div>

            <div className="p-6 space-y-5">
              {/* Customer */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 rounded-lg p-3"><p className="text-[10px] uppercase text-slate-400 mb-1">Customer</p><p className="font-semibold text-slate-900 text-sm">{viewing.customerName}</p><p className="text-xs text-slate-500">{viewing.customerEmail}</p></div>
                <div className="bg-slate-50 rounded-lg p-3"><p className="text-[10px] uppercase text-slate-400 mb-1">Category / Valid Until</p><p className="font-semibold text-slate-900 text-sm">{viewing.category}</p><p className="text-xs text-slate-500">Until {new Date(viewing.validUntil).toLocaleDateString()}</p></div>
              </div>

              {/* Items */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-3">Line Items</p>
                <table className="w-full text-sm">
                  <thead className="text-[10px] uppercase text-slate-400 border-b border-slate-200">
                    <tr><th className="text-left pb-2">Description</th><th className="text-right pb-2">Qty</th><th className="text-right pb-2">Unit</th><th className="text-right pb-2">Total</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {viewing.items.map((item, i) => (
                      <tr key={i}><td className="py-2">{item.description}</td><td className="py-2 text-right">{item.quantity}</td><td className="py-2 text-right">{viewing.currency} {item.unitPrice.toLocaleString()}</td><td className="py-2 text-right font-semibold">{viewing.currency} {item.total.toLocaleString()}</td></tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t border-slate-200">
                    <tr><td colSpan={3} className="pt-3 text-slate-500 text-right">Subtotal</td><td className="pt-3 text-right font-semibold">{viewing.currency} {viewing.subtotal.toLocaleString()}</td></tr>
                    {(viewing.discount ?? 0) > 0 && <tr><td colSpan={3} className="text-slate-500 text-right">Discount ({viewing.discount}%)</td><td className="text-right text-red-600">-{viewing.currency} {((viewing.discount! / 100) * viewing.subtotal).toFixed(2)}</td></tr>}
                    {(viewing.tax ?? 0) > 0 && <tr><td colSpan={3} className="text-slate-500 text-right">Tax ({viewing.tax}%)</td><td className="text-right">{viewing.currency} {((viewing.tax! / 100) * viewing.subtotal).toFixed(2)}</td></tr>}
                    <tr><td colSpan={3} className="pt-2 font-bold text-right text-base">Total</td><td className="pt-2 text-right font-display text-xl text-slate-900">{viewing.currency} {viewing.total.toLocaleString()}</td></tr>
                  </tfoot>
                </table>
              </div>

              {viewing.notes && <div><p className="text-xs font-semibold text-slate-500 mb-1">Notes</p><p className="text-sm text-slate-700 bg-slate-50 rounded-lg p-3">{viewing.notes}</p></div>}
              {viewing.terms && <div><p className="text-xs font-semibold text-slate-500 mb-1">Terms</p><pre className="text-xs text-slate-600 whitespace-pre-wrap font-sans bg-slate-50 rounded-lg p-3">{viewing.terms}</pre></div>}

              {/* Status */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-2">Update Status</p>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(STATUS) as QuotationStatus[]).map((s) => {
                    const meta = STATUS[s];
                    return (
                      <button key={s} onClick={() => updateStatus(viewing.id, s)} className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 border transition-all ${viewing.status === s ? `${meta.style} ring-2 ring-offset-1 ring-slate-300` : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
                        {meta.icon} {meta.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button onClick={() => { openEdit(viewing); setViewing(null); }} className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"><Edit3 className="w-4 h-4" /> Edit</button>
                <button onClick={() => window.print()} className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"><Printer className="w-4 h-4" /> Print</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
