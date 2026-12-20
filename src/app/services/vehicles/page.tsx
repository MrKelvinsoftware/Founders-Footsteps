"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { addSubmission } from "@/lib/submissions";
import ServiceInfoBanner from "@/components/ServiceInfoBanner";
import { Car, Search, MapPin, ArrowRight } from "lucide-react";

type Vehicle = { id: string; make: string; model: string; year: number; condition: string; fuelType: string; transmission: string; color: string; price: number; description: string; image: string; features: string[]; location: string };

export default function VehicleSalesPage() {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [makeFilter, setMakeFilter] = useState("All");
  const [conditionFilter, setConditionFilter] = useState("All");
  const [selected, setSelected] = useState<Vehicle | null>(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/cms?slug=vehicles", { cache: "no-store" }).then((response) => response.json()).then((json) => {
      if (active && json?.ok && Array.isArray(json?.data?.content)) setVehicles(json.data.content.filter((item: Vehicle) => item && item.id && item.make && item.model && item.description && item.image && Number(item.price) > 0));
    }).catch(() => { if (active) setVehicles([]); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (user) setForm((previous) => ({ ...previous, name: `${user.firstName || ""} ${user.lastName || ""}`.trim(), email: user.email, phone: user.phone || previous.phone }));
  }, [user]);

  const makes = useMemo(() => ["All", ...Array.from(new Set(vehicles.map((vehicle) => vehicle.make))).sort()], [vehicles]);
  const filtered = vehicles.filter((vehicle) => (makeFilter === "All" || vehicle.make === makeFilter) && (conditionFilter === "All" || vehicle.condition.toLowerCase() === conditionFilter.toLowerCase()) && (!search || `${vehicle.make} ${vehicle.model} ${vehicle.year}`.toLowerCase().includes(search.toLowerCase())));

  const submitInquiry = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    setSubmitting(true); setMessage("");
    const nameParts = form.name.trim().split(/\s+/);
    const result = await addSubmission({
      type: "car-rental", currency: "GHS",
      customer: { firstName: nameParts[0] || "Customer", lastName: nameParts.slice(1).join(" ") || "Customer", email: form.email, phone: form.phone },
      summary: `Vehicle purchase enquiry: ${selected.year} ${selected.make} ${selected.model}`,
      payload: { kind: "vehicle_purchase_enquiry", vehicleId: selected.id, make: selected.make, model: selected.model, year: selected.year, message: form.message },
    });
    setSubmitting(false);
    if (result) { setMessage("Your enquiry has been received. Our team will contact you to discuss the vehicle and confirm its details."); setSelected(null); }
    else setMessage("We could not send your enquiry. Please try again.");
  };

  return <main className="min-h-screen bg-[#f7f3ed]">
    <section className="bg-[#3B241A] px-4 py-16 text-[#F8EFE3]"><div className="mx-auto max-w-7xl"><p className="text-xs uppercase tracking-[0.28em] text-[#D4B38C]">Automotive</p><h1 className="mt-3 font-display text-4xl md:text-5xl">Vehicle Sales</h1><p className="mt-4 max-w-2xl text-sm leading-6 text-[#E7D9C8]">Vehicles published by Founders &amp; Footsteps. Send an enquiry to request further details, documentation and a confirmed price.</p></div></section>
    <ServiceInfoBanner slug="vehicles" />
    <section className="sticky top-0 z-20 border-b bg-white px-4 py-4"><div className="mx-auto flex max-w-7xl flex-wrap gap-3"><div className="relative min-w-48 flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search make, model or year" className="w-full rounded-lg border py-2.5 pl-9 pr-3 text-sm" /></div><select value={makeFilter} onChange={(event) => setMakeFilter(event.target.value)} className="rounded-lg border px-3 py-2.5 text-sm">{makes.map((make) => <option key={make}>{make}</option>)}</select><select value={conditionFilter} onChange={(event) => setConditionFilter(event.target.value)} className="rounded-lg border px-3 py-2.5 text-sm"><option>All</option><option value="new">New</option><option value="used">Used</option><option value="certified">Certified</option></select></div></section>
    <section className="mx-auto max-w-7xl px-4 py-10"><p className="mb-5 text-sm text-slate-500">{loading ? "Loading vehicles…" : `${filtered.length} published listing(s)`}</p>
      {loading ? <div className="py-16 text-center text-slate-500">Loading vehicle listings…</div> : filtered.length === 0 ? <div className="rounded-2xl border border-dashed border-[#d9c9b8] bg-white p-12 text-center"><Car className="mx-auto h-10 w-10 text-[#A8794E]" /><h2 className="mt-4 font-display text-2xl text-[#3B241A]">No vehicles published</h2><p className="mt-2 text-sm text-slate-600">Please check back later.</p></div> : <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{filtered.map((vehicle) => <article key={vehicle.id} className="overflow-hidden rounded-2xl border border-[#e7ddd2] bg-white shadow-sm"><img src={vehicle.image} alt={`${vehicle.make} ${vehicle.model}`} className="aspect-[4/3] w-full object-cover" /><div className="p-5"><p className="text-xs uppercase tracking-widest text-[#A8794E]">{vehicle.year} · {vehicle.condition}</p><h2 className="mt-2 font-display text-xl text-[#3B241A]">{vehicle.make} {vehicle.model}</h2><p className="mt-2 text-sm leading-6 text-slate-600 line-clamp-3">{vehicle.description}</p><div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">{vehicle.fuelType && <span>{vehicle.fuelType}</span>}{vehicle.transmission && <span>· {vehicle.transmission}</span>}{vehicle.color && <span>· {vehicle.color}</span>}<span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{vehicle.location}</span></div><p className="mt-4 text-xl font-bold text-[#A8794E]">GH₵{vehicle.price.toLocaleString()}</p><button onClick={() => setSelected(vehicle)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#3B241A] py-3 text-sm font-semibold text-white">Enquire about this vehicle <ArrowRight className="h-4 w-4" /></button></div></article>)}</div>}
    </section>
    {selected && <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4"><form onSubmit={submitInquiry} className="w-full max-w-lg rounded-2xl bg-white p-6"><div className="flex items-start justify-between"><div><p className="text-xs uppercase tracking-widest text-[#A8794E]">Vehicle enquiry</p><h2 className="mt-1 text-xl font-semibold">{selected.make} {selected.model}</h2></div><button type="button" onClick={() => setSelected(null)} className="rounded-lg px-3 py-1 text-slate-500">Close</button></div><div className="mt-5 space-y-3"><input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Full name" className="w-full rounded-lg border p-3 text-sm" /><input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="Email address" className="w-full rounded-lg border p-3 text-sm" /><input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="Phone number" className="w-full rounded-lg border p-3 text-sm" /><textarea value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} placeholder="What would you like to know?" rows={3} className="w-full rounded-lg border p-3 text-sm" /><button disabled={submitting} className="w-full rounded-full bg-[#3B241A] py-3 font-semibold text-white disabled:opacity-50">{submitting ? "Sending…" : "Send enquiry"}</button></div></form></div>}
    {message && <div role="status" className="fixed bottom-5 right-5 z-50 max-w-md rounded-xl bg-white p-4 text-sm text-slate-700 shadow-xl">{message}<button onClick={() => setMessage("")} className="ml-3 font-semibold text-[#A8794E]">Close</button></div>}
  </main>;
}
