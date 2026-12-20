"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Save, Trash2, Pencil, RefreshCw } from "lucide-react";
import { useAdminCms } from "@/lib/useAdminCms";

type DesignService = { id: string; name: string; price?: number; description: string; category: string; deliverables: string[]; turnaround: string; enabled: boolean };
const DEFAULTS: DesignService[] = [];
const CATEGORIES = ["branding", "print", "digital", "packaging"];
const blank = (): DesignService => ({ id: "", name: "", price: undefined, description: "", category: "branding", deliverables: [], turnaround: "", enabled: false });

export default function AdminGraphicDesignPage() {
  const { data: services, setData, save, saving, saved, loading, loadError } = useAdminCms<DesignService[]>("graphic-design-services", DEFAULTS);
  const [form, setForm] = useState<DesignService>(blank());
  const [editing, setEditing] = useState(false);
  const [deliverable, setDeliverable] = useState("");
  const [message, setMessage] = useState("");

  const saveService = async () => {
    if (!form.name.trim() || !form.description.trim()) { setMessage("Enter a service name and description."); return; }
    if (form.price !== undefined && (!Number.isFinite(form.price) || form.price < 0)) { setMessage("Enter a valid fee or leave it blank for quotation."); return; }
    const item = { ...form, id: form.id || `design_${crypto.randomUUID()}` };
    const next = editing ? services.map((service) => service.id === item.id ? item : service) : [item, ...services];
    try { await save(next); setData(next); setForm(blank()); setEditing(false); setMessage("Service saved."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Service could not be saved."); }
  };
  const remove = async (id: string) => {
    if (!confirm("Remove this service?")) return;
    const next = services.filter((service) => service.id !== id);
    try { await save(next); setData(next); setMessage("Service removed."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Service could not be removed."); }
  };

  if (loading) return <div className="min-h-screen grid place-items-center"><RefreshCw className="h-8 w-8 animate-spin" /></div>;
  return <main className="min-h-screen bg-[#eaeef5]"><header className="sticky top-0 z-20 flex items-center justify-between border-b bg-white px-6 py-4"><div className="flex items-center gap-3"><Link href="/admin/services" className="rounded-lg p-2 hover:bg-slate-100"><ArrowLeft className="h-5 w-5" /></Link><div><p className="text-xs uppercase tracking-widest text-slate-500">Creative studio CMS</p><h1 className="text-2xl font-bold">Graphic Design Services</h1></div></div><span className="text-xs font-semibold text-emerald-700">{saved ? "Saved" : saving ? "Saving…" : ""}</span></header>
    {loadError && <p role="alert" className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">Saved service data could not be loaded. Saving is disabled to protect existing content.</p>}
    <div className="grid gap-6 p-6 lg:grid-cols-[1fr_420px]"><section className="space-y-4">{services.map((service) => <article key={service.id} className="rounded-2xl border bg-white p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-xs uppercase tracking-widest text-[#A8794E]">{service.category}</p><h2 className="mt-1 text-lg font-semibold">{service.name}</h2><p className="mt-2 text-sm text-slate-600">{service.description}</p><p className="mt-2 text-xs text-slate-500">{service.price && service.price > 0 ? `Indicative fee: GH₵${service.price.toLocaleString()}` : "Quotation required"}{service.turnaround ? ` · ${service.turnaround}` : ""}</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${service.enabled ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{service.enabled ? "Published" : "Hidden"}</span></div><div className="mt-4 flex gap-2"><button onClick={() => { setForm({ ...service }); setEditing(true); }} className="rounded-lg border px-3 py-2 text-sm"><Pencil className="mr-1 inline h-3.5 w-3.5" /> Edit</button><button onClick={() => void remove(service.id)} className="rounded-lg border px-3 py-2 text-sm text-red-600"><Trash2 className="h-4 w-4" /></button></div></article>)}{services.length === 0 && <div className="rounded-2xl border border-dashed bg-white p-12 text-center text-slate-500">No design services have been created. Add a verified service to publish it.</div>}</section>
      <aside className="h-fit rounded-2xl border bg-white p-5"><h2 className="mb-4 font-semibold">{editing ? "Edit service" : "Add service"}</h2><div className="space-y-3"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Service name" className="w-full rounded-lg border p-3 text-sm" /><select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-lg border p-3 text-sm">{CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}</select><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Accurate service description" rows={4} className="w-full rounded-lg border p-3 text-sm" /><input type="number" value={form.price ?? ""} onChange={(e) => setForm({ ...form, price: e.target.value === "" ? undefined : Number(e.target.value) })} placeholder="Indicative fee (optional)" className="w-full rounded-lg border p-3 text-sm" /><input value={form.turnaround} onChange={(e) => setForm({ ...form, turnaround: e.target.value })} placeholder="Estimated turnaround (optional)" className="w-full rounded-lg border p-3 text-sm" /><div className="flex gap-2"><input value={deliverable} onChange={(e) => setDeliverable(e.target.value)} placeholder="Add deliverable" className="min-w-0 flex-1 rounded-lg border p-3 text-sm" /><button type="button" onClick={() => { if (deliverable.trim()) setForm({ ...form, deliverables: [...form.deliverables, deliverable.trim()] }); setDeliverable(""); }} className="rounded-lg border px-3">Add</button></div><div className="flex flex-wrap gap-2">{form.deliverables.map((item, index) => <button key={`${item}-${index}`} type="button" onClick={() => setForm({ ...form, deliverables: form.deliverables.filter((_, i) => i !== index) })} className="rounded-full bg-slate-100 px-3 py-1 text-xs">{item} ×</button>)}</div><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} /> Publish on public website</label>{message && <p role="status" className="text-sm text-slate-600">{message}</p>}<button onClick={() => void saveService()} disabled={saving || !!loadError} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#3B241A] py-3 font-semibold text-white disabled:opacity-50"><Save className="h-4 w-4" /> Save service</button><button onClick={() => { setForm(blank()); setEditing(false); }} className="w-full rounded-full border py-2.5 text-sm">Clear form</button></div></aside>
    </div></main>;
}
