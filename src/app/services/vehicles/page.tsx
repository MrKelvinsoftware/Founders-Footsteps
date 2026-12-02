"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { Car, Search, Filter, Phone, MessageCircle, Heart, ChevronRight, CheckCircle2, Fuel, Settings2, Calendar, MapPin, ArrowRight } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { addSubmission } from "@/lib/submissions";

type Vehicle = {
  id: string;
  type: "sale" | "rental";
  make: string;
  model: string;
  year: number;
  condition: "new" | "used" | "certified";
  mileage?: number;
  fuelType: string;
  transmission: string;
  color: string;
  price: number;
  priceLabel?: string;
  description: string;
  images: string[];
  features: string[];
  location: string;
  isAvailable: boolean;
};

// Seed data — in production these come from the admin CMS (/api/admin/cms?slug=admin-cars)
const VEHICLES: Vehicle[] = [
  {
    id: "v001", type: "sale", make: "Toyota", model: "Land Cruiser", year: 2022,
    condition: "used", mileage: 45000, fuelType: "Diesel", transmission: "Automatic",
    color: "White", price: 180000, description: "Well-maintained Toyota Land Cruiser V8. Full service history, accident-free. Fitted with bull bar, tow bar. Accra-registered.",
    images: ["https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800&q=80"],
    features: ["Full leather seats", "8-seater", "4x4", "Reverse camera", "Blind-spot monitor"],
    location: "Accra", isAvailable: true,
  },
  {
    id: "v002", type: "sale", make: "Mercedes-Benz", model: "GLE 350", year: 2021,
    condition: "used", mileage: 32000, fuelType: "Petrol", transmission: "Automatic",
    color: "Black", price: 320000, description: "Mercedes-Benz GLE 350 in immaculate condition. Single owner, serviced at official dealer. Panoramic roof, full spec.",
    images: ["https://images.unsplash.com/photo-1618843479313-6f7a4d6f3f9b?w=800&q=80"],
    features: ["Panoramic roof", "Burmester sound", "Adaptive cruise", "Active parking assist"],
    location: "Accra", isAvailable: true,
  },
  {
    id: "v003", type: "sale", make: "Toyota", model: "Corolla", year: 2023,
    condition: "new", fuelType: "Hybrid", transmission: "Automatic",
    color: "Silver", price: 92000, description: "Brand new Toyota Corolla 2023 Hybrid. Exceptional fuel economy, 5-year manufacturer warranty included.",
    images: ["https://images.unsplash.com/photo-1590362891991-f776e747a588?w=800&q=80"],
    features: ["Hybrid engine", "Apple CarPlay", "7 airbags", "Lane departure alert", "5yr warranty"],
    location: "Accra", isAvailable: true,
  },
  {
    id: "v004", type: "sale", make: "Ford", model: "Ranger Wildtrak", year: 2022,
    condition: "used", mileage: 28000, fuelType: "Diesel", transmission: "Automatic",
    color: "Orange", price: 145000, description: "Ford Ranger Wildtrak double cab. Hard tonneau cover, nudge bar, running boards. Perfect for business or adventure.",
    images: ["https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?w=800&q=80"],
    features: ["Hard cover", "Sync 3 infotainment", "360° camera", "Bi-xenon headlights"],
    location: "Kumasi", isAvailable: true,
  },
  {
    id: "v005", type: "sale", make: "Volkswagen", model: "Tiguan", year: 2022,
    condition: "certified", mileage: 19000, fuelType: "Petrol", transmission: "Automatic",
    color: "Deep Black", price: 195000, description: "Certified pre-owned VW Tiguan. Full VW inspection passed. R-Line edition with 19\" alloys and digital cockpit.",
    images: ["https://images.unsplash.com/photo-1616422285623-13ff0162193c?w=800&q=80"],
    features: ["Digital cockpit", "R-Line body kit", "Wireless charging", "3-zone climate"],
    location: "Accra", isAvailable: true,
  },
];

const MAKES = ["All", "Toyota", "Mercedes-Benz", "Ford", "Volkswagen", "Honda", "Hyundai", "BMW"];
const CONDITIONS = ["All", "New", "Used", "Certified Pre-Owned"];

