"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  Car, Calendar, MapPin, Fuel, Settings2, CheckCircle, ArrowRight,
  Search, Heart, ShoppingCart, MessageCircle, Check, Package, Shield, Truck,
  X, AlertCircle,
} from "lucide-react";
import { addSubmission } from "@/lib/submissions";
import NotifyStatus from "@/components/NotifyStatus";
import { mergeWithSeed } from "@/lib/contentStore";
import ServiceInfoBanner from "@/components/ServiceInfoBanner";
import { useAuth } from "@/components/AuthProvider";
import { pay } from "@/lib/payments";
import { addToCart, toggleWishlist, isWishlisted } from "@/lib/cartStorage";
import PolicySection from "@/components/PolicySection";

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
const seedCars: CarType[] = [
  { id: "eco",     name: "Hyundai Accent",      category: "Economy", transmission: "Manual",    fuel: "Petrol", seats: 5, luggage: 2, daily: 350,  image: "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=800&q=80",     features: ["AC","Bluetooth","Power Windows"],                          stock: 5 },
  { id: "compact", name: "Toyota Corolla",       category: "Compact", transmission: "Automatic", fuel: "Petrol", seats: 5, luggage: 3, daily: 450,  image: "https://images.unsplash.com/photo-1590362891991-f776e747a588?w=800&q=80",    features: ["AC","Reverse Camera","Cruise Control"],                    stock: 4 },
  { id: "sedan",   name: "Toyota Camry",         category: "Sedan",   transmission: "Automatic", fuel: "Petrol", seats: 5, luggage: 4, daily: 650,  image: "https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?w=800&q=80",    features: ["AC","Leather Seats","Sunroof","Reverse Camera"],           stock: 3 },
  { id: "suv",     name: "Toyota RAV4",          category: "SUV",     transmission: "Automatic", fuel: "Petrol", seats: 5, luggage: 5, daily: 850,  image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800&q=80",    features: ["AC","4WD","Bluetooth","Cruise Control"],                   stock: 3 },
  { id: "luxury",  name: "Mercedes-Benz E-Class",category: "Luxury",  transmission: "Automatic", fuel: "Petrol", seats: 5, luggage: 4, daily: 1500, image: "https://images.unsplash.com/photo-1618843479313-6f7a4d6f3f9b?w=800&q=80",    features: ["Leather","Sunroof","Premium Audio","Climate Control"],     stock: 2 },
  { id: "van",     name: "Hyundai H1",           category: "Van",     transmission: "Automatic", fuel: "Diesel", seats: 9, luggage: 6, daily: 950,  image: "https://images.unsplash.com/photo-1609521263047-f8f205293f24?w=800&q=80",    features: ["AC","9 Seater","Large Luggage"],                           stock: 2 },
];

const VEHICLES: Vehicle[] = [
  { id: "v001", make: "Toyota", model: "Land Cruiser", year: 2022, condition: "used",      mileage: 45000, fuelType: "Diesel",  transmission: "Automatic", color: "White",     price: 180000, description: "Well-maintained Land Cruiser V8. Full service history, accident-free.",   images: ["https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800&q=80"],     location: "Accra" },
  { id: "v002", make: "Mercedes-Benz", model: "GLE 350", year: 2021, condition: "used",   mileage: 32000, fuelType: "Petrol",  transmission: "Automatic", color: "Black",     price: 320000, description: "Single owner, serviced at official dealer. Full spec.",                  images: ["https://images.unsplash.com/photo-1618843479313-6f7a4d6f3f9b?w=800&q=80"],     location: "Accra" },
  { id: "v003", make: "Toyota", model: "Corolla", year: 2023, condition: "new",                           fuelType: "Hybrid",  transmission: "Automatic", color: "Silver",    price: 92000,  description: "Brand new 2023 Hybrid. 5-year manufacturer warranty included.",             images: ["https://images.unsplash.com/photo-1590362891991-f776e747a588?w=800&q=80"],     location: "Accra" },
  { id: "v004", make: "Ford", model: "Ranger Wildtrak", year: 2022, condition: "used",    mileage: 28000, fuelType: "Diesel",  transmission: "Automatic", color: "Orange",    price: 145000, description: "Double cab. Hard tonneau cover, nudge bar, running boards.",              images: ["https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?w=800&q=80"],         location: "Kumasi" },
  { id: "v005", make: "Volkswagen", model: "Tiguan", year: 2022, condition: "certified",  mileage: 19000, fuelType: "Petrol",  transmission: "Automatic", color: "Deep Black", price: 195000, description: "Certified pre-owned. Full VW inspection passed. R-Line edition.",           images: ["https://images.unsplash.com/photo-1616422285623-13ff0162193c?w=800&q=80"],     location: "Accra" },
];

const PARTS: SparePart[] = [
  { id: "sp001", name: "Air Filter – Toyota Corolla",        partNumber: "17801-22020",  brand: "Toyota Genuine", category: "Engine",     compatibility: ["Toyota Corolla 2014-2022"],                price: 180,  stock: 12, condition: "genuine",     image: "https://images.unsplash.com/photo-1517524206127-48bbd363f3d7?w=400&q=80" },
  { id: "sp002", name: "Brake Pads – Toyota Land Cruiser",   partNumber: "04465-60120",  brand: "Toyota Genuine", category: "Brakes",     compatibility: ["Toyota Land Cruiser 2007-2023"],           price: 650,  stock: 8,  condition: "genuine",     image: "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=400&q=80" },
  { id: "sp003", name: "Engine Oil Filter",                  partNumber: "90915-YZZD4",  brand: "Toyota Genuine", category: "Engine",     compatibility: ["Toyota Camry","Toyota RAV4","Toyota Vios"], price: 95,   stock: 30, condition: "genuine",     image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=80" },
  { id: "sp004", name: "Shock Absorber – Front (KYB)",       partNumber: "48510-09R90",  brand: "KYB",            category: "Suspension", compatibility: ["Toyota Corolla 2013-2019"],                 price: 420,  stock: 6,  condition: "aftermarket", image: "https://images.unsplash.com/photo-1607861716497-e65ab29fc7ac?w=400&q=80" },
  { id: "sp005", name: "Spark Plug Set (NGK · 4pcs)",        partNumber: "90919-01210",  brand: "NGK",            category: "Engine",     compatibility: ["Toyota Vios","Honda Fit","Most 1.0-1.6L"], price: 210,  stock: 25, condition: "oem",         image: "https://images.unsplash.com/photo-1485291571150-772bcfc10da5?w=400&q=80" },
  { id: "sp006", name: "Timing Belt Kit (Gates)",            partNumber: "TB-TOY-001",   brand: "Gates",          category: "Engine",     compatibility: ["Toyota Corolla 1.6","Toyota Yaris 1.3"],    price: 890,  stock: 5,  condition: "aftermarket", image: "https://images.unsplash.com/photo-1597852074816-d933c7d2b988?w=400&q=80" },
  { id: "sp007", name: "Alternator – Toyota Camry",          partNumber: "27060-0H090",  brand: "Denso",          category: "Electrical", compatibility: ["Toyota Camry 2007-2017 2.4L"],              price: 1850, stock: 3,  condition: "genuine",     image: "https://images.unsplash.com/photo-1562599838-8cc871c241a5?w=400&q=80" },
  { id: "sp008", name: "Radiator – Honda Accord",            partNumber: "19010-RBB-A51",brand: "TYC",            category: "Cooling",    compatibility: ["Honda Accord 2003-2007 2.4L"],              price: 1200, stock: 4,  condition: "aftermarket", image: "https://images.unsplash.com/photo-1623954435661-45ceaaa96cba?w=400&q=80" },
];

const CAR_CATEGORIES = ["All", "Economy", "Compact", "Sedan", "SUV", "Luxury", "Van"];
const PART_CATEGORIES = ["All", "Engine", "Brakes", "Suspension", "Electrical", "Cooling"];

// ── Main component ──────────────────────────────────────────────────────────
export default function CarServicesPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("rentals");

  // ── Rental state ─────────────────────────────────────────────────────────
  const cars = useMemo(() => mergeWithSeed(seedCars, "cars" as any) as CarType[], []);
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
    if (!bookedCar) return;
    setPaying(true); setPayError("");
    const totalAmount = bookedCar.daily * days;
    const customerEmail = user?.email || form.email;
    const customerName = user ? `${user.firstName} ${user.lastName}` : form.name;
    pay({
      amountGHS: totalAmount,
      email: customerEmail,
      name: customerName,
      onSuccess: async (reference) => {
        const res = await addSubmission({
          type: "car-rental", total: totalAmount, currency: "GHS",
          customer: { firstName: user ? user.firstName : (form.name.split(" ")[0] || "Guest"), lastName: user ? user.lastName : form.name.split(" ").slice(1).join(" "), email: customerEmail, phone: user?.phone || form.phone },
          summary: `${bookedCar.name} · ${days} day${days > 1 ? "s" : ""} · pickup ${pickupDate || "TBC"}`,
          payload: { kind: "car-rental", car: bookedCar.name, category: bookedCar.category, days, pickupDate, returnDate, location: form.location, reference },
        });
        setPaying(false);
        if (res) { setSubmitted(true); setBookedCar(null); }
        else setPayError("Something went wrong. Please try again.");
      },
      onCancel: () => setPaying(false),
      onError: (msg) => { setPaying(false); setPayError(msg); },
    });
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
          <h2 className="text-xl font-bold text-slate-900 mb-2">Booking Confirmed!</h2>
          <p className="text-slate-500 text-sm mb-6">Our team will contact you within 1 hour to confirm pickup details.</p>
          <NotifyStatus email={user?.email || form.email} phone={user?.phone || form.phone} />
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
            Car Rentals, Sales &amp; Spare Parts
          </h1>
          <p className="text-slate-400 text-base max-w-2xl">
            Rent a vehicle, buy a new or used car, or find genuine spare parts — all in one place.
          </p>
        </div>
      </section>

      <ServiceInfoBanner slug="car-rental" />

      {/* Tab navigation */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="container mx-auto px-4">
          <div className="flex gap-1 overflow-x-auto py-3 scrollbar-hide">
            {([
              { id: "rentals",  label: "Car Rentals",       icon: Car },
              { id: "vehicles", label: "Buy a Vehicle",     icon: Car },
              { id: "parts",    label: "Spare Parts",       icon: Package },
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
            {filteredCars.map((car) => {
              const isFav = favorites.includes(car.id);
              const total = car.daily * days;
              return (
                <div key={car.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden group hover:shadow-lg transition-all">
                  <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                    <img src={car.image} alt={car.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    {(car.stock ?? 5) === 0 && (
                      <div className="absolute inset-0 bg-slate-900/50 flex items-center justify-center">
                        <span className="px-3 py-1 bg-red-600 text-white text-sm font-semibold rounded">Not available</span>
                      </div>
                    )}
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
                        <p className="font-display text-xl text-blue-600">GH₵{car.daily.toLocaleString()}<span className="text-sm text-slate-400">/day</span></p>
                        {days > 1 && <p className="text-xs text-slate-500">Total: GH₵{total.toLocaleString()} for {days} days</p>}
                      </div>
                    </div>
                    <button
                      onClick={() => { if ((car.stock ?? 5) > 0) setBookedCar(car); }}
                      disabled={(car.stock ?? 5) === 0}
                      className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50 transition-colors"
                    >
                      Book this car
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
              <h3 className="font-bold text-xl text-slate-900 mb-1">Book {bookedCar.name}</h3>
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
                  {paying ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Processing…</> : `Pay GH₵${(bookedCar.daily * days).toLocaleString()}`}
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
    <PolicySection
        heading="Deposit, insurance, fuel & mileage"
        intro="The daily rate is only part of the cost — here is everything else that applies, so there are no surprises at handover."
        items={[
          { term: "Security deposit", detail: "A refundable deposit is taken before handover and released after the vehicle is returned and inspected. The amount depends on the vehicle class and is shown before you confirm." },
          { term: "Insurance", detail: "Every rental includes third-party cover as standard. Comprehensive cover is available as an add-on and is quoted with your booking." },
          { term: "Fuel policy", detail: "Vehicles go out with a full tank and should come back full. If returned below the handover level we refuel at the pump rate and add it to your invoice." },
          { term: "Mileage", detail: "A daily mileage allowance applies to each class. Distance beyond the allowance is charged per kilometre and is disclosed on your booking confirmation." },
        ]}
        note={<>Use the search bar above to filter by class, price or seats, then check availability for your dates — availability is confirmed before any payment is taken.</>}
      />
      </div>
  );
}
