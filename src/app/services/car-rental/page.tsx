"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  Car, Calendar, MapPin, Fuel, Settings2, CheckCircle, ArrowRight,
  Search, Heart, ShoppingCart, MessageCircle, Check, Package, Shield, Truck,
  X, AlertCircle,
} from "lucide-react";
import { addSubmission } from "@/lib/submissions";
import ServiceInfoBanner from "@/components/ServiceInfoBanner";
import { useAuth } from "@/components/AuthProvider";
import { addToCart, toggleWishlist, isWishlisted } from "@/lib/cartStorage";

// ── Types ───────────────────────────────────────────────────────────────────
type CarType = {
  id: string; name: string; category: string; transmission: string;
  fuel: string; seats: number; luggage: number; daily: number;
  image: string; features: string[]; stock?: number;
};

type Vehicle = {
  id: string; make: string; model: string; year: number;
  condition: "new" | "used" | "certified"; mileage?: number;
  fuelType: string; transmission: string; color: string; price: number;
  description: string; images: string[]; location: string;
};

type SparePart = {
  id: string; name: string; partNumber: string; brand: string;
  category: string; compatibility: string[]; price: number;
  stock: number; condition: string; image: string;
};

type Tab = "rentals" | "vehicles" | "parts";

// ── Seed data ────────────────────────────────────────────────────────────────
const seedCars: CarType[] = [];
const VEHICLES: Vehicle[] = [];
const PARTS: SparePart[] = [];

const CAR_CATEGORIES = ["All", "Economy", "Compact", "Sedan", "SUV", "Luxury", "Van"];
const PART_CATEGORIES = ["All", "Engine", "Brakes", "Suspension", "Electrical", "Cooling"];

