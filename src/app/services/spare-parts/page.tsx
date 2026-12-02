"use client";

import { useState, useMemo } from "react";
import { Search, Package, ShoppingCart, CheckCircle2, Truck, Shield, MessageCircle } from "lucide-react";
import { addToCart } from "@/lib/cartStorage";

type SparePart = {
  id: string;
  name: string;
  partNumber: string;
  brand: string;
  category: string;
  compatibility: string[];
  price: number;
  stock: number;
  condition: "genuine" | "aftermarket" | "oem";
  image: string;
  description: string;
};

const PARTS: SparePart[] = [
  { id: "sp001", name: "Air Filter - Toyota Corolla", partNumber: "17801-22020", brand: "Toyota Genuine", category: "Engine", compatibility: ["Toyota Corolla 2014-2022", "Toyota Auris 2013-2020"], price: 180, stock: 12, condition: "genuine", image: "https://images.unsplash.com/photo-1517524206127-48bbd363f3d7?w=400&q=80", description: "Genuine Toyota air filter for optimal engine performance." },
  { id: "sp002", name: "Brake Pads - Toyota Land Cruiser", partNumber: "04465-60120", brand: "Toyota Genuine", category: "Brakes", compatibility: ["Toyota Land Cruiser 2007-2023"], price: 650, stock: 8, condition: "genuine", image: "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=400&q=80", description: "OEM front brake pads for Toyota Land Cruiser." },
  { id: "sp003", name: "Engine Oil Filter", partNumber: "90915-YZZD4", brand: "Toyota Genuine", category: "Engine", compatibility: ["Toyota Camry", "Toyota RAV4", "Toyota Vios"], price: 95, stock: 30, condition: "genuine", image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=80", description: "Genuine Toyota oil filter for most 2.0L+ engines." },
  { id: "sp004", name: "Shock Absorber - Front", partNumber: "48510-09R90", brand: "KYB", category: "Suspension", compatibility: ["Toyota Corolla 2013-2019", "Toyota Auris"], price: 420, stock: 6, condition: "aftermarket", image: "https://images.unsplash.com/photo-1607861716497-e65ab29fc7ac?w=400&q=80", description: "KYB Excel-G front shock absorber. OE quality, 2-year warranty." },
  { id: "sp005", name: "Spark Plug Set (4 pieces)", partNumber: "90919-01210", brand: "NGK", category: "Engine", compatibility: ["Toyota Vios", "Honda Fit", "Hyundai i10", "Most 1.0-1.6L"], price: 210, stock: 25, condition: "oem", image: "https://images.unsplash.com/photo-1485291571150-772bcfc10da5?w=400&q=80", description: "NGK spark plugs. 4-piece set. Fits most Japanese 4-cylinder engines." },
  { id: "sp006", name: "Timing Belt Kit", partNumber: "TB-TOY-001", brand: "Gates", category: "Engine", compatibility: ["Toyota Corolla 1.6", "Toyota Yaris 1.3"], price: 890, stock: 5, condition: "aftermarket", image: "https://images.unsplash.com/photo-1597852074816-d933c7d2b988?w=400&q=80", description: "Complete timing belt kit including tensioner and idler." },
  { id: "sp007", name: "Alternator - Toyota Camry", partNumber: "27060-0H090", brand: "Denso", category: "Electrical", compatibility: ["Toyota Camry 2007-2017 2.4L"], price: 1850, stock: 3, condition: "genuine", image: "https://images.unsplash.com/photo-1562599838-8cc871c241a5?w=400&q=80", description: "Remanufactured Denso alternator with 1-year warranty." },
  { id: "sp008", name: "Radiator - Honda Accord", partNumber: "19010-RBB-A51", brand: "TYC", category: "Cooling", compatibility: ["Honda Accord 2003-2007 2.4L"], price: 1200, stock: 4, condition: "aftermarket", image: "https://images.unsplash.com/photo-1623954435661-45ceaaa96cba?w=400&q=80", description: "Aluminium radiator. Direct OE replacement." },
];

const CATEGORIES = ["All", "Engine", "Brakes", "Suspension", "Electrical", "Cooling"];
const CONDITIONS = ["All", "Genuine", "OEM", "Aftermarket"];

export default function SparePartsPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [condition, setCondition] = useState("All");
  const [vehicleQuery, setVehicleQuery] = useState("");
  const [added, setAdded] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => PARTS.filter((p) => {
    if (category !== "All" && p.category !== category) return false;
    if (condition !== "All" && p.condition !== condition.toLowerCase()) return false;
    if (vehicleQuery && !p.compatibility.some((c) => c.toLowerCase().includes(vehicleQuery.toLowerCase()))) return false;
    if (search && !`${p.name} ${p.brand} ${p.partNumber}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }), [search, category, condition, vehicleQuery]);

  const handleAddToCart = (part: SparePart) => {
    addToCart({
      id: part.id,
      name: part.name,
      slug: `spare-${part.id}`,
      price: part.price,
      quantity: 1,
      image: part.image,
    });
    setAdded((prev) => ({ ...prev, [part.id]: true }));
    setTimeout(() => setAdded((prev) => ({ ...prev, [part.id]: false })), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Hero */}
      <section className="bg-slate-900 text-white py-14">
        <div className="container mx-auto px-4">
          <p className="text-[11px] uppercase tracking-[0.28em] text-blue-300 font-semibold mb-2">Automotive Parts</p>
          <h1 className="font-display text-4xl md:text-5xl leading-tight mb-3">Genuine &amp; Quality Spare Parts</h1>
          <p className="text-white/70 text-lg max-w-xl">Sourced directly from trusted suppliers. Genuine OEM parts and quality aftermarket alternatives for major vehicle makes.</p>
          <div className="flex flex-wrap gap-4 mt-6 text-sm">
            {[{ icon: CheckCircle2, text: "Genuine parts" }, { icon: Shield, text: "Warranty included" }, { icon: Truck, text: "Delivery in Accra" }].map((f) => (
              <div key={f.text} className="flex items-center gap-2 text-white/60"><f.icon className="w-4 h-4 text-emerald-400" />{f.text}</div>
            ))}
          </div>
        </div>
      </section>

      {/* Vehicle selector + filters */}
      <section className="bg-white border-b border-slate-200 sticky top-0 z-30 py-4">
        <div className="container mx-auto px-4 space-y-3">
          <div className="flex gap-3 items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input value={vehicleQuery} onChange={(e) => setVehicleQuery(e.target.value)} placeholder="Filter by vehicle (e.g. Toyota Corolla 2018)" className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 text-sm" />
            </div>
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search part name, number, brand…" className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 text-sm" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button key={c} onClick={() => setCategory(c)} className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${category === c ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>{c}</button>
            ))}
            <div className="w-px h-5 bg-slate-200 mx-1 self-center" />
            {CONDITIONS.map((c) => (
              <button key={c} onClick={() => setCondition(c)} className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${condition === c ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>{c}</button>
            ))}
          </div>
        </div>
      </section>

      {/* Results */}
      <section className="container mx-auto px-4 py-8">
        {vehicleQuery && <p className="text-sm text-slate-500 mb-4">Showing parts compatible with: <strong className="text-slate-900">{vehicleQuery}</strong> ({filtered.length} results)</p>}
        {filtered.length === 0 ? (
          <div className="text-center py-20">
            <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <p className="font-display text-2xl text-slate-900 mb-2">No parts found</p>
            <p className="text-slate-500 mb-6">Can&apos;t find the part you need? Contact us — we source hard-to-find parts.</p>
            <a href={`https://wa.me/233257664762?text=I'm%20looking%20for%20a%20spare%20part%20for%20my%20${vehicleQuery}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-green-500 text-white font-semibold hover:bg-green-600">
              <MessageCircle className="w-4 h-4" /> Request via WhatsApp
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map((part) => (
              <div key={part.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-xl transition-all group">
                <div className="aspect-square bg-slate-100 overflow-hidden">
                  <img src={part.image} alt={part.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                </div>
                <div className="p-4">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${part.condition === "genuine" ? "bg-emerald-100 text-emerald-700" : part.condition === "oem" ? "bg-blue-100 text-blue-700" : "bg-amber-100 text-amber-700"}`}>
                      {part.condition === "oem" ? "OEM" : part.condition}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">{part.partNumber}</span>
                  </div>
                  <h3 className="font-semibold text-slate-900 text-sm line-clamp-2 mb-1">{part.name}</h3>
                  <p className="text-xs text-slate-500 mb-2">{part.brand} · {part.category}</p>
                  <div className="text-[10px] text-slate-400 mb-3 line-clamp-1">{part.compatibility[0]}{part.compatibility.length > 1 ? ` +${part.compatibility.length - 1} more` : ""}</div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-display text-lg text-orange-600">GH₵{part.price.toLocaleString()}</span>
                    <span className={`text-xs font-medium ${part.stock > 5 ? "text-emerald-600" : part.stock > 0 ? "text-amber-600" : "text-red-600"}`}>
                      {part.stock > 5 ? "In stock" : part.stock > 0 ? `${part.stock} left` : "Out of stock"}
                    </span>
                  </div>
                  <button
                    onClick={() => handleAddToCart(part)}
                    disabled={part.stock === 0}
                    className={`w-full py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-all ${added[part.id] ? "bg-emerald-500 text-white" : "bg-orange-500 hover:bg-orange-600 text-white disabled:opacity-50"}`}
                  >
                    {added[part.id] ? <><CheckCircle2 className="w-4 h-4" /> Added!</> : <><ShoppingCart className="w-4 h-4" /> Add to Cart</>}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