export default function VehicleSalesPage() {
  const { user } = useAuth();
  const [makeFilter, setMakeFilter] = useState("All");
  const [conditionFilter, setConditionFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [maxPrice, setMaxPrice] = useState(500000);
  const [selected, setSelected] = useState<Vehicle | null>(null);
  const [inquiryForm, setInquiryForm] = useState({ name: user?.firstName ? `${user.firstName} ${user.lastName}` : "", email: user?.email || "", phone: user?.phone || "", message: "" });
  const [inquired, setInquired] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try { return JSON.parse(localStorage.getItem("ff_wishlist") || "[]"); } catch { return []; }
  });

  useEffect(() => {
    if (user) {
      setInquiryForm({ name: `${user.firstName || ""} ${user.lastName || ""}`.trim(), email: user.email, phone: user.phone || "", message: "" });
    }
  }, [user]);

  const toggleFav = (id: string) => {
    const next = favorites.includes(id) ? favorites.filter((x) => x !== id) : [...favorites, id];
    setFavorites(next);
    localStorage.setItem("ff_wishlist", JSON.stringify(next));
  };

  const filtered = useMemo(() => VEHICLES.filter((v) => {
    if (makeFilter !== "All" && v.make !== makeFilter) return false;
    if (conditionFilter !== "All" && !v.condition.toLowerCase().includes(conditionFilter.toLowerCase().replace("certified pre-owned", "certified").replace("new", "new").replace("used", "used"))) return false;
    if (search && !`${v.make} ${v.model} ${v.year}`.toLowerCase().includes(search.toLowerCase())) return false;
    if (v.price > maxPrice) return false;
    return true;
  }), [makeFilter, conditionFilter, search, maxPrice]);

  const submitInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    await addSubmission({
      type: "car-rental",
      customer: {
        firstName: inquiryForm.name.split(" ")[0] || "Guest",
        lastName: inquiryForm.name.split(" ").slice(1).join(" "),
        email: inquiryForm.email,
        phone: inquiryForm.phone,
      },
      summary: `Vehicle inquiry: ${selected.year} ${selected.make} ${selected.model} — GH₵${selected.price.toLocaleString()}`,
      payload: {
        kind: "car-sale",
        vehicleId: selected.id,
        make: selected.make,
        model: selected.model,
        year: selected.year,
        price: selected.price,
        condition: selected.condition,
        message: inquiryForm.message,
        inquiryType: "purchase_inquiry",
      },
    });
    setInquired(true);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Hero */}
      <section className="bg-slate-900 text-white py-14">
        <div className="container mx-auto px-4">
          <p className="text-[11px] uppercase tracking-[0.28em] text-blue-300 font-semibold mb-3">Automotive</p>
          <h1 className="font-display text-4xl md:text-5xl leading-tight mb-4">Buy Your Next Car.<br /><span className="text-blue-400">Trusted. Transparent. Ghana.</span></h1>
          <p className="text-white/70 text-lg max-w-2xl mb-8">Browse new and used vehicles with verified history. Make an inquiry, schedule a test drive, or contact us directly.</p>
          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-2 text-white/60 text-sm"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Genuine listings</div>
            <div className="flex items-center gap-2 text-white/60 text-sm"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Inspection available</div>
            <div className="flex items-center gap-2 text-white/60 text-sm"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Financing options</div>
          </div>
        </div>
      </section>

      {/* Search + filters */}
      <section className="bg-white border-b border-slate-200 py-4 sticky top-0 z-30">
        <div className="container mx-auto px-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-48">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search make, model, year…" className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 text-sm" />
            </div>
            <select value={makeFilter} onChange={(e) => setMakeFilter(e.target.value)} className="px-3 py-2.5 rounded-lg border border-slate-200 text-sm bg-white">
              {MAKES.map((m) => <option key={m}>{m}</option>)}
            </select>
            <select value={conditionFilter} onChange={(e) => setConditionFilter(e.target.value)} className="px-3 py-2.5 rounded-lg border border-slate-200 text-sm bg-white">
              {CONDITIONS.map((c) => <option key={c}>{c}</option>)}
            </select>
            <div className="flex items-center gap-2 text-sm text-slate-600">
              Max: <span className="font-semibold">GH₵{maxPrice.toLocaleString()}</span>
              <input type="range" min={50000} max={500000} step={10000} value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} className="w-28 accent-blue-600" />
            </div>
          </div>
        </div>
      </section>

      {/* Listings */}
      <section className="container mx-auto px-4 py-10">
        {filtered.length === 0 ? (
          <div className="text-center py-20">
            <Car className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500">No vehicles match your filters. Try adjusting them.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filtered.map((v) => {
              const isFav = favorites.includes(v.id);
              return (
                <article key={v.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-xl transition-all group">
                  <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                    <img src={v.images[0]} alt={`${v.year} ${v.make} ${v.model}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    <div className="absolute top-3 left-3 flex gap-2">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${v.condition === "new" ? "bg-emerald-500 text-white" : v.condition === "certified" ? "bg-blue-500 text-white" : "bg-white text-slate-800"}`}>
                        {v.condition === "certified" ? "Certified" : v.condition}
                      </span>
                    </div>
                    <button onClick={() => toggleFav(v.id)} className={`absolute top-3 right-3 w-9 h-9 rounded-full shadow flex items-center justify-center transition-all ${isFav ? "bg-red-500 text-white" : "bg-white text-slate-600 hover:bg-red-50"}`}>
                      <Heart className={`w-4 h-4 ${isFav ? "fill-white" : ""}`} />
                    </button>
                  </div>
                  <div className="p-5">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-display text-xl text-slate-900">{v.year} {v.make} {v.model}</h3>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5"><MapPin className="w-3 h-3" /> {v.location}</p>
                      </div>
                      <p className="font-display text-xl text-blue-600">GH₵{v.price.toLocaleString()}</p>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs text-slate-500 my-3">
                      <span className="flex items-center gap-1"><Fuel className="w-3 h-3" /> {v.fuelType}</span>
                      <span className="flex items-center gap-1"><Settings2 className="w-3 h-3" /> {v.transmission}</span>
                      {v.mileage && <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {v.mileage.toLocaleString()} km</span>}
                    </div>
                    <div className="flex gap-2 mt-4">
                      <button
                        onClick={() => { setSelected(v); setInquired(false); }}
                        className="flex-1 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-blue-600 transition"
                      >
                        Make Inquiry
                      </button>
                      <a href={`https://wa.me/233257664762?text=I'm%20interested%20in%20the%20${v.year}%20${v.make}%20${v.model}%20at%20GH₵${v.price.toLocaleString()}`} target="_blank" rel="noreferrer" className="px-3 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-green-50 hover:border-green-300 text-sm transition">
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Inquiry modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setSelected(null)} />
          <div className="relative bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <button onClick={() => setSelected(null)} className="absolute top-4 right-4 p-1.5 hover:bg-slate-100 rounded-lg text-slate-500">✕</button>
              {inquired ? (
                <div className="text-center py-8">
                  <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
                  <h3 className="font-display text-2xl text-slate-900 mb-2">Inquiry Sent!</h3>
                  <p className="text-slate-600 mb-4">Our team will contact you within 2 hours to discuss the vehicle and arrange viewing.</p>
                  <button onClick={() => setSelected(null)} className="px-6 py-2.5 rounded-full bg-slate-900 text-white font-semibold">Close</button>
                </div>
              ) : (
                <>
                  <h3 className="font-display text-xl text-slate-900 mb-1">Inquire About This Vehicle</h3>
                  <p className="text-slate-600 text-sm mb-5">{selected.year} {selected.make} {selected.model} — GH₵{selected.price.toLocaleString()}</p>
                  <form onSubmit={submitInquiry} className="space-y-3">
                    <input required placeholder="Full name" value={inquiryForm.name} onChange={(e) => setInquiryForm({ ...inquiryForm, name: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm" />
                    <input required type="email" placeholder="Email" value={inquiryForm.email} onChange={(e) => setInquiryForm({ ...inquiryForm, email: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm" />
                    <input type="tel" placeholder="Phone / WhatsApp" value={inquiryForm.phone} onChange={(e) => setInquiryForm({ ...inquiryForm, phone: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm" />
                    <textarea placeholder="Tell us how you want to pay, preferred viewing time, or any questions…" value={inquiryForm.message} onChange={(e) => setInquiryForm({ ...inquiryForm, message: e.target.value })} rows={3} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm resize-none" />
                    <button type="submit" className="w-full py-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition">Send Inquiry</button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
