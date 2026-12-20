"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Plane, Calendar, Users, MapPin, CheckCircle, Briefcase, Heart } from "lucide-react";
import { addSubmission } from "@/lib/submissions";
import ServiceInfoBanner from "@/components/ServiceInfoBanner";

type Trip = {
  id: string;
  name: string;
  slug?: string;
  duration: string;
  price: number;
  departureDate: string;
  image: string;
  description?: string;
  includes: string[];
  itinerary: string[];
};

export default function TravelTripsPage() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [tripsLoading, setTripsLoading] = useState(true);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/cms?slug=trips", { cache: "no-store" })
      .then((response) => response.json())
      .then((json) => {
        const saved = json?.data?.content?.trips;
        if (active && json?.ok && Array.isArray(saved)) {
          const today = new Date(); today.setHours(0, 0, 0, 0);
          setTrips(saved.filter((trip: Trip) => {
            const departure = new Date(trip.departureDate);
            return trip && typeof trip.id === "string" && typeof trip.name === "string" &&
              Number.isFinite(Number(trip.price)) && Number(trip.price) > 0 && !Number.isNaN(departure.getTime()) && departure >= today;
          }));
        }
      })
      .catch(() => { if (active) setSubmitError("Trip information could not be loaded. Please try again later."); })
      .finally(() => { if (active) setTripsLoading(false); });
    return () => { active = false; };
  }, []);
  const [selected, setSelected] = useState<Trip | null>(null);
  const [form, setForm] = useState({ travelers: "1", firstName: "", lastName: "", email: "", phone: "" });
  const [done, setDone] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      return JSON.parse(localStorage.getItem("ff_wishlist") || "[]");
    } catch {
      return [];
    }
  });

  const toggleFavorite = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next = favorites.includes(id) ? favorites.filter((x) => x !== id) : [...favorites, id];
    setFavorites(next);
    localStorage.setItem("ff_wishlist", JSON.stringify(next));
  };



  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSubmitError("");
    const result = await addSubmission({
      type: "travel",
      currency: "GHS",
      customer: { firstName: form.firstName, lastName: form.lastName, email: form.email, phone: form.phone },
      summary: `Travel enquiry: ${selected.name} · ${form.travelers} traveller(s) · departure ${selected.departureDate}`,
      payload: { tripId: selected.id, tripName: selected.name, duration: selected.duration, departureDate: selected.departureDate, travelers: form.travelers },
    });
    if (result) setDone(true);
    else setSubmitError("We could not send your travel enquiry. Please try again.");
  };

  return (
    <div className="min-h-screen bg-[#fafaf7]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-slate-900 text-white">
        <div className="absolute inset-0 opacity-40">
          <img src="https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=1920&q=80" alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/50 to-slate-950" />
        </div>
        <div className="relative container mx-auto px-4 py-20">
          <p className="text-[11px] uppercase tracking-[0.28em] text-cyan-300 font-semibold mb-4 flex items-center gap-2"><span className="w-6 h-[1px] bg-cyan-400" /> Travel desk</p>
          <h1 className="font-display text-4xl md:text-5xl leading-tight mb-5 max-w-3xl">Explore trips published by our travel team.</h1>
          <p className="text-white/70 text-lg max-w-2xl">Review the trip details and send an enquiry. Our team will confirm the itinerary, inclusions, dates and final price before any payment is requested.</p>
        </div>
      </section>

      <ServiceInfoBanner slug="travel-trips" />

      {/* Trips */}
      <section className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {tripsLoading ? <p className="col-span-full py-12 text-center text-slate-500">Loading published trips…</p> : trips.length === 0 ? <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><h2 className="text-xl font-semibold text-slate-900">No trips are currently published</h2><p className="mt-2 text-sm text-slate-600">Please check back later or contact our travel team.</p></div> : trips.map((t, i) => {
            const isFav = favorites.includes(t.id);
            return (
              <article key={t.id} className="group bg-white rounded-3xl overflow-hidden border border-slate-200 hover:shadow-2xl transition-all animate-rise" style={{ animationDelay: `${i * 80}ms` }}>
                <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">
                  <img src={t.image} alt={t.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <div className="absolute top-4 left-4 flex gap-2">
                    <span className="px-3 py-1 rounded-full bg-cyan-500 text-white text-[10px] font-bold uppercase tracking-widest">Enquire for details</span>
                  </div>
                  <button
                    onClick={(e) => toggleFavorite(t.id, e)}
                    className={`absolute top-3 right-3 w-9 h-9 rounded-full shadow flex items-center justify-center transition-all ${
                      isFav ? "bg-red-500 text-white" : "bg-white/90 text-slate-600 hover:bg-red-50 hover:text-red-500"
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isFav ? "fill-white" : ""}`} />
                  </button>
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <p className="text-xs uppercase tracking-widest text-cyan-300 mb-1 flex items-center gap-1"><Calendar className="w-3 h-3" /> Departs {t.departureDate}</p>
                    <h3 className="font-display text-2xl leading-tight">{t.name}</h3>
                    <p className="text-white/80 text-sm mt-1">{t.duration}</p>
                  </div>
                </div>

                <div className="p-6">
                  {t.description && <p className="text-slate-600 mb-5">{t.description}</p>}

                  <div className="mb-5">
                    <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-2 flex items-center gap-1"><Briefcase className="w-3 h-3" /> Package includes</p>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                      {t.includes.slice(0, 8).map((x) => (
                        <p key={x} className="text-sm text-slate-700 flex items-center gap-1.5"><CheckCircle className="w-3.5 h-3.5 text-cyan-600 flex-shrink-0" /> {x}</p>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-end justify-between pt-4 border-t border-slate-100">
                    <div>
                      <p className="font-display text-3xl text-slate-900">GH₵{t.price.toLocaleString()}</p>
                      <p className="text-xs text-slate-500">indicative starting price per person</p>
                    </div>
                    <button onClick={() => { setSelected(t); setDone(false); }} className="px-6 py-3 rounded-full bg-slate-900 text-white font-semibold hover:bg-cyan-500 transition-colors">Send an enquiry</button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Booking drawer */}
      {selected && !done && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setSelected(null)} />
          <div className="relative w-full max-w-lg bg-white h-full overflow-y-auto shadow-2xl animate-[slideInRight_.3s_ease]">
            <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.28em] text-cyan-600 font-semibold">Travel enquiry</p>
                <h2 className="font-display text-xl text-slate-900 leading-none mt-1">{selected.name}</h2>
              </div>
              <button onClick={() => setSelected(null)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-600">✕</button>
            </div>

            <form onSubmit={submit} className="p-6 space-y-5">
              <div>
                <label className="text-xs font-semibold uppercase tracking-widest text-slate-700 block mb-2"><Users className="w-3.5 h-3.5 inline mr-1" /> Number of travellers</label>
                <div className="grid grid-cols-4 gap-2">
                  {["1", "2", "3", "4"].map((n) => (
                    <button key={n} type="button" onClick={() => setForm({ ...form, travelers: n })} className={`py-2.5 rounded-lg text-sm font-semibold ${form.travelers === n ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"}`}>{n}</button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="First name" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className="px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-cyan-500" />
                <input required placeholder="Last name" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className="px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-cyan-500" />
                <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-cyan-500" />
                <input required type="tel" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-cyan-500" />
              </div>

              {submitError && <p role="alert" className="text-sm text-red-600">{submitError}</p>}
              <p className="text-xs text-slate-500">The displayed price is indicative only. Our team will confirm the final itinerary, inclusions and price before payment.</p>

              <button type="submit" className="w-full py-3.5 rounded-full bg-cyan-600 text-white font-semibold hover:bg-cyan-700 flex items-center justify-center gap-2">Send travel enquiry</button>
            </form>
          </div>
        </div>
      )}

      {done && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-10 max-w-md text-center shadow-2xl">
            <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-5"><CheckCircle className="w-10 h-10 text-emerald-600" /></div>
            <h3 className="font-display text-2xl text-slate-900 mb-2">Travel enquiry received</h3>
            <p className="text-slate-600 mb-2">{selected.name} · {form.travelers} traveller{form.travelers === "1" ? "" : "s"}</p>
            
            <p className="text-sm text-slate-500 mb-5">Our team will contact you using the details provided.</p>
            <button onClick={() => { setDone(false); setSelected(null); }} className="px-6 py-3 rounded-full bg-slate-900 text-white font-semibold">Done</button>
          </div>
        </div>
      )}

      <style jsx global>{`
        @keyframes slideInRight { from { transform: translateX(100%); } to { transform: translateX(0); } }
      `}</style>
    </div>
  );
}
