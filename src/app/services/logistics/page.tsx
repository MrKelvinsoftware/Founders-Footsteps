"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { addSubmission } from "@/lib/submissions";
import ShipmentTracker from "@/components/tracking/ShipmentTracker";
import { Truck, Globe, Warehouse, Plane, Ship, PackageCheck, ArrowRight } from "lucide-react";

type ServiceTab = { id: string; name: string; icon: string; color: string; description: string; enabled: boolean };
const ICONS: Record<string, React.ComponentType<{ className?: string }>> = { Truck, Globe, Warehouse, Plane, Ship };

export default function LogisticsPage() {
  const { user } = useAuth();
  const [services, setServices] = useState<ServiceTab[]>([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState("enquiry");
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "", company: "", pickup: "", destination: "", details: "", weight: "" });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let live = true;
    fetch("/api/cms?slug=logistics", { cache: "no-store" }).then((response) => response.json()).then((json) => {
      const saved = json?.data?.content?.serviceTabs;
      if (live && json?.ok && Array.isArray(saved)) setServices(saved.filter((service: ServiceTab) => service && service.enabled && service.id && service.name && service.description && service.id !== "insurance"));
    }).catch(() => { if (live) setServices([]); }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, []);
  useEffect(() => {
    if (user) setForm((previous) => ({ ...previous, firstName: previous.firstName || user.firstName || "", lastName: previous.lastName || user.lastName || "", email: previous.email || user.email || "", phone: previous.phone || user.phone || "" }));
  }, [user]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim() || !form.pickup.trim() || !form.destination.trim() || !form.details.trim()) {
      setMessage("Complete the required contact and shipment details."); return;
    }
    setSubmitting(true); setMessage("");
    const service = services.find((item) => item.id === active);
    const result = await addSubmission({
      type: "logistics", currency: "GHS",
      customer: { firstName: form.firstName, lastName: form.lastName, email: form.email, phone: form.phone },
      summary: `Logistics enquiry: ${service?.name || "General logistics"} · ${form.pickup} to ${form.destination}`,
      payload: { serviceId: service?.id || "general", serviceName: service?.name || "General logistics", company: form.company, pickup: form.pickup, destination: form.destination, details: form.details, weight: form.weight },
    });
    setSubmitting(false);
    setMessage(result ? "Your logistics enquiry has been received. Our team will review the route and details, then contact you with the next steps." : "We could not submit your enquiry. Please try again.");
  };

  return <main className="min-h-screen bg-[#f7f3ed]">
    <section className="bg-[#3B241A] px-4 py-16 text-[#F8EFE3]"><div className="mx-auto max-w-7xl"><p className="text-xs uppercase tracking-[0.28em] text-[#D4B38C]">Founders &amp; Footsteps Group</p><h1 className="mt-3 font-display text-4xl md:text-5xl">Logistics Enquiries &amp; Shipment Tracking</h1><p className="mt-4 max-w-2xl text-sm leading-6 text-[#E7D9C8]">Tell us what you need to move, where it is going and the details of your shipment. Our team will review your request and confirm the service scope and quotation before any payment is requested.</p></div></section>
    <div className="sticky top-0 z-20 border-b bg-white"><div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-3"><button onClick={() => setActive("enquiry")} className={`rounded-full px-4 py-2 text-sm font-semibold ${active === "enquiry" ? "bg-[#3B241A] text-white" : "text-slate-600 hover:bg-slate-100"}`}>Send an enquiry</button><button onClick={() => setActive("track")} className={`rounded-full px-4 py-2 text-sm font-semibold ${active === "track" ? "bg-[#3B241A] text-white" : "text-slate-600 hover:bg-slate-100"}`}>Track a shipment</button></div></div>
    {active === "track" ? <section className="mx-auto max-w-5xl px-4 py-12"><ShipmentTracker /></section> : <section className="mx-auto grid max-w-7xl gap-8 px-4 py-12 lg:grid-cols-[0.8fr_1.2fr]">
      <div><h2 className="font-display text-2xl text-[#3B241A]">Services published by our team</h2>{loading ? <p className="mt-4 text-sm text-slate-500">Loading services…</p> : services.length === 0 ? <p className="mt-4 rounded-xl border border-dashed border-[#d9c9b8] bg-white p-5 text-sm leading-6 text-slate-600">Our logistics service information is being prepared. You can still send a general enquiry.</p> : <div className="mt-5 space-y-3">{services.map((service) => { const Icon = ICONS[service.icon] || Truck; return <button key={service.id} onClick={() => setActive(service.id)} className={`w-full rounded-xl border p-4 text-left transition ${active === service.id ? "border-[#A8794E] bg-[#f1e7dc]" : "border-[#e7ddd2] bg-white hover:border-[#A8794E]"}`}><span className="flex items-center gap-3"><Icon className="h-5 w-5 text-[#A8794E]" /><span className="font-semibold text-[#3B241A]">{service.name}</span></span><span className="mt-2 block text-sm leading-5 text-slate-600">{service.description}</span></button>; })}</div>}</div>
      <form onSubmit={submit} className="rounded-2xl border border-[#e7ddd2] bg-white p-6 shadow-sm"><div className="mb-5"><p className="text-xs uppercase tracking-widest text-[#A8794E]">Request a quotation</p><h2 className="mt-1 font-display text-2xl text-[#3B241A]">Shipment details</h2><p className="mt-2 text-sm text-slate-500">This form sends an enquiry only. No payment or shipment confirmation is created at this stage.</p></div>
        <div className="grid gap-3 sm:grid-cols-2"><input required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} placeholder="First name" className="rounded-lg border p-3 text-sm" /><input required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} placeholder="Last name" className="rounded-lg border p-3 text-sm" /><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email address" className="rounded-lg border p-3 text-sm" /><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone number" className="rounded-lg border p-3 text-sm" /></div>
        <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Company (optional)" className="mt-3 w-full rounded-lg border p-3 text-sm" />
        <div className="mt-3 grid gap-3 sm:grid-cols-2"><input required value={form.pickup} onChange={(e) => setForm({ ...form, pickup: e.target.value })} placeholder="Pickup location" className="rounded-lg border p-3 text-sm" /><input required value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} placeholder="Destination" className="rounded-lg border p-3 text-sm" /></div>
        <input value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} placeholder="Approximate weight or dimensions (optional)" className="mt-3 w-full rounded-lg border p-3 text-sm" />
        <textarea required value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} placeholder="Describe the items, quantity, handling needs and preferred dates" rows={5} maxLength={3000} className="mt-3 w-full rounded-lg border p-3 text-sm" />
        {message && <p role="status" className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{message}</p>}
        <button disabled={submitting} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#3B241A] py-3.5 font-semibold text-white disabled:opacity-50">{submitting ? "Sending enquiry…" : "Send logistics enquiry"} <ArrowRight className="h-4 w-4" /></button>
      </form>
    </section>}
  </main>;
}
