"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Pencil, Trash2, Save, X, Car, RefreshCw } from "lucide-react";
import ImageUpload from "@/components/ImageUpload";
import { useAdminCms } from "@/lib/useAdminCms";

type Vehicle = { id: string; make: string; model: string; year: number; condition: string; mileage?: number; fuelType: string; transmission: string; color: string; price: number; description: string; image: string; features: string[]; location: string };
const DEFAULTS: Vehicle[] = [];
const blank = (): Vehicle => ({ id: "", make: "", model: "", year: new Date().getFullYear(), condition: "used", mileage: undefined, fuelType: "Petrol", transmission: "Automatic", color: "", price: 0, description: "", image: "", features: [], location: "" });

export default function AdminVehiclesPage() {
  const { data: vehicles, setData, save, loading, saving, saved, loadError } = useAdminCms<Vehicle[]>("vehicles", DEFAULTS);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [form, setForm] = useState<Vehicle>(blank());
  const [featureText, setFeatureText] = useState("");
  const [message, setMessage] = useState("");

  const saveVehicle = async () => {
    if (!form.make.trim() || !form.model.trim() || !form.description.trim() || !form.image.startsWith("https://") || !Number.isSafeInteger(form.year) || form.year < 1950 || form.price <= 0 || !form.location.trim()) {
      setMessage("Enter make, model, year, price, description, location and an uploaded HTTPS image."); return;
    }
    const item = { ...form, id: form.id || `vehicle_${crypto.randomUUID()}` };
    const next = editing ? vehicles.map((vehicle) => vehicle.id === item.id ? item : vehicle) : [item, ...vehicles];
    try { await save(next); setData(next); setEditing(null); setForm(blank()); setMessage("Vehicle saved and published."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Vehicle could not be saved."); }
  };

  const removeVehicle = async (id: string) => {
    if (!confirm("Remove this vehicle from the public listing?")) return;
    const next = vehicles.filter((vehicle) => vehicle.id !== id);
    try { await save(next); setData(next); setMessage("Vehicle removed."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Vehicle could not be removed."); }
  };

  if (loading) return <div className="min-h-screen grid place-items-center"><RefreshCw className="h-8 w-8 animate-spin" /></div>;
  return <main className="min-h-screen bg-[#eaeef5]">
    <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-white px-6 py-4"><div className="flex items-center gap-3"><Link href="/admin/services" className="rounded-lg p-2 hover:bg-slate-100"><ArrowLeft className="h-5 w-5" /></Link><div><p className="text-xs uppercase tracking-widest text-slate-500">Single-seller catalogue</p><h1 className="text-2xl font-bold text-slate-900">Vehicle Sales</h1></div></div><div className="flex items-center gap-3">{saved && <span className="text-xs font-semibold text-emerald-700">Saved</span>}{saving && <RefreshCw className="h-4 w-4 animate-spin" />}<button onClick={() => { setEditing(null); setForm(blank()); }} className="flex items-center gap-2 rounded-full bg-[#3B241A] px-4 py-2.5 text-sm font-semibold text-white"><Plus className="h-4 w-4" /> Add vehicle</button></div></header>
    {loadError && <p role="alert" className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">Saved vehicle content could not be loaded. Saving is disabled to protect existing records.</p>}
    <div className="grid gap-6 p-6 lg:grid-cols-[1fr_420px]">
      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{vehicles.map((vehicle) => <article key={vehicle.id} className="overflow-hidden rounded-2xl border bg-white"><img src={vehicle.image} alt={`${vehicle.make} ${vehicle.model}`} className="aspect-[4/3] w-full object-cover" /><div className="p-4"><p className="text-xs text-slate-500">{vehicle.year} · {vehicle.condition}</p><h2 className="mt-1 font-semibold text-slate-900">{vehicle.make} {vehicle.model}</h2><p className="mt-2 font-bold text-[#A8794E]">GH₵{vehicle.price.toLocaleString()}</p><div className="mt-4 flex gap-2"><button onClick={() => { setEditing(vehicle); setForm({ ...vehicle }); }} className="flex-1 rounded-lg border px-3 py-2 text-sm"><Pencil className="mr-1 inline h-3.5 w-3.5" /> Edit</button><button onClick={() => void removeVehicle(vehicle.id)} className="rounded-lg border px-3 py-2 text-sm text-red-600"><Trash2 className="h-4 w-4" /></button></div></div></article>)}{vehicles.length === 0 && <div className="col-span-full rounded-2xl border border-dashed bg-white p-12 text-center"><Car className="mx-auto h-10 w-10 text-slate-300" /><h2 className="mt-3 text-xl font-semibold">No vehicles published</h2><p className="mt-2 text-sm text-slate-500">Add a vehicle to publish it on the public vehicle-sales page.</p></div>}</section>
      <aside className="h-fit rounded-2xl border bg-white p-5"><div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">{editing ? "Edit vehicle" : "New vehicle"}</h2><button onClick={() => { setEditing(null); setForm(blank()); }} className="rounded-lg p-1 hover:bg-slate-100"><X className="h-4 w-4" /></button></div><div className="space-y-3">
        <ImageUpload value={form.image} onChange={(image) => setForm({ ...form, image })} label="Vehicle image" />
        <div className="grid grid-cols-2 gap-3"><input value={form.make} onChange={(e) => setForm({ ...form, make: e.target.value })} placeholder="Make" className="rounded-lg border p-2.5 text-sm" /><input value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} placeholder="Model" className="rounded-lg border p-2.5 text-sm" /><input type="number" value={form.year} onChange={(e) => setForm({ ...form, year: Number(e.target.value) })} placeholder="Year" className="rounded-lg border p-2.5 text-sm" /><input type="number" value={form.price || ""} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} placeholder="Price (GHS)" className="rounded-lg border p-2.5 text-sm" /></div>
        <div className="grid grid-cols-2 gap-3"><select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })} className="rounded-lg border p-2.5 text-sm"><option value="new">New</option><option value="used">Used</option><option value="certified">Certified pre-owned</option></select><input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Location" className="rounded-lg border p-2.5 text-sm" /></div>
        <div className="grid grid-cols-2 gap-3"><select value={form.fuelType} onChange={(e) => setForm({ ...form, fuelType: e.target.value })} className="rounded-lg border p-2.5 text-sm"><option>Petrol</option><option>Diesel</option><option>Hybrid</option><option>Electric</option></select><select value={form.transmission} onChange={(e) => setForm({ ...form, transmission: e.target.value })} className="rounded-lg border p-2.5 text-sm"><option>Automatic</option><option>Manual</option></select></div>
        <input value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} placeholder="Colour" className="w-full rounded-lg border p-2.5 text-sm" /><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Accurate description and condition notes" rows={4} className="w-full rounded-lg border p-2.5 text-sm" />
        <div className="flex gap-2"><input value={featureText} onChange={(e) => setFeatureText(e.target.value)} placeholder="Add a feature" className="min-w-0 flex-1 rounded-lg border p-2.5 text-sm" /><button type="button" onClick={() => { if (featureText.trim()) setForm({ ...form, features: [...form.features, featureText.trim()] }); setFeatureText(""); }} className="rounded-lg border px-3 text-sm">Add</button></div>
        <div className="flex flex-wrap gap-2">{form.features.map((feature, index) => <button key={`${feature}-${index}`} type="button" onClick={() => setForm({ ...form, features: form.features.filter((_, i) => i !== index) })} className="rounded-full bg-slate-100 px-3 py-1 text-xs">{feature} ×</button>)}</div>
        {message && <p role="status" className="text-sm text-slate-600">{message}</p>}
        <button onClick={() => void saveVehicle()} disabled={saving || !!loadError} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#3B241A] py-3 font-semibold text-white disabled:opacity-50"><Save className="h-4 w-4" /> Save vehicle</button>
      </div></aside>
    </div>
  </main>;
}
