"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock3, Rocket, Save } from "lucide-react";
import { DEFAULT_SERVICE_LAUNCH, normalizeServiceLaunch, type ServiceLaunchConfig } from "@/lib/serviceLaunch";

const SERVICES = [
  { key: "marketplace", name: "Marketplace", detail: "The first public business and primary launch destination." },
  { key: "catering-events", name: "Victory Events", detail: "Events and catering business under the Group." },
  { key: "construction", name: "Construction & Real Estate", detail: "Construction, renovation and property services." },
  { key: "car-rental", name: "Car Services", detail: "Vehicle rentals, sales and related services." },
  { key: "travel-trips", name: "Travel & Trips", detail: "Travel planning and trip services." },
  { key: "salon-beauty", name: "Salon & Beauty", detail: "Personal care and beauty services." },
  { key: "logistics", name: "Logistics", detail: "Shipping, delivery and logistics services." },
  { key: "tech-repairs", name: "Tech & IT Solutions", detail: "Technology support and IT services." },
  { key: "graphic-design", name: "Graphic Design", detail: "Creative and brand design services." },
];

export default function LaunchControlPage() {
  const [config, setConfig] = useState<ServiceLaunchConfig>(DEFAULT_SERVICE_LAUNCH);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    fetch("/api/admin/cms?slug=service-launch-config", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => { if (d?.ok && d.data) setConfig(normalizeServiceLaunch(d.data)); })
      .catch(() => setNotice("Could not load saved launch settings. Showing safe defaults."))
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true); setNotice("");
    try {
      const response = await fetch("/api/admin/cms", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: "service-launch-config", title: "Service Launch Control", data: config }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || "Save failed");
      setNotice("Launch settings saved. Public service pages now follow these settings.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not save launch settings."); }
    finally { setSaving(false); }
  };

  const liveCount = SERVICES.filter((service) => config[service.key] === "live").length;
  const publicSiteLive = config.site === "live";
  return <div className="min-h-screen bg-[#eef1f6]">
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="flex items-center gap-3 px-5 py-4 md:px-7">
        <Link href="/admin" className="rounded-lg p-2 hover:bg-slate-100"><ArrowLeft className="h-5 w-5" /></Link>
        <div><p className="text-[10px] font-bold uppercase tracking-[.25em] text-indigo-600">Group management</p><h1 className="text-xl font-bold text-slate-900">Launch control</h1></div>
      </div>
    </header>
    <main className="mx-auto max-w-5xl space-y-6 p-5 md:p-8">
      <section className="rounded-2xl bg-[#3B241A] p-6 text-white md:p-8">
        <div className="flex items-center gap-2 text-[#DCCBB5]"><Rocket className="h-4 w-4" /><span className="text-xs font-bold uppercase tracking-[.22em]">Founders &amp; Footsteps Group</span></div>
        <h2 className="mt-3 text-2xl font-black md:text-3xl">Choose what the public can access.</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/70">The entire public website starts in Coming Soon. Turn the public site Live only when the launch checks are complete, then enable each business line independently. Admin pages remain available while the public site is closed.</p>
        <div className="mt-5 flex gap-6 text-sm"><span><strong className="text-2xl">{liveCount}</strong><span className="ml-2 text-white/65">Businesses live</span></span><span><strong className="text-2xl">{SERVICES.length-liveCount}</strong><span className="ml-2 text-white/65">Coming soon</span></span></div>
      </section>
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-bold text-slate-900">Public website access</h3>
          <p className="mt-1 text-sm text-slate-500">This master switch controls public pages. Admin access remains available either way.</p>
          <span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${publicSiteLive ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{publicSiteLive ? "Public site live" : "Entire site coming soon"}</span>
        </div>
        <button type="button" disabled={loading} onClick={() => setConfig((current) => ({ ...current, site: publicSiteLive ? "coming-soon" : "live" }))} className={`inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-bold transition disabled:opacity-50 ${publicSiteLive ? "border border-slate-200 text-slate-700 hover:bg-slate-50" : "bg-[#3B241A] text-white hover:bg-[#68432F]"}`}>{publicSiteLive ? "Close public site" : "Open public site"}</button>
      </section>
      <section className="space-y-3">
        {SERVICES.map((service) => {
          const live = config[service.key] === "live";
          return <div key={service.key} className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3"><div className={`mt-0.5 rounded-xl p-2 ${live ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"}`}>{live ? <CheckCircle2 className="h-5 w-5" /> : <Clock3 className="h-5 w-5" />}</div><div><h3 className="font-bold text-slate-900">{service.name}</h3><p className="mt-1 text-sm text-slate-500">{service.detail}</p><span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${live ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{live ? "Live" : "Coming Soon"}</span></div></div>
            <button type="button" disabled={loading} onClick={() => setConfig((current) => ({ ...current, [service.key]: live ? "coming-soon" : "live" }))} className={`inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-bold transition ${live ? "border border-slate-200 text-slate-700 hover:bg-slate-50" : "bg-[#3B241A] text-white hover:bg-[#68432F]"} disabled:cursor-not-allowed disabled:opacity-50`}>{live ? "Move to Coming Soon" : "Turn Live"}</button>
          </div>;
        })}
      </section>
      {notice && <p role="status" className="rounded-xl bg-white p-4 text-sm text-slate-700">{notice}</p>}
      <div className="sticky bottom-3 flex justify-end"><button onClick={save} disabled={saving || loading} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-indigo-600 px-7 font-bold text-white shadow-lg hover:bg-indigo-700 disabled:opacity-50"><Save className="h-4 w-4" />{saving ? "Saving…" : "Save launch settings"}</button></div>
    </main>
  </div>;
}
