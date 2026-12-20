"use client";

import { useEffect, useState } from "react";
import { addSubmission } from "@/lib/submissions";
import ServiceInfoBanner from "@/components/ServiceInfoBanner";
import { Palette, ArrowRight } from "lucide-react";

type DesignService = { id: string; name: string; description: string; category: string; deliverables: string[]; turnaround: string; price?: number; enabled: boolean };

export default function GraphicDesignPage() {
  const [services, setServices] = useState<DesignService[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<DesignService | null>(null);
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "", projectDetails: "" });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/cms?slug=graphic-design-services", { cache: "no-store" }).then((response) => response.json()).then((json) => {
      if (active && json?.ok && Array.isArray(json?.data?.content)) setServices(json.data.content.filter((service: DesignService) => service && service.enabled && service.id && service.name && service.description));
    }).catch(() => { if (active) setServices([]); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    setSubmitting(true); setMessage("");
    const result = await addSubmission({
      type: "graphic-design", currency: "GHS",
      customer: { firstName: form.firstName, lastName: form.lastName, email: form.email, phone: form.phone },
      summary: `Graphic design enquiry: ${selected.name}`,
      payload: { serviceId: selected.id, serviceName: selected.name, category: selected.category, projectDetails: form.projectDetails },
    });
    setSubmitting(false);
    setMessage(result ? "Your design enquiry has been received. Our team will review the brief and contact you with a quotation." : "We could not submit your enquiry. Please try again.");
    if (result) setSelected(null);
  };

  const categories = Array.from(new Set(services.map((service) => service.category)));
  return <main className="min-h-screen bg-[#f7f3ed]">
    <section className="bg-[#3B241A] px-4 py-16 text-[#F8EFE3]"><div className="mx-auto max-w-7xl"><p className="text-xs uppercase tracking-[0.28em] text-[#D4B38C]">Creative studio</p><h1 className="mt-3 font-display text-4xl md:text-5xl">Graphic Design</h1><p className="mt-4 max-w-2xl text-sm leading-6 text-[#E7D9C8]">Explore design services published by our team. Share your brief and we will confirm the scope, deliverables and quotation before work begins.</p></div></section>
    <ServiceInfoBanner slug="graphic-design" />
    <section className="mx-auto max-w-7xl px-4 py-12">
      {loading ? <p className="py-16 text-center text-slate-500">Loading design services…</p> : services.length === 0 ? <div className="rounded-2xl border border-dashed border-[#d9c9b8] bg-white p-12 text-center"><Palette className="mx-auto h-10 w-10 text-[#A8794E]" /><h2 className="mt-4 font-display text-2xl text-[#3B241A]">No design services published yet</h2><p className="mt-2 text-sm text-slate-600">Our creative studio will publish service details here.</p></div> : categories.map((category) => <div key={category} className="mb-10"><h2 className="mb-5 font-display text-2xl capitalize text-[#3B241A]">{category.replace(/-/g, " ")}</h2><div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{services.filter((service) => service.category === category).map((service) => <article key={service.id} className="rounded-2xl border border-[#e7ddd2] bg-white p-5 shadow-sm"><h3 className="font-display text-xl text-[#3B241A]">{service.name}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{service.description}</p>{service.deliverables?.length > 0 && <ul className="mt-4 space-y-1 text-xs text-slate-500">{service.deliverables.map((item, index) => <li key={index}>• {item}</li>)}</ul>}<div className="mt-4 flex items-center justify-between"><span className="text-sm font-semibold text-[#A8794E]">{Number(service.price) > 0 ? `Indicative fee: GH₵${Number(service.price).toLocaleString()}` : "Request a quotation"}</span>{service.turnaround && <span className="text-xs text-slate-500">{service.turnaround}</span>}</div><button onClick={() => setSelected(service)} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#3B241A] py-3 text-sm font-semibold text-white">Enquire <ArrowRight className="h-4 w-4" /></button></article>)}</div></div>)}
    </section>
    {selected && <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4"><form onSubmit={submit} className="w-full max-w-lg rounded-2xl bg-white p-6"><div className="flex items-start justify-between"><div><p className="text-xs uppercase tracking-widest text-[#A8794E]">Design enquiry</p><h2 className="mt-1 text-xl font-semibold text-[#3B241A]">{selected.name}</h2></div><button type="button" onClick={() => setSelected(null)} className="rounded-lg px-3 py-1 text-slate-500">Close</button></div><div className="mt-5 space-y-3"><div className="grid grid-cols-2 gap-3"><input required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} placeholder="First name" className="rounded-lg border p-3 text-sm" /><input required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} placeholder="Last name" className="rounded-lg border p-3 text-sm" /></div><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email address" className="w-full rounded-lg border p-3 text-sm" /><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone number" className="w-full rounded-lg border p-3 text-sm" /><textarea value={form.projectDetails} onChange={(e) => setForm({ ...form, projectDetails: e.target.value })} placeholder="Describe your project and requirements" rows={4} maxLength={3000} className="w-full rounded-lg border p-3 text-sm" /><button disabled={submitting} className="w-full rounded-full bg-[#3B241A] py-3 font-semibold text-white disabled:opacity-50">{submitting ? "Sending…" : "Send design enquiry"}</button></div></form></div>}
    {message && <div role="status" className="fixed bottom-5 right-5 z-50 max-w-md rounded-xl bg-white p-4 text-sm text-slate-700 shadow-xl">{message}<button onClick={() => setMessage("")} className="ml-3 font-semibold text-[#A8794E]">Close</button></div>}
  </main>;
}