// ── Main component ──────────────────────────────────────────────────────────
export default function CarServicesPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("rentals");

  // ── Rental state ─────────────────────────────────────────────────────────
  const [cars, setCars] = useState<CarType[]>([]);
  const [carsLoading, setCarsLoading] = useState(true);
  useEffect(() => {
    let active = true;
    fetch("/api/cms?slug=cars", { cache: "no-store" })
      .then((response) => response.json())
      .then((json) => {
        const content = json?.data?.content;
        const custom = Array.isArray(content?.custom) ? content.custom : [];
        const hidden = new Set(Array.isArray(content?.hidden) ? content.hidden : []);
        if (active && json?.ok) setCars(custom.filter((car: CarType) => car && typeof car.id === "string" && typeof car.name === "string" && Number(car.daily) > 0 && !hidden.has(car.id)));
      })
      .catch(() => { if (active) setCars([]); })
      .finally(() => { if (active) setCarsLoading(false); });
    return () => { active = false; };
  }, []);
  const [carCategory, setCarCategory] = useState("All");
  const [pickupDate, setPickupDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [carSearch, setCarSearch] = useState("");
  const [bookedCar, setBookedCar] = useState<CarType | null>(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "", location: "" });
  const [submitted, setSubmitted] = useState(false);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");

  // ── Vehicle sales state ───────────────────────────────────────────────────
  const [vehicleSearch, setVehicleSearch] = useState("");
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [inquiryForm, setInquiryForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [inquired, setInquired] = useState(false);

  // ── Spare parts state ─────────────────────────────────────────────────────
  const [partSearch, setPartSearch] = useState("");
  const [vehicleQuery, setVehicleQuery] = useState("");
  const [partCategory, setPartCategory] = useState("All");
  const [addedParts, setAddedParts] = useState<Record<string, boolean>>({});

  const [favorites, setFavorites] = useState<string[]>([]);
  useEffect(() => {
    try { setFavorites(JSON.parse(localStorage.getItem("ff_wishlist") || "[]")); } catch { /* */ }
  }, []);

  useEffect(() => {
    if (user) {
      setForm((p) => ({ ...p, name: `${user.firstName || ""} ${user.lastName || ""}`.trim(), email: user.email, phone: user.phone || p.phone }));
      setInquiryForm((p) => ({ ...p, name: `${user.firstName || ""} ${user.lastName || ""}`.trim(), email: user.email }));
    }
  }, [user]);

  const days = useMemo(() => {
    if (!pickupDate || !returnDate) return 1;
    const diff = new Date(returnDate).getTime() - new Date(pickupDate).getTime();
    return Math.max(1, Math.ceil(diff / 86400000));
  }, [pickupDate, returnDate]);

  const filteredCars = cars.filter((c) => {
    if (carCategory !== "All" && c.category !== carCategory) return false;
    if (carSearch && !c.name.toLowerCase().includes(carSearch.toLowerCase())) return false;
    return true;
  });

  const filteredVehicles = VEHICLES.filter((v) => {
    if (vehicleSearch && !`${v.make} ${v.model} ${v.year}`.toLowerCase().includes(vehicleSearch.toLowerCase())) return false;
    return true;
  });

  const filteredParts = PARTS.filter((p) => {
    if (partCategory !== "All" && p.category !== partCategory) return false;
    if (vehicleQuery && !p.compatibility.some((c) => c.toLowerCase().includes(vehicleQuery.toLowerCase()))) return false;
    if (partSearch && !`${p.name} ${p.brand} ${p.partNumber}`.toLowerCase().includes(partSearch.toLowerCase())) return false;
    return true;
  });

  const submitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookedCar || !pickupDate || !returnDate || new Date(returnDate) <= new Date(pickupDate)) {
      setPayError("Choose a valid pickup and return date.");
      return;
    }
    setPaying(true); setPayError("");
    const customerEmail = user?.email || form.email;
    const customerName = user ? `${user.firstName} ${user.lastName}` : form.name;
    const result = await addSubmission({
      type: "car-rental",
      currency: "GHS",
      customer: { firstName: user ? user.firstName : (form.name.split(" ")[0] || "Guest"), lastName: user ? user.lastName : form.name.split(" ").slice(1).join(" "), email: customerEmail, phone: user?.phone || form.phone },
      summary: `Car rental enquiry: ${bookedCar.name} · ${days} day(s) · pickup ${pickupDate} · return ${returnDate}`,
      payload: { kind: "car-rental-enquiry", carId: bookedCar.id, car: bookedCar.name, category: bookedCar.category, days, pickupDate, returnDate, location: form.location },
    });
    setPaying(false);
    if (result) { setSubmitted(true); setBookedCar(null); }
    else setPayError("We could not send your enquiry. Please try again.");
  };

  const submitVehicleInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicle) return;
    await addSubmission({
      type: "car-rental",
      customer: { firstName: inquiryForm.name.split(" ")[0] || "Guest", lastName: inquiryForm.name.split(" ").slice(1).join(" "), email: inquiryForm.email, phone: inquiryForm.phone },
      summary: `Vehicle inquiry: ${selectedVehicle.year} ${selectedVehicle.make} ${selectedVehicle.model} — GH₵${selectedVehicle.price.toLocaleString()}`,
      payload: { kind: "car-sale", vehicleId: selectedVehicle.id, make: selectedVehicle.make, model: selectedVehicle.model, year: selectedVehicle.year, price: selectedVehicle.price, message: inquiryForm.message },
    });
    setInquired(true);
  };

  const handleAddPart = (part: SparePart) => {
    addToCart({ id: part.id, name: part.name, slug: `spare-${part.id}`, price: part.price, quantity: 1, image: part.image });
    setAddedParts((p) => ({ ...p, [part.id]: true }));
    setTimeout(() => setAddedParts((p) => ({ ...p, [part.id]: false })), 2000);
  };

  const toggleFav = (id: string, e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    const next = favorites.includes(id) ? favorites.filter((x) => x !== id) : [...favorites, id];
    setFavorites(next);
    localStorage.setItem("ff_wishlist", JSON.stringify(next));
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-10 max-w-md w-full text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="w-8 h-8 text-emerald-600" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">Rental enquiry received</h2>
          <p className="text-slate-500 text-sm mb-6">Our team will review your request and contact you to discuss the rental details and final price.</p>
          <button onClick={() => setSubmitted(false)} className="mt-6 px-6 py-2.5 rounded-lg bg-slate-900 text-white font-semibold text-sm hover:bg-blue-600 transition-colors">Book another</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Hero */}
      <section className="bg-slate-900 text-white">
        <div className="container mx-auto px-4 py-14">
          <p className="text-[11px] uppercase tracking-[0.28em] text-blue-300 font-semibold mb-2">Car Services</p>
          <h1 className="font-display text-4xl md:text-5xl mb-3 leading-tight">
            Car Rental Enquiries
          </h1>
          <p className="text-slate-400 text-base max-w-2xl">
            Browse vehicles published by the admin and send a rental enquiry. The team will confirm the terms and final price before any payment is requested.
          </p>
        </div>
      </section>

      <ServiceInfoBanner slug="car-rental" />

      {/* Tab navigation */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="container mx-auto px-4">
          <div className="flex gap-1 overflow-x-auto py-3 scrollbar-hide">
            {([
              { id: "rentals",  label: "Car Rental Enquiries", icon: Car },
            ] as { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[]).map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold whitespace-nowrap transition-all ${active ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <t.icon className="w-4 h-4" /> {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ══ TAB: RENTALS ══════════════════════════════════════════════════════ */}
      {tab === "rentals" && (
        <section className="container mx-auto px-4 py-8">
          {/* Date / search bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-500 mb-1">Pick-up location</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Accra, Kumasi…" className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Pick-up date</label>
                <input type="date" value={pickupDate} onChange={(e) => setPickupDate(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Return date</label>
                <input type="date" value={returnDate} onChange={(e) => setReturnDate(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm" />
              </div>
              <div className="flex items-end">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input value={carSearch} onChange={(e) => setCarSearch(e.target.value)} placeholder="Search cars…" className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 text-sm" />
                </div>
              </div>
            </div>
          </div>

          {/* Category filter */}
          <div className="flex flex-wrap gap-2 mb-6">
            {CAR_CATEGORIES.map((c) => (
              <button key={c} onClick={() => setCarCategory(c)} className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${carCategory === c ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"}`}>{c}</button>
            ))}
          </div>

          {days > 1 && (
            <div className="mb-5 flex items-center gap-2 px-4 py-3 rounded-lg bg-blue-50 border border-blue-100 text-blue-800 text-sm">
              <Calendar className="w-4 h-4" />
              <strong>{days} days</strong> selected — totals shown below include all rental days
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {carsLoading ? <p className="col-span-full py-12 text-center text-slate-500">Loading vehicles…</p> : filteredCars.length === 0 ? <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><h2 className="text-xl font-semibold text-slate-900">No rental vehicles are published yet</h2><p className="mt-2 text-sm text-slate-600">Please check back later.</p></div> : filteredCars.map((car) => {
              const isFav = favorites.includes(car.id);
              const total = car.daily * days;
              return (
                <div key={car.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden group hover:shadow-lg transition-all">
                  <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                    <img src={car.image} alt={car.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    <span className="absolute top-3 left-3 px-2.5 py-1 bg-white/95 text-slate-800 text-xs font-semibold rounded">{car.category}</span>
                    <button onClick={(e) => toggleFav(car.id, e)} className={`absolute top-3 right-3 w-8 h-8 rounded-full shadow flex items-center justify-center transition-all ${isFav ? "bg-red-500 text-white" : "bg-white text-slate-600"}`}>
                      <Heart className={`w-4 h-4 ${isFav ? "fill-white" : ""}`} />
                    </button>
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold text-slate-900 mb-2">{car.name}</h3>
                    <div className="flex flex-wrap gap-3 text-xs text-slate-500 mb-3">
                      <span className="flex items-center gap-1"><Settings2 className="w-3 h-3" />{car.transmission}</span>
                      <span className="flex items-center gap-1"><Fuel className="w-3 h-3" />{car.fuel}</span>
                      <span className="flex items-center gap-1">👥 {car.seats} seats</span>
                    </div>
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="font-display text-xl text-blue-600">GH₵{car.daily.toLocaleString()}<span className="text-sm text-slate-400">/day indicative</span></p>
                        {days > 1 && <p className="text-xs text-slate-500">Total: GH₵{total.toLocaleString()} for {days} days</p>}
                      </div>
                    </div>
                    <button
                      onClick={() => { setBookedCar(car); }}
                      
                      className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50 transition-colors"
                    >
                      Enquire about this car
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ══ TAB: VEHICLE SALES ════════════════════════════════════════════════ */}
      {tab === "vehicles" && (
        <section className="container mx-auto px-4 py-8">
          <div className="flex flex-col sm:flex-row gap-3 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input value={vehicleSearch} onChange={(e) => setVehicleSearch(e.target.value)} placeholder="Search make, model, year…" className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 text-sm bg-white" />
            </div>
            <p className="text-sm text-slate-500 self-center">{filteredVehicles.length} vehicles available</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredVehicles.map((v) => {
              const isFav = favorites.includes(v.id);
              return (
                <article key={v.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden group hover:shadow-lg transition-all">
                  <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                    <img src={v.images[0]} alt={`${v.year} ${v.make} ${v.model}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    <span className={`absolute top-3 left-3 px-2.5 py-1 text-[10px] font-bold uppercase rounded ${v.condition === "new" ? "bg-emerald-500 text-white" : v.condition === "certified" ? "bg-blue-500 text-white" : "bg-white text-slate-800"}`}>
                      {v.condition === "certified" ? "Certified" : v.condition}
                    </span>
                    <button onClick={(e) => toggleFav(v.id, e)} className={`absolute top-3 right-3 w-8 h-8 rounded-full shadow flex items-center justify-center transition-all ${isFav ? "bg-red-500 text-white" : "bg-white text-slate-600"}`}>
                      <Heart className={`w-4 h-4 ${isFav ? "fill-white" : ""}`} />
                    </button>
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between mb-1.5">
                      <h3 className="font-bold text-slate-900">{v.year} {v.make} {v.model}</h3>
                      <p className="font-display text-lg text-blue-600 flex-shrink-0">GH₵{v.price.toLocaleString()}</p>
                    </div>
                    <p className="text-xs text-slate-500 mb-3 flex items-center gap-1.5">
                      <MapPin className="w-3 h-3" />{v.location}
                      {v.mileage && <span className="ml-2">{v.mileage.toLocaleString()} km</span>}
                    </p>
                    <p className="text-sm text-slate-600 line-clamp-2 mb-4">{v.description}</p>
                    <div className="flex gap-2">
                      <button onClick={() => { setSelectedVehicle(v); setInquired(false); }} className="flex-1 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-blue-600 transition-colors">Make Inquiry</button>
                      <a href={`https://wa.me/233261404904?text=I'm%20interested%20in%20the%20${v.year}%20${v.make}%20${v.model}`} target="_blank" rel="noreferrer" className="px-3 py-2.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-green-50 hover:border-green-300 transition-colors">
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* ══ TAB: SPARE PARTS ══════════════════════════════════════════════════ */}
      {tab === "parts" && (
        <section className="container mx-auto px-4 py-8">
          <div className="flex flex-col sm:flex-row gap-3 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input value={vehicleQuery} onChange={(e) => setVehicleQuery(e.target.value)} placeholder="Filter by vehicle (e.g. Toyota Corolla 2018)" className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 text-sm bg-white" />
            </div>
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input value={partSearch} onChange={(e) => setPartSearch(e.target.value)} placeholder="Search part name, number, brand…" className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 text-sm bg-white" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mb-6">
            {PART_CATEGORIES.map((c) => (
              <button key={c} onClick={() => setPartCategory(c)} className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${partCategory === c ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"}`}>{c}</button>
            ))}
          </div>
          {vehicleQuery && <p className="text-sm text-slate-500 mb-4">Showing parts for: <strong className="text-slate-900">{vehicleQuery}</strong> ({filteredParts.length} results)</p>}
          {filteredParts.length === 0 ? (
            <div className="text-center py-20">
              <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="font-bold text-slate-900 mb-1">No parts found</p>
              <p className="text-slate-500 text-sm mb-5">Can&apos;t find what you need? Contact us — we source hard-to-find parts.</p>
              <a href="https://wa.me/233261404904" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-green-600 text-white font-semibold text-sm hover:bg-green-700 transition-colors">
                <MessageCircle className="w-4 h-4" /> Request via WhatsApp
              </a>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredParts.map((part) => (
                <div key={part.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden group hover:shadow-lg transition-all">
                  <div className="aspect-square bg-slate-100 overflow-hidden">
                    <img src={part.image} alt={part.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  </div>
                  <div className="p-4">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${part.condition === "genuine" ? "bg-emerald-100 text-emerald-700" : part.condition === "oem" ? "bg-blue-100 text-blue-700" : "bg-amber-100 text-amber-700"}`}>{part.condition}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{part.partNumber}</span>
                    </div>
                    <h3 className="font-semibold text-slate-900 text-sm line-clamp-2 mb-1">{part.name}</h3>
                    <p className="text-xs text-slate-500 mb-3">{part.brand} · {part.category}</p>
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-display text-lg text-orange-600">GH₵{part.price.toLocaleString()}</span>
                      <span className={`text-xs font-medium ${part.stock > 5 ? "text-emerald-600" : part.stock > 0 ? "text-amber-600" : "text-red-600"}`}>
                        {part.stock > 5 ? "In stock" : part.stock > 0 ? `${part.stock} left` : "Out of stock"}
                      </span>
                    </div>
                    <button onClick={() => handleAddPart(part)} disabled={part.stock === 0} className={`w-full py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-all ${addedParts[part.id] ? "bg-emerald-500 text-white" : "bg-orange-500 hover:bg-orange-600 text-white disabled:opacity-50"}`}>
                      {addedParts[part.id] ? <><Check className="w-4 h-4" /> Added!</> : <><ShoppingCart className="w-4 h-4" /> Add to Cart</>}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ══ Rental booking modal ══════════════════════════════════════════════ */}
      {bookedCar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setBookedCar(null)} />
          <div className="relative bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <button onClick={() => setBookedCar(null)} className="absolute top-4 right-4 p-1.5 hover:bg-slate-100 rounded-lg text-slate-500"><X className="w-5 h-5" /></button>
              <h3 className="font-bold text-xl text-slate-900 mb-1">Enquire about {bookedCar.name}</h3>
              <p className="text-slate-500 text-sm mb-5">{days} day{days > 1 ? "s" : ""} · GH₵{(bookedCar.daily * days).toLocaleString()} total</p>
              {payError && (
                <div className="mb-4 flex items-start gap-2.5 px-3.5 py-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />{payError}
                </div>
              )}
              <form onSubmit={submitBooking} className="space-y-3">
                {!user && <>
                  <input required placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm" />
                  <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm" />
                  <input type="tel" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm" />
                </>}
                {user && <p className="text-sm text-slate-600 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2.5">Booking as <strong>{user.firstName} {user.lastName}</strong> · {user.email}</p>}
                <button type="submit" disabled={paying} className="w-full py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60 transition-colors">
                  {paying ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Sending…</> : "Send rental enquiry"}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ══ Vehicle inquiry modal ═════════════════════════════════════════════ */}
      {selectedVehicle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setSelectedVehicle(null)} />
          <div className="relative bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <button onClick={() => setSelectedVehicle(null)} className="absolute top-4 right-4 p-1.5 hover:bg-slate-100 rounded-lg text-slate-500"><X className="w-5 h-5" /></button>
              {inquired ? (
                <div className="text-center py-8">
                  <CheckCircle className="w-14 h-14 text-emerald-500 mx-auto mb-3" />
                  <h3 className="font-bold text-xl text-slate-900 mb-2">Inquiry sent!</h3>
                  <p className="text-slate-500 text-sm mb-5">Our team will contact you within 2 hours.</p>
                  <button onClick={() => setSelectedVehicle(null)} className="px-5 py-2.5 rounded-lg bg-slate-900 text-white font-semibold text-sm">Close</button>
                </div>
              ) : (
                <>
                  <h3 className="font-bold text-xl text-slate-900 mb-1">Inquire About This Vehicle</h3>
                  <p className="text-slate-500 text-sm mb-5">{selectedVehicle.year} {selectedVehicle.make} {selectedVehicle.model} — GH₵{selectedVehicle.price.toLocaleString()}</p>
                  <form onSubmit={submitVehicleInquiry} className="space-y-3">
                    <input required placeholder="Full name" value={inquiryForm.name} onChange={(e) => setInquiryForm({ ...inquiryForm, name: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm" />
                    <input required type="email" placeholder="Email" value={inquiryForm.email} onChange={(e) => setInquiryForm({ ...inquiryForm, email: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm" />
                    <input type="tel" placeholder="Phone / WhatsApp" value={inquiryForm.phone} onChange={(e) => setInquiryForm({ ...inquiryForm, phone: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm" />
                    <textarea placeholder="Questions, preferred viewing time, payment method…" value={inquiryForm.message} onChange={(e) => setInquiryForm({ ...inquiryForm, message: e.target.value })} rows={3} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm resize-none" />
                    <button type="submit" className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors">Send Inquiry</button>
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
