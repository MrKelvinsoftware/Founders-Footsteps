"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/components/AuthProvider";
import { 
  Truck, Package, Globe, MapPin, Shield, CheckCircle, ArrowRight, 
  Plane, Ship, Clock, Calculator, Phone, Mail,
  Warehouse, Info, CreditCard, Timer,
  PackageCheck, DollarSign, MessageCircle, Search, RefreshCw, AlertCircle
} from "lucide-react";
import { addSubmission } from "@/lib/submissions";
import { pay } from "@/lib/payments";
import NotifyStatus from "@/components/NotifyStatus";
import ServiceInfoBanner from "@/components/ServiceInfoBanner";
import LiveGlobe from "@/components/LiveGlobe";
import PolicySection from "@/components/PolicySection";
import ShipmentTracker from "@/components/tracking/ShipmentTracker";
import { REGION_NAMES, estimateRoute, townsOf, type RouteEstimate } from "@/lib/logistics/geo";
import {
  quoteDomestic, quoteInternational, assessFragility, checkEligibility,
  speedLabel, ghs,
  type DomesticSpeed, type ItemCategory, type Packaging, type IntlMethod, type IntlRegion,
} from "@/lib/logistics/pricing";

const STORAGE_KEY = "ff_logistics_cms";

// Canonical 16 regions (the old list still had the abolished "Brong-Ahafo").
const ghanaRegions = REGION_NAMES;

const internationalDestinations: Record<string, string[]> = {
  africa: ["Nigeria", "South Africa", "Kenya", "Egypt", "Morocco", "Senegal", "Ivory Coast", "Tanzania"],
  europe: ["United Kingdom", "Germany", "France", "Netherlands", "Italy", "Spain", "Belgium", "Poland"],
  americas: ["United States", "Canada", "Brazil", "Mexico"],
  asia: ["China", "UAE", "India", "Singapore", "Japan", "South Korea", "Saudi Arabia"],
  oceania: ["Australia", "New Zealand"],
};

const tabs = [
  { id: "domestic",      name: "Domestic Delivery",      icon: Truck,     color: "#A8794E", description: "Same-day and next-day delivery across all 16 regions of Ghana." },
  { id: "international", name: "International Shipping",  icon: Globe,     color: "#A8794E", description: "Worldwide air & sea freight with door-to-door tracking." },
  { id: "warehousing",   name: "Warehousing",             icon: Warehouse, color: "#A8794E", description: "Climate-controlled storage facilities in Accra, Tema & Kumasi." },
  { id: "insurance",     name: "Cargo Insurance",         icon: Shield,    color: "#A8794E", description: "Full-value coverage on every shipment, no exceptions." },
  { id: "airfreight",    name: "Air Freight",             icon: Plane,     color: "#A8794E", description: "Express air cargo to 200+ destinations worldwide." },
  { id: "seafreight",    name: "Sea Freight",             icon: Ship,      color: "#A8794E", description: "FCL & LCL container shipping with port-to-port service." },
  { id: "track",         name: "Track Shipment",          icon: PackageCheck, color: "#A8794E", description: "Track your shipment in real-time using your tracking number." },
];

const defaultPricing = {
  domestic: { sameDay: { accra: 80, regional: 150, express: 220 }, nextDay: { accra: 50, regional: 100, national: 180 }, standard: { accra: 30, regional: 70, national: 120 }, bulkDiscount: 15 },
  international: { air: { africa: 400, europe: 850, americas: 1200, asia: 950, oceania: 1400 }, sea: { africa: 200, europe: 450, americas: 600, asia: 350, oceania: 800 }, express: { africa: 600, europe: 1200, americas: 1800, asia: 1400, oceania: 2000 } },
  warehousing: { standard: { daily: 5, weekly: 30, monthly: 100 }, climate: { daily: 10, weekly: 60, monthly: 200 }, secure: { daily: 15, weekly: 90, monthly: 300 } },
  insurance: { basic: 2, standard: 3.5, premium: 5 },
  airfreight: { economy: 45, standard: 65, express: 95, priority: 150 },
  seafreight: { lcl: 25, fcl20: 2500, fcl40: 4500, fcl40hc: 5200 },
};

type TabId = "domestic" | "international" | "warehousing" | "insurance" | "airfreight" | "seafreight" | "track";

export default function LogisticsPage() {
  const [activeTab, setActiveTab] = useState<TabId>("domestic");
  const [pricing] = useState(defaultPricing);
  const [showCheckout, setShowCheckout] = useState(false);
  const [checkoutData, setCheckoutData] = useState<Record<string, unknown> | null>(null);
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "", company: "" });
  const [done, setDone] = useState(false);
  // Tracking number issued by /api/shipments/book after payment is verified.
  const [trackingNo, setTrackingNo] = useState("");
  const [calculating, setCalculating] = useState(false);
  const [quote, setQuote] = useState<{ total: number; breakdown: { label: string; amount: number }[] } | null>(null);
  // Live USD→GHS rate (server-fetched, 6h cached) for international pricing.
  const [fx, setFx] = useState<{ rate: number; live: boolean }>({ rate: 15.5, live: false });
  // Real road route between the selected regions (OSRM, geometric fallback).
  const [routeInfo, setRouteInfo] = useState<RouteEstimate | null>(null);
  const [routeSource, setRouteSource] = useState<"osrm" | "estimate">("estimate");
  // Why the chosen speed can't be sold on this route (shown BEFORE payment).
  const [quoteWarning, setQuoteWarning] = useState("");
  const [quoteEta, setQuoteEta] = useState("");
  const [quoteEtaDate, setQuoteEtaDate] = useState("");

  const [domesticForm, setDomesticForm] = useState({
    serviceType: "sameDay" as DomesticSpeed, pickupRegion: "Greater Accra", pickupTown: "", pickupAddress: "", deliveryRegion: "Greater Accra", deliveryTown: "", deliveryAddress: "",
    weight: "", items: "1", pickupDate: "", insurance: false,
    // Fragility is assessed from these — not a flat per-item fee.
    itemCategory: "general" as ItemCategory, packaging: "sturdy" as Packaging, declaredValue: "",
  });

  // A chosen town beats the region for routing, so Tema→Kumasi prices from
  // Tema rather than from the Greater Accra capital.
  const pickupPlace = domesticForm.pickupTown || domesticForm.pickupRegion;
  const deliveryPlace = domesticForm.deliveryTown || domesticForm.deliveryRegion;
  const pickupTowns = townsOf(domesticForm.pickupRegion);
  const deliveryTowns = townsOf(domesticForm.deliveryRegion);

  // ── Checkout: never ask a signed-in customer to retype themselves ───────
  // Only fills empty fields (`||`) so it never overwrites something the
  // customer has already edited in this session.
  const { user } = useAuth();
  useEffect(() => {
    if (!user) return;
    setForm((f) => ({
      ...f,
      firstName: f.firstName || user.firstName || "",
      lastName: f.lastName || user.lastName || "",
      email: f.email || user.email || "",
      phone: f.phone || user.phone || "",
    }));
  }, [user]);
  const [internationalForm, setInternationalForm] = useState({
    shippingMethod: "air", destinationRegion: "europe", destinationCountry: "United Kingdom", destinationCity: "",
    weight: "", declaredValue: "", contents: "", insurance: true, customsClearance: true,
  });
  const [warehousingForm, setWarehousingForm] = useState({
    facility: "accra", storageType: "standard", duration: "monthly", pallets: "1", startDate: "",
    specialRequirements: [] as string[],
  });
  const [insuranceForm, setInsuranceForm] = useState({ coverageType: "standard", declaredValue: "", shipmentType: "domestic" });
  const [airfreightForm, setAirfreightForm] = useState({
    serviceLevel: "standard", origin: "Accra", destination: "", weight: "", pickupDate: "", dangerous: false, temperature: false,
  });
  const [seafreightForm, setSeafreightForm] = useState({
    containerType: "lcl", originPort: "Tema", destinationPort: "", cbm: "", incoterms: "FOB",
  });

  // Live USD→GHS rate for international quotes.
  useEffect(() => {
    fetch("/api/fx")
      .then((r) => r.json())
      .then((d) => {
        if (typeof d?.rate === "number" && d.rate > 0) {
          setFx({ rate: d.rate, live: Boolean(d.live) });
        }
      })
      .catch(() => {});
  }, []);

  // Road distance + drive time between the selected regions. Shows the
  // geometric estimate instantly, then upgrades to the real routed distance.
  useEffect(() => {
    const local = estimateRoute(pickupPlace, deliveryPlace);
    if (local) {
      setRouteInfo(local);
      setRouteSource("estimate");
    }
    if (domesticForm.pickupRegion === domesticForm.deliveryRegion) return;
    let alive = true;
    const t = setTimeout(() => {
      fetch(`/api/logistics/route?from=${encodeURIComponent(pickupPlace)}&to=${encodeURIComponent(deliveryPlace)}`)
        .then((r) => r.json())
        .then((d) => {
          if (alive && d.ok && d.data) {
            setRouteInfo(d.data as RouteEstimate);
            setRouteSource(d.data.source ?? "estimate");
          }
        })
        .catch(() => {});
    }, 350);
    return () => { alive = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickupPlace, deliveryPlace]);

  // Load admin pricing from localStorage CMS
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) { /* pricing loaded from admin CMS */ }
    } catch { /* ignore */ }
  }, []);

  const calculateQuote = () => {
    setCalculating(true);
    setTimeout(() => {
      let total = 0;
      const breakdown: { label: string; amount: number }[] = [];

      if (activeTab === "domestic") {
        // Real road distance (OSRM) with a labelled geometric fallback.
        const route = routeInfo ?? estimateRoute(pickupPlace, deliveryPlace);
        if (!route) {
          breakdown.push({ label: "Delivery", amount: 0 });
        } else {
          const weight = parseFloat(domesticForm.weight) || 1;
          const items = parseInt(domesticForm.items) || 1;
          const q = quoteDomestic({
            speed: domesticForm.serviceType,
            route,
            weightKg: weight,
            items,
            pickupDate: domesticForm.pickupDate,
            insurance: domesticForm.insurance,
            fragility: {
              category: domesticForm.itemCategory,
              packaging: domesticForm.packaging,
              declaredValue: parseFloat(domesticForm.declaredValue) || 0,
              weightKg: weight,
              items,
              roadKm: route.roadKm,
            },
          });
          breakdown.push(...q.breakdown);
          total += q.total;
          setQuoteWarning(q.eligibility.eligible ? "" : `${speedLabel(domesticForm.serviceType)} isn't available on this route. ${q.eligibility.reason ?? ""}`);
          setQuoteEta(`Arrives ${q.etaLabel.toLowerCase()} · ${q.etaDate.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · ${route.roadKm.toLocaleString()} km`);
          setQuoteEtaDate(q.etaDate.toISOString().slice(0, 10));
        }
      } else if (activeTab === "international") {
        const weight = parseFloat(internationalForm.weight) || 1;
        const dv = parseFloat(internationalForm.declaredValue) || 0;
        const method = internationalForm.shippingMethod as IntlMethod;
        const region = internationalForm.destinationRegion as IntlRegion;
        // Carrier rates are in USD — convert at the live rate and show both.
        const q = quoteInternational({
          method,
          region,
          country: internationalForm.destinationCountry,
          weightKg: weight,
          declaredValueGhs: dv,
          insurance: internationalForm.insurance,
          customsClearance: internationalForm.customsClearance,
          usdRate: fx.rate,
        });
        breakdown.push(...q.breakdown);
        total += q.totalGhs;
        setQuoteWarning("");
        const fmt = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
        setQuoteEta(`Est. ${fmt(q.etaEarliest)} – ${fmt(q.etaLatest)} · $${q.totalUsd.toLocaleString()} at GH₵${q.usdRate.toFixed(2)}/$1${fx.live ? " (live)" : " (fallback rate)"}`);
        setQuoteEtaDate(q.etaLatest.toISOString().slice(0, 10));
      } else if (activeTab === "warehousing") {
        const pallets = parseInt(warehousingForm.pallets) || 1;
        const rates = pricing.warehousing[warehousingForm.storageType as keyof typeof pricing.warehousing] || pricing.warehousing.standard;
        const rate = rates[warehousingForm.duration as keyof typeof rates] || rates.monthly;
        const sf = rate * pallets;
        breakdown.push({ label: `${warehousingForm.storageType} Storage (${pallets} pallet${pallets > 1 ? "s" : ""}, ${warehousingForm.duration})`, amount: sf }); total += sf;
        if (warehousingForm.specialRequirements.includes("handling")) { const h = 50 * pallets; breakdown.push({ label: "Handling", amount: h }); total += h; }
        if (warehousingForm.specialRequirements.includes("inventory")) { breakdown.push({ label: "Inventory Mgmt", amount: 100 }); total += 100; }
      } else if (activeTab === "insurance") {
        const dv = parseFloat(insuranceForm.declaredValue) || 0;
        const rate = pricing.insurance[insuranceForm.coverageType as keyof typeof pricing.insurance] || 3.5;
        const premium = dv * (rate / 100);
        breakdown.push({ label: `${insuranceForm.coverageType} Coverage (${rate}%)`, amount: premium }); total += premium;
        breakdown.push({ label: "Processing Fee", amount: 25 }); total += 25;
      } else if (activeTab === "airfreight") {
        const w = parseFloat(airfreightForm.weight) || 1;
        const perKgUsd = pricing.airfreight[airfreightForm.serviceLevel as keyof typeof pricing.airfreight] || 65;
        const freightUsd = perKgUsd * w;
        const fuelUsd = freightUsd * 0.15;
        const toGhs = (usd: number) => Math.round(usd * fx.rate);
        breakdown.push({ label: `${airfreightForm.serviceLevel} Air Freight · ${w} kg ($${freightUsd.toLocaleString()})`, amount: toGhs(freightUsd) }); total += toGhs(freightUsd);
        breakdown.push({ label: `Fuel surcharge 15% ($${fuelUsd.toLocaleString()})`, amount: toGhs(fuelUsd) }); total += toGhs(fuelUsd);
        if (airfreightForm.dangerous) { breakdown.push({ label: "Dangerous goods handling ($13)", amount: toGhs(13) }); total += toGhs(13); }
        if (airfreightForm.temperature) { const t = 0.65 * w; breakdown.push({ label: `Temperature control ($${t.toFixed(2)})`, amount: toGhs(t) }); total += toGhs(t); }
        setQuoteWarning("");
        setQuoteEta(`Converted at GH₵${fx.rate.toFixed(2)}/$1${fx.live ? " (live)" : " (fallback rate)"}`);
        setQuoteEtaDate("");
      } else if (activeTab === "seafreight") {
        const toGhs = (usd: number) => Math.round(usd * fx.rate);
        let ffUsd = 0;
        let label = "";
        if (seafreightForm.containerType === "lcl") { const cbm = parseFloat(seafreightForm.cbm) || 1; ffUsd = pricing.seafreight.lcl * cbm; label = `LCL · ${cbm} CBM ($${ffUsd.toLocaleString()})`; }
        else if (seafreightForm.containerType === "fcl20") { ffUsd = pricing.seafreight.fcl20; label = "20ft FCL"; }
        else if (seafreightForm.containerType === "fcl40") { ffUsd = pricing.seafreight.fcl40; label = "40ft FCL"; }
        else { ffUsd = pricing.seafreight.fcl40hc; label = "40ft HC"; }
        breakdown.push({ label, amount: toGhs(ffUsd) }); total += toGhs(ffUsd);
        breakdown.push({ label: "Port fees ($23)", amount: toGhs(23) }); total += toGhs(23);
        breakdown.push({ label: "Documentation ($5)", amount: toGhs(5) }); total += toGhs(5);
        setQuoteWarning("");
        setQuoteEta(`Converted at GH₵${fx.rate.toFixed(2)}/$1${fx.live ? " (live)" : " (fallback rate)"}`);
        setQuoteEtaDate("");
      }

      if (activeTab === "warehousing" || activeTab === "insurance") {
        setQuoteWarning("");
        setQuoteEta("");
        setQuoteEtaDate("");
      }
      setQuote({ total: Math.round(total), breakdown });
      setCalculating(false);
    }, 600);
  };

  const handleCheckout = () => {
    if (!quote) return;
    // Same-day/next-day eligibility is enforced BEFORE payment — the customer
    // is told up front, never charged for a service that can't run.
    if (activeTab === "domestic" && quoteWarning) {
      alert(quoteWarning);
      return;
    }
    let payload: Record<string, unknown> = { tab: activeTab, quote };
    if (activeTab === "domestic") payload = { ...payload, ...domesticForm };
    else if (activeTab === "international") payload = { ...payload, ...internationalForm };
    else if (activeTab === "warehousing") payload = { ...payload, ...warehousingForm };
    else if (activeTab === "insurance") payload = { ...payload, ...insuranceForm };
    else if (activeTab === "airfreight") payload = { ...payload, ...airfreightForm };
    else if (activeTab === "seafreight") payload = { ...payload, ...seafreightForm };
    setCheckoutData(payload);
    setShowCheckout(true);
  };

  const submitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quote || !checkoutData) return;
    pay({
      amountGHS: quote.total,
      email: form.email,
      name: `${form.firstName} ${form.lastName}`.trim(),
      onSuccess: async (reference) => {
        const tabConfig = tabs.find(t => t.id === activeTab);

        // ── 1. Create a trackable shipment (server-verified) ──────────────
        // This was the missing step: bookings used to record an order for the
        // admin but never created a shipment, so no tracking number existed
        // and /track could only ever return 404.
        const shipmentType: "domestic" | "sea" | "air" =
          activeTab === "airfreight" ? "air"
          : activeTab === "seafreight" ? "sea"
          : activeTab === "international" ? (internationalForm.shippingMethod === "sea" ? "sea" : "air")
          : "domestic";

        let origin = "Accra, Ghana";
        let destination = "";
        let description = tabConfig?.name ?? "Freight shipment";

        if (activeTab === "domestic") {
          origin = pickupPlace;
          destination = deliveryPlace;
          const svc = domesticForm.serviceType === "sameDay" ? "Same-day" : domesticForm.serviceType === "nextDay" ? "Next-day" : "Standard";
          description = `${svc} delivery · ${domesticForm.weight || "1"} kg`;
        } else if (activeTab === "international") {
          destination = [internationalForm.destinationCountry, internationalForm.destinationCity].filter(Boolean).join(", ");
          const mode = internationalForm.shippingMethod === "sea" ? "Sea" : "Air";
          description = `${mode} freight · ${internationalForm.contents || "General cargo"}`;
        } else if (activeTab === "airfreight") {
          origin = airfreightForm.origin;
          destination = airfreightForm.destination;
          description = `Air freight · ${airfreightForm.serviceLevel}${airfreightForm.weight ? ` · ${airfreightForm.weight} kg` : ""}`;
        } else if (activeTab === "seafreight") {
          origin = seafreightForm.originPort;
          destination = seafreightForm.destinationPort;
          description = `Sea freight · ${seafreightForm.containerType.toUpperCase()} · ${seafreightForm.incoterms}`;
        }

        let issued = "";
        try {
          const res = await fetch("/api/shipments/book", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              reference,
              type: shipmentType,
              customer: { firstName: form.firstName, lastName: form.lastName, email: form.email, phone: form.phone },
              origin,
              destination,
              description,
              weight: domesticForm.weight || internationalForm.weight || undefined,
              serviceLabel: tabConfig?.name,
              amountGHS: quote.total,
              estimatedDelivery: quoteEtaDate || undefined,
              loadingDate: domesticForm.pickupDate || airfreightForm.pickupDate || undefined,
            }),
          });
          const json = await res.json();
          if (json.ok && json.data?.trackingNumber) issued = json.data.trackingNumber;
          else console.error("[LOGISTICS] shipment creation failed:", json.error);
        } catch (e) {
          console.error("[LOGISTICS] shipment request failed:", e);
        }

        // ── 2. Record the order for the admin, carrying the tracking number ─
        await addSubmission({
          type: "logistics",
          total: quote.total,
          currency: "GHS",
          customer: { firstName: form.firstName, lastName: form.lastName, email: form.email, phone: form.phone },
          summary: `${tabConfig?.name} - GH₵${quote.total.toLocaleString()}${issued ? ` · ${issued}` : ""}`,
          payload: { ...checkoutData, company: form.company, reference, trackingNumber: issued },
        });

        setTrackingNo(issued);
        setDone(true);
      },
    });
  };

  const currentTab = tabs.find(t => t.id === activeTab)!;
  const inp = "w-full px-4 py-3 rounded-xl border border-[#DCCBB5] focus:border-[#A8794E] focus:outline-none text-sm";
  const lbl = "text-sm font-semibold text-[#3B241A]/80 block mb-2";

  return (
    <div className="min-h-screen bg-[#F5EBDD]">
      {/* Hero with Globe */}
      <section className="relative min-h-[500px] flex items-center overflow-hidden bg-[#3B241A]">
        <div className="absolute right-0 top-0 w-full md:w-[55%] h-full opacity-80 pointer-events-none">
          <LiveGlobe />
        </div>
        <div className="relative z-10 container mx-auto px-4 py-16">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 mb-4">
              <span className="px-3 py-1 rounded-full bg-[#A8794E]/20 text-[#DCCBB5] text-xs font-semibold uppercase tracking-wider">Global Logistics Network</span>
            </div>
            <h1 className="font-display text-4xl md:text-5xl text-white leading-tight mb-5">Move anything,<br/><span className="text-[#DCCBB5]">anywhere.</span></h1>
            <p className="text-white/70 text-lg mb-8 max-w-xl">From same-day delivery across Ghana to international sea freight spanning 6 continents. Real-time tracking, cargo insurance, and dedicated support.</p>
            <div className="flex flex-wrap gap-4 mb-8">
              {[{ icon: Globe, label: "Air & Sea Worldwide", c: "text-[#DCCBB5]" },{ icon: Clock, label: "Same-Day Where Possible", c: "text-[#DCCBB5]" },{ icon: Shield, label: "Cargo Insurance", c: "text-[#DCCBB5]" }].map(s=>(
                <div key={s.label} className="flex items-center gap-2 text-white/60 text-sm"><s.icon className={`w-4 h-4 ${s.c}`} /><span>{s.label}</span></div>
              ))}
            </div>
            <a href="#services" className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#A8794E] hover:bg-[#8A6240] text-white font-semibold transition-all">Get Instant Quote <ArrowRight className="w-4 h-4" /></a>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 bg-[#2E1B13]/80 backdrop-blur-sm border-t border-white/10">
          <div className="container mx-auto px-4 py-5 grid grid-cols-2 md:grid-cols-4 gap-4">
            {[{ v:"16", l:"Ghana Regions" },{ v:"Air + Sea", l:"International Freight" },{ v:"Live", l:"Route Tracking" },{ v:"Live FX", l:"USD → GH₵ Pricing" }].map(s=>(
              <div key={s.l} className="text-center"><p className="font-display text-2xl text-white">{s.v}</p><p className="text-white/50 text-xs">{s.l}</p></div>
            ))}
          </div>
        </div>
      </section>

      <ServiceInfoBanner slug="logistics" />

      {/* Tabs */}
      <section id="services" className="sticky top-0 z-40 bg-white border-b border-[#DCCBB5] shadow-sm">
        <div className="container mx-auto px-4">
          <div className="flex overflow-x-auto gap-1 py-2 scrollbar-hide">
            {tabs.map(tab=>{
              const active = activeTab === tab.id;
              return (
                <button key={tab.id} onClick={()=>{setActiveTab(tab.id as TabId);setQuote(null);}}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium whitespace-nowrap transition-all text-sm ${active?"bg-[#3B241A] text-white shadow-lg shadow-[#3B241A]/30":"bg-[#DCCBB5]/50 text-[#3B241A]/70 hover:bg-[#DCCBB5]"}`}>
                  <tab.icon className="w-4 h-4" />{tab.name}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-[1fr_380px] gap-8">
          <div className="bg-white rounded-3xl border border-[#DCCBB5] overflow-hidden">
            <div className="bg-white border-b border-[#DCCBB5]/70 px-6 py-5">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ backgroundColor:`${currentTab.color}15` }}>
                  <currentTab.icon className="w-7 h-7" style={{ color:currentTab.color }} />
                </div>
                <div><h2 className="font-display text-2xl text-[#3B241A]">{currentTab.name}</h2><p className="text-[#3B241A]/60 text-sm">{currentTab.description}</p></div>
              </div>
            </div>
            <div className="p-6">
              {/* DOMESTIC */}
              {activeTab==="domestic"&&(
                <div className="space-y-6">
                  <div><label className={lbl}>Delivery Speed</label>
                    <div className="grid grid-cols-3 gap-3">{[{id:"sameDay",n:"Same-Day",d:"Today",I:Timer},{id:"nextDay",n:"Next-Day",d:"Tomorrow",I:Clock},{id:"standard",n:"Standard",d:"2-5 days",I:Package}].map(o=>(
                      <label key={o.id} className={`flex flex-col items-center p-4 rounded-xl border-2 cursor-pointer transition-all ${domesticForm.serviceType===o.id?"border-[#A8794E] bg-[#F5EBDD]":"border-[#DCCBB5] hover:border-[#DCCBB5]"}`}>
                        <input type="radio" name="st" value={o.id} checked={domesticForm.serviceType===o.id} onChange={e=>setDomesticForm({...domesticForm,serviceType:e.target.value as DomesticSpeed})} className="sr-only"/>
                        <o.I className={`w-6 h-6 mb-2 ${domesticForm.serviceType===o.id?"text-[#A8794E]":"text-[#3B241A]/50"}`}/><span className="font-semibold text-[#3B241A] text-sm">{o.n}</span><span className="text-xs text-[#3B241A]/60">{o.d}</span>
                      </label>))}</div></div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div><label className={lbl}>Pickup Region</label><select value={domesticForm.pickupRegion} onChange={e=>setDomesticForm({...domesticForm,pickupRegion:e.target.value})} className={inp}>{ghanaRegions.map(r=><option key={r}>{r}</option>)}</select></div>
                    <div><label className={lbl}>Pickup Town</label><select value={domesticForm.pickupTown} onChange={e=>setDomesticForm({...domesticForm,pickupTown:e.target.value})} className={inp}><option value="">Any town in region</option>{pickupTowns.map(t=><option key={t.name}>{t.name}</option>)}</select></div>
                    <div><label className={lbl}>Delivery Region</label><select value={domesticForm.deliveryRegion} onChange={e=>setDomesticForm({...domesticForm,deliveryRegion:e.target.value})} className={inp}>{ghanaRegions.map(r=><option key={r}>{r}</option>)}</select></div>
                    <div><label className={lbl}>Delivery Town</label><select value={domesticForm.deliveryTown} onChange={e=>setDomesticForm({...domesticForm,deliveryTown:e.target.value})} className={inp}><option value="">Any town in region</option>{deliveryTowns.map(t=><option key={t.name}>{t.name}</option>)}</select></div>
                    <div><label className={lbl}>Pickup Address</label><input placeholder="Street, landmark, city" value={domesticForm.pickupAddress} onChange={e=>setDomesticForm({...domesticForm,pickupAddress:e.target.value})} className={inp}/></div>
                    <div><label className={lbl}>Delivery Address</label><input placeholder="Street, landmark, city" value={domesticForm.deliveryAddress} onChange={e=>setDomesticForm({...domesticForm,deliveryAddress:e.target.value})} className={inp}/></div>
                  </div>
                  <div className="grid md:grid-cols-3 gap-4">
                    <div><label className={lbl}>Weight (kg)</label><input type="number" placeholder="5" value={domesticForm.weight} onChange={e=>setDomesticForm({...domesticForm,weight:e.target.value})} className={inp}/></div>
                    <div><label className={lbl}>Items</label><input type="number" min="1" value={domesticForm.items} onChange={e=>setDomesticForm({...domesticForm,items:e.target.value})} className={inp}/></div>
                    <div><label className={lbl}>Pickup Date</label><input type="date" value={domesticForm.pickupDate} onChange={e=>setDomesticForm({...domesticForm,pickupDate:e.target.value})} className={inp}/></div>
                  </div>
                  {/* Route intelligence — real road distance + eligibility, before pricing */}
                  {(() => {
                    const route = routeInfo ?? estimateRoute(pickupPlace, deliveryPlace);
                    if (!route) return null;
                    const elig = checkEligibility(domesticForm.serviceType, route, domesticForm.pickupDate);
                    const risk = assessFragility({
                      category: domesticForm.itemCategory,
                      packaging: domesticForm.packaging,
                      declaredValue: parseFloat(domesticForm.declaredValue) || 0,
                      weightKg: parseFloat(domesticForm.weight) || 1,
                      items: parseInt(domesticForm.items) || 1,
                      roadKm: route.roadKm,
                    });
                    return (
                      <>
                        <div className="rounded-2xl border border-[#DCCBB5] bg-[#F5EBDD] p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-bold text-[#3B241A] flex items-center gap-2">
                              <MapPin className="w-4 h-4 text-[#A8794E]" />
                              {domesticForm.pickupRegion} → {domesticForm.deliveryRegion}
                            </p>
                            <span className="text-[10px] font-bold uppercase tracking-wider rounded-full bg-white border border-[#DCCBB5] px-2.5 py-1 text-[#A8794E]">
                              {routeSource === "osrm" ? "Real road route" : "Road estimate"}
                            </span>
                          </div>
                          <div className="mt-3 grid grid-cols-3 gap-3 text-center">
                            <div><p className="font-display text-lg font-black text-[#3B241A]">{route.roadKm.toLocaleString()} km</p><p className="text-[10px] uppercase tracking-wider text-[#3B241A]/60">Road distance</p></div>
                            <div><p className="font-display text-lg font-black text-[#3B241A]">{route.driveLabel}</p><p className="text-[10px] uppercase tracking-wider text-[#3B241A]/60">Drive time</p></div>
                            <div><p className="font-display text-lg font-black text-[#3B241A]">{route.transitDays} day{route.transitDays > 1 ? "s" : ""}</p><p className="text-[10px] uppercase tracking-wider text-[#3B241A]/60">Standard transit</p></div>
                          </div>
                          {!elig.eligible && (
                            <p className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs text-amber-800">
                              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                              <span><strong>{speedLabel(domesticForm.serviceType)} isn&apos;t available on this route.</strong> {elig.reason}{elig.suggest ? <> Try <strong>{speedLabel(elig.suggest)}</strong> instead.</> : null}</span>
                            </p>
                          )}
                        </div>

                        <div className="grid md:grid-cols-3 gap-4">
                          <div><label className={lbl}>What are you sending?</label>
                            <select value={domesticForm.itemCategory} onChange={e=>setDomesticForm({...domesticForm,itemCategory:e.target.value as ItemCategory})} className={inp}>
                              <option value="general">General goods</option>
                              <option value="documents">Documents</option>
                              <option value="electronics">Electronics / screens</option>
                              <option value="glass">Glass, ceramics & mirrors</option>
                              <option value="liquids">Liquids & oils</option>
                              <option value="furniture">Furniture</option>
                              <option value="machinery">Machinery & heavy parts</option>
                              <option value="perishable">Perishable / food</option>
                            </select></div>
                          <div><label className={lbl}>Packaging</label>
                            <select value={domesticForm.packaging} onChange={e=>setDomesticForm({...domesticForm,packaging:e.target.value as Packaging})} className={inp}>
                              <option value="sturdy">Sturdy box (protected)</option>
                              <option value="basic">Basic packaging</option>
                              <option value="none">No packaging — pack it for me</option>
                            </select></div>
                          <div><label className={lbl}>Declared Value (GH₵)</label><input type="number" placeholder="0" value={domesticForm.declaredValue} onChange={e=>setDomesticForm({...domesticForm,declaredValue:e.target.value})} className={inp}/></div>
                        </div>

                        <div className="rounded-2xl border border-[#DCCBB5] bg-white p-4">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-bold text-[#3B241A] flex items-center gap-2"><Shield className="w-4 h-4 text-[#A8794E]" /> Handling assessment</p>
                            <span className="text-xs font-bold text-[#A8794E]">{risk.label} · {risk.score}/100</span>
                          </div>
                          <div className="mt-2.5 h-2 rounded-full bg-[#DCCBB5]/60 overflow-hidden">
                            <div className="h-full rounded-full bg-gradient-to-r from-[#A8794E] to-[#3B241A] transition-all duration-500" style={{ width: `${risk.score}%` }} />
                          </div>
                          {risk.reasons.length > 0 ? (
                            <ul className="mt-2.5 space-y-1">
                              {risk.reasons.map(r=>(<li key={r} className="text-xs text-[#3B241A]/70 flex gap-1.5"><span className="text-[#A8794E]">•</span>{r}</li>))}
                            </ul>
                          ) : (
                            <p className="mt-2.5 text-xs text-[#3B241A]/70">Standard handling — no extra fee. The handling charge is worked out from the item, its packaging, its value and the journey length, so a well-packed phone costs less than a crate of glass.</p>
                          )}
                          {risk.packagingFee > 0 && (
                            <p className="mt-2 text-xs font-semibold text-[#3B241A]">We pack it for you: GH₵{risk.packagingFee.toLocaleString()} — added on your quote.</p>
                          )}
                          {risk.insuranceRecommended && !domesticForm.insurance && (
                            <p className="mt-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                              Given the value/fragility, we recommend ticking Insurance (+5%) below.
                            </p>
                          )}
                        </div>

                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" checked={domesticForm.insurance} onChange={e=>setDomesticForm({...domesticForm,insurance:e.target.checked})} className="w-5 h-5 rounded accent-[#A8794E]"/>
                          <span className="text-[#3B241A]/80 text-sm">Insurance (+5% of delivery fee)</span>
                        </label>
                      </>
                    );
                  })()}
                </div>)}

              {/* INTERNATIONAL */}
              {activeTab==="international"&&(
                <div className="space-y-6">
                  <div><label className={lbl}>Shipping Method</label>
                    <div className="grid grid-cols-3 gap-3">{[{id:"air",n:"Air Freight",d:"3-7 days",I:Plane},{id:"sea",n:"Sea Freight",d:"30-45 days",I:Ship},{id:"express",n:"Express Air",d:"1-3 days",I:Timer}].map(o=>(
                      <label key={o.id} className={`flex flex-col items-center p-4 rounded-xl border-2 cursor-pointer transition-all ${internationalForm.shippingMethod===o.id?"border-[#A8794E] bg-[#F5EBDD]":"border-[#DCCBB5]"}`}>
                        <input type="radio" name="sm" value={o.id} checked={internationalForm.shippingMethod===o.id} onChange={e=>setInternationalForm({...internationalForm,shippingMethod:e.target.value})} className="sr-only"/>
                        <o.I className={`w-6 h-6 mb-2 ${internationalForm.shippingMethod===o.id?"text-cyan-600":"text-[#3B241A]/50"}`}/><span className="font-semibold text-[#3B241A] text-sm">{o.n}</span><span className="text-xs text-[#3B241A]/60">{o.d}</span>
                      </label>))}</div></div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div><label className={lbl}>Region</label><select value={internationalForm.destinationRegion} onChange={e=>{const r=e.target.value;setInternationalForm({...internationalForm,destinationRegion:r,destinationCountry:internationalDestinations[r]?.[0]||""});}} className={inp}><option value="africa">Africa</option><option value="europe">Europe</option><option value="americas">Americas</option><option value="asia">Asia & Middle East</option><option value="oceania">Oceania</option></select></div>
                    <div><label className={lbl}>Country</label><select value={internationalForm.destinationCountry} onChange={e=>setInternationalForm({...internationalForm,destinationCountry:e.target.value})} className={inp}>{(internationalDestinations[internationalForm.destinationRegion]||[]).map(c=><option key={c}>{c}</option>)}</select></div>
                    <div><label className={lbl}>City</label><input placeholder="London" value={internationalForm.destinationCity} onChange={e=>setInternationalForm({...internationalForm,destinationCity:e.target.value})} className={inp}/></div>
                    <div><label className={lbl}>Weight (kg)</label><input type="number" value={internationalForm.weight} onChange={e=>setInternationalForm({...internationalForm,weight:e.target.value})} className={inp}/></div>
                    <div><label className={lbl}>Declared Value (GH₵)</label><input type="number" value={internationalForm.declaredValue} onChange={e=>setInternationalForm({...internationalForm,declaredValue:e.target.value})} className={inp}/></div>
                    <div><label className={lbl}>Contents</label><input placeholder="Electronics, clothing…" value={internationalForm.contents} onChange={e=>setInternationalForm({...internationalForm,contents:e.target.value})} className={inp}/></div>
                  </div>
                  <p className="flex items-center gap-2 rounded-xl bg-[#F5EBDD] border border-[#DCCBB5] px-4 py-3 text-xs text-[#3B241A]/80">
                    <DollarSign className="w-4 h-4 shrink-0 text-[#A8794E]" />
                    International rates are set in <strong>USD</strong> and converted at the live rate of <strong>GH₵{fx.rate.toFixed(2)} / $1</strong>{fx.live ? " (live, refreshed every 6h)" : " (fallback rate)"} — the exchange rate used is printed on your quote.
                  </p>
                  <div className="flex flex-wrap gap-4">
                    <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={internationalForm.insurance} onChange={e=>setInternationalForm({...internationalForm,insurance:e.target.checked})} className="w-5 h-5 rounded accent-[#A8794E]"/><span className="text-[#3B241A]/80 text-sm">Insurance (3.5%)</span></label>
                    <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={internationalForm.customsClearance} onChange={e=>setInternationalForm({...internationalForm,customsClearance:e.target.checked})} className="w-5 h-5 rounded accent-[#A8794E]"/><span className="text-[#3B241A]/80 text-sm">Customs clearance ($16, converted)</span></label>
                  </div>
                </div>)}

              {/* WAREHOUSING */}
              {activeTab==="warehousing"&&(
                <div className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div><label className={lbl}>Facility</label><select value={warehousingForm.facility} onChange={e=>setWarehousingForm({...warehousingForm,facility:e.target.value})} className={inp}><option value="accra">Accra (Airport City)</option><option value="tema">Tema (Port)</option><option value="kumasi">Kumasi (Industrial)</option></select></div>
                    <div><label className={lbl}>Storage Type</label><select value={warehousingForm.storageType} onChange={e=>setWarehousingForm({...warehousingForm,storageType:e.target.value})} className={inp}><option value="standard">Standard</option><option value="climate">Climate Controlled</option><option value="secure">High Security</option></select></div>
                    <div><label className={lbl}>Duration</label><select value={warehousingForm.duration} onChange={e=>setWarehousingForm({...warehousingForm,duration:e.target.value})} className={inp}><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></div>
                    <div><label className={lbl}>Pallets</label><input type="number" min="1" value={warehousingForm.pallets} onChange={e=>setWarehousingForm({...warehousingForm,pallets:e.target.value})} className={inp}/></div>
                    <div><label className={lbl}>Start Date</label><input type="date" value={warehousingForm.startDate} onChange={e=>setWarehousingForm({...warehousingForm,startDate:e.target.value})} className={inp}/></div>
                  </div>
                  <div><label className={lbl}>Add-ons</label><div className="flex flex-wrap gap-4">{[{id:"handling",l:"Handling (+GH₵50/pallet)"},{id:"inventory",l:"Inventory Mgmt (+GH₵100)"},{id:"packaging",l:"Repackaging"},{id:"labeling",l:"Labeling & Sorting"}].map(o=>(
                    <label key={o.id} className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={warehousingForm.specialRequirements.includes(o.id)} onChange={e=>{const r=e.target.checked?[...warehousingForm.specialRequirements,o.id]:warehousingForm.specialRequirements.filter(x=>x!==o.id);setWarehousingForm({...warehousingForm,specialRequirements:r});}} className="w-5 h-5 rounded accent-[#A8794E]"/><span className="text-[#3B241A]/80 text-sm">{o.l}</span></label>))}</div></div>
                </div>)}

              {/* INSURANCE */}
              {activeTab==="insurance"&&(
                <div className="space-y-6">
                  <div><label className={lbl}>Coverage Level</label>
                    <div className="grid md:grid-cols-3 gap-4">{[{id:"basic",n:"Basic",r:"2%",d:"Loss & damage"},{id:"standard",n:"Standard",r:"3.5%",d:"All risks"},{id:"premium",n:"Premium",r:"5%",d:"All risks + delays"}].map(o=>(
                      <label key={o.id} className={`flex flex-col p-4 rounded-xl border-2 cursor-pointer transition-all ${insuranceForm.coverageType===o.id?"border-[#A8794E] bg-[#F5EBDD]":"border-[#DCCBB5]"}`}>
                        <input type="radio" name="ct" value={o.id} checked={insuranceForm.coverageType===o.id} onChange={e=>setInsuranceForm({...insuranceForm,coverageType:e.target.value})} className="sr-only"/>
                        <div className="flex justify-between mb-2"><span className="font-semibold text-[#3B241A]">{o.n}</span><span className={`text-sm font-bold ${insuranceForm.coverageType===o.id?"text-violet-600":"text-[#3B241A]/60"}`}>{o.r}</span></div>
                        <span className="text-sm text-[#3B241A]/60">{o.d}</span>
                      </label>))}</div></div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div><label className={lbl}>Cargo Value (GH₵)</label><input type="number" placeholder="Total value" value={insuranceForm.declaredValue} onChange={e=>setInsuranceForm({...insuranceForm,declaredValue:e.target.value})} className={inp}/></div>
                    <div><label className={lbl}>Shipment Type</label><select value={insuranceForm.shipmentType} onChange={e=>setInsuranceForm({...insuranceForm,shipmentType:e.target.value})} className={inp}><option value="domestic">Domestic</option><option value="international-air">International (Air)</option><option value="international-sea">International (Sea)</option></select></div>
                  </div>
                  <div className="bg-[#F5EBDD] rounded-xl p-4 flex items-start gap-3"><Info className="w-5 h-5 text-violet-600 mt-0.5"/><div><p className="font-semibold text-violet-900">Coverage</p><p className="text-sm text-violet-700 mt-1">Loss, damage, theft, natural disasters. Premium includes delay compensation.</p></div></div>
                </div>)}

              {/* AIR FREIGHT */}
              {activeTab==="airfreight"&&(
                <div className="space-y-6">
                  <div><label className={lbl}>Service Level</label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{[{id:"economy",n:"Economy",r:"GH₵45/kg",d:"5-7d"},{id:"standard",n:"Standard",r:"GH₵65/kg",d:"3-5d"},{id:"express",n:"Express",r:"GH₵95/kg",d:"2-3d"},{id:"priority",n:"Priority",r:"GH₵150/kg",d:"1-2d"}].map(o=>(
                      <label key={o.id} className={`flex flex-col items-center p-3 rounded-xl border-2 cursor-pointer ${airfreightForm.serviceLevel===o.id?"border-amber-500 bg-amber-50":"border-[#DCCBB5]"}`}>
                        <input type="radio" name="sl" value={o.id} checked={airfreightForm.serviceLevel===o.id} onChange={e=>setAirfreightForm({...airfreightForm,serviceLevel:e.target.value})} className="sr-only"/>
                        <span className="font-semibold text-[#3B241A] text-sm">{o.n}</span><span className={`text-xs ${airfreightForm.serviceLevel===o.id?"text-amber-600":"text-[#3B241A]/60"}`}>{o.r}</span><span className="text-[10px] text-[#3B241A]/50">{o.d}</span>
                      </label>))}</div></div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div><label className={lbl}>Origin</label><select value={airfreightForm.origin} onChange={e=>setAirfreightForm({...airfreightForm,origin:e.target.value})} className={inp}><option>Accra</option><option>Kumasi</option><option>Tamale</option></select></div>
                    <div><label className={lbl}>Destination</label><input placeholder="London Heathrow (LHR)" value={airfreightForm.destination} onChange={e=>setAirfreightForm({...airfreightForm,destination:e.target.value})} className={inp}/></div>
                    <div><label className={lbl}>Weight (kg)</label><input type="number" value={airfreightForm.weight} onChange={e=>setAirfreightForm({...airfreightForm,weight:e.target.value})} className={inp}/></div>
                    <div><label className={lbl}>Pickup Date</label><input type="date" value={airfreightForm.pickupDate} onChange={e=>setAirfreightForm({...airfreightForm,pickupDate:e.target.value})} className={inp}/></div>
                  </div>
                  <div className="flex flex-wrap gap-4">
                    <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={airfreightForm.dangerous} onChange={e=>setAirfreightForm({...airfreightForm,dangerous:e.target.checked})} className="w-5 h-5 rounded accent-[#A8794E]"/><span className="text-[#3B241A]/80 text-sm">Dangerous Goods (+$13, converted)</span></label>
                    <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={airfreightForm.temperature} onChange={e=>setAirfreightForm({...airfreightForm,temperature:e.target.checked})} className="w-5 h-5 rounded accent-[#A8794E]"/><span className="text-[#3B241A]/80 text-sm">Temp Control (+$0.65/kg, converted)</span></label>
                  </div>
                </div>)}

              {/* SEA FREIGHT */}
              {activeTab==="seafreight"&&(
                <div className="space-y-6">
                  <div><label className={lbl}>Container Type</label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{[{id:"lcl",n:"LCL",d:"Shared",r:"$25/CBM"},{id:"fcl20",n:"20ft FCL",d:"Full",r:"$2,500"},{id:"fcl40",n:"40ft FCL",d:"Full",r:"$4,500"},{id:"fcl40hc",n:"40ft HC",d:"High cube",r:"$5,200"}].map(o=>(
                      <label key={o.id} className={`flex flex-col items-center p-3 rounded-xl border-2 cursor-pointer ${seafreightForm.containerType===o.id?"border-[#A8794E] bg-[#F5EBDD]":"border-[#DCCBB5]"}`}>
                        <input type="radio" name="ct2" value={o.id} checked={seafreightForm.containerType===o.id} onChange={e=>setSeafreightForm({...seafreightForm,containerType:e.target.value})} className="sr-only"/>
                        <span className="font-semibold text-[#3B241A] text-sm">{o.n}</span><span className="text-[10px] text-[#3B241A]/60">{o.d}</span><span className={`text-xs font-bold mt-1 ${seafreightForm.containerType===o.id?"text-[#A8794E]":"text-[#3B241A]/50"}`}>{o.r}</span>
                      </label>))}</div></div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div><label className={lbl}>Origin Port</label><select value={seafreightForm.originPort} onChange={e=>setSeafreightForm({...seafreightForm,originPort:e.target.value})} className={inp}><option value="Tema">Tema</option><option value="Takoradi">Takoradi</option></select></div>
                    <div><label className={lbl}>Destination Port</label><input placeholder="Rotterdam, Shanghai…" value={seafreightForm.destinationPort} onChange={e=>setSeafreightForm({...seafreightForm,destinationPort:e.target.value})} className={inp}/></div>
                    {seafreightForm.containerType==="lcl"&&<div><label className={lbl}>Volume (CBM)</label><input type="number" value={seafreightForm.cbm} onChange={e=>setSeafreightForm({...seafreightForm,cbm:e.target.value})} className={inp}/></div>}
                    <div><label className={lbl}>Incoterms</label><select value={seafreightForm.incoterms} onChange={e=>setSeafreightForm({...seafreightForm,incoterms:e.target.value})} className={inp}><option value="FOB">FOB</option><option value="CIF">CIF</option><option value="EXW">EXW</option><option value="DDP">DDP</option></select></div>
                  </div>
                </div>)}

              <div className="mt-8">
                <button onClick={calculateQuote} disabled={calculating} className="w-full py-4 rounded-xl bg-[#3B241A] text-white font-semibold text-lg hover:bg-[#A8794E] disabled:opacity-50 flex items-center justify-center gap-2">
                  {calculating?<><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Calculating...</>:<><Calculator className="w-5 h-5"/>Calculate Quote</>}
                </button>
              </div>
            </div>
          </div>

          {/* Quote sidebar */}
          <div className="lg:sticky lg:top-[70px] h-fit self-start">
            <div className="bg-white rounded-3xl border border-[#DCCBB5] overflow-hidden">
              <div className="bg-[#3B241A] px-6 py-5 text-white">
                <div className="flex items-center gap-3"><CreditCard className="w-6 h-6"/><div><p className="font-display text-xl">Quote Summary</p><p className="text-white/70 text-sm">{currentTab.name}</p></div></div>
              </div>
              <div className="p-6">
                {quote?(
                  <div className="space-y-4">
                    {quote.breakdown.map((item,i)=>(<div key={i} className="flex justify-between text-sm"><span className="text-[#3B241A]/70">{item.label}</span><span className="font-semibold text-[#3B241A]">GH₵{item.amount.toLocaleString()}</span></div>))}
                    {quoteEta && <p className="text-xs text-[#3B241A]/75 bg-[#F5EBDD] border border-[#DCCBB5] rounded-lg px-3 py-2.5 flex items-center gap-2"><Clock className="w-3.5 h-3.5 shrink-0 text-[#A8794E]" />{quoteEta}</p>}
                    {quoteWarning && (
                      <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5 flex items-start gap-2">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />{quoteWarning}
                      </p>
                    )}
                    <div className="pt-4 border-t border-[#DCCBB5]"><div className="flex justify-between"><span className="font-semibold text-[#3B241A]">Total</span><span className="font-display text-2xl text-[#A8794E]">GH₵{quote.total.toLocaleString()}</span></div></div>
                    <button onClick={handleCheckout} disabled={!!quoteWarning} className="w-full py-3 rounded-xl bg-[#3B241A] text-[#F5EBDD] font-semibold hover:bg-[#A8794E] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2">{quoteWarning ? "Choose a faster available service" : <>Proceed to Payment <ArrowRight className="w-4 h-4"/></>}</button>
                  </div>
                ):(
                  <div className="text-center py-8"><Calculator className="w-12 h-12 text-[#DCCBB5] mx-auto mb-3"/><p className="text-[#3B241A]/60 text-sm">Fill the form and click &quot;Calculate Quote&quot;</p></div>
                )}
                <div className="mt-6 pt-6 border-t border-[#DCCBB5]/70 grid grid-cols-2 gap-3 text-center">
                  {[{i:Shield,l:"Insured"},{i:Clock,l:"Tracked"},{i:PackageCheck,l:"Safe"},{i:Phone,l:"Support"}].map(s=>(<div key={s.l} className="flex flex-col items-center gap-1 p-2"><s.i className="w-5 h-5 text-[#A8794E]"/><span className="text-[10px] text-[#3B241A]/60">{s.l}</span></div>))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="bg-[#3B241A] py-16">
        <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
          {[
            { i: Phone, l: "Call", v: "0261404904", href: "tel:+233261404904", cls: "bg-[#F5EBDD]/10 text-[#DCCBB5]" },
            { i: MessageCircle, l: "WhatsApp", v: "0257664762", href: "https://wa.me/233257664762", cls: "bg-[#F5EBDD]/10 text-[#DCCBB5]" },
            { i: Mail, l: "Email", v: "support@foundersfootsteps.com", href: "mailto:support@foundersfootsteps.com", cls: "bg-[#F5EBDD]/10 text-[#DCCBB5]" },
          ].map((x) => (
            <a key={x.l} href={x.href} className="group">
              <div className={`w-14 h-14 rounded-full ${x.cls} flex items-center justify-center mx-auto mb-4 transition-transform group-hover:scale-110`}><x.i className="w-6 h-6" /></div>
              <p className="text-[#F5EBDD] font-semibold mb-1">{x.l}</p>
              <p className="text-[#DCCBB5]/70 text-sm">{x.v}</p>
            </a>
          ))}
        </div>
      </section>

      {/* Checkout Modal */}
      {showCheckout&&!done&&(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#3B241A]/70 backdrop-blur-sm" onClick={()=>setShowCheckout(false)}/>
          <div className="relative bg-white rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 z-10 bg-white border-b border-[#DCCBB5] px-6 py-4 flex items-center justify-between">
              <div><p className="text-[10px] uppercase tracking-[0.28em] text-[#A8794E] font-semibold">Checkout</p><h3 className="font-display text-xl text-[#3B241A]">{currentTab.name}</h3></div>
              <button onClick={()=>setShowCheckout(false)} className="p-2 rounded-lg hover:bg-[#DCCBB5]/50">✕</button>
            </div>
            <form onSubmit={submitPayment} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3"><input required placeholder="First name" value={form.firstName} onChange={e=>setForm({...form,firstName:e.target.value})} className={inp}/><input required placeholder="Last name" value={form.lastName} onChange={e=>setForm({...form,lastName:e.target.value})} className={inp}/></div>
              <input required type="email" placeholder="Email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} className={inp}/>
              <input required type="tel" placeholder="Phone" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} className={inp}/>
              <input placeholder="Company (optional)" value={form.company} onChange={e=>setForm({...form,company:e.target.value})} className={inp}/>
              {quote&&<div className="bg-[#F5EBDD] rounded-xl p-4 flex justify-between font-display text-lg"><span>Total</span><span className="text-[#A8794E]">GH₵{quote.total.toLocaleString()}</span></div>}
              <button type="submit" className="w-full py-4 rounded-xl bg-[#3B241A] text-white font-semibold text-lg hover:bg-[#A8794E] flex items-center justify-center gap-2"><CreditCard className="w-5 h-5"/>Pay with Paystack</button>
            </form>
          </div>
        </div>)}

      {/* ── Track Shipment tab ─────────────────────────────────────────── */}
      {activeTab==="track" && <TrackShipmentSection />}

      {/* Checkout modal */}
      {done&&(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#3B241A]/80"/>
          <div className="relative bg-white rounded-3xl p-10 max-w-md text-center shadow-2xl">
            <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-5"><CheckCircle className="w-10 h-10 text-[#A8794E]"/></div>
            <h3 className="font-display text-2xl text-[#3B241A] mb-2">Booking Confirmed!</h3>
            <p className="text-[#3B241A]/70 mb-2">{currentTab.name}</p>
            <p className="font-display text-3xl text-[#A8794E] mb-6">GH₵{quote?.total.toLocaleString()}</p>
            {trackingNo ? (
              <div className="bg-[#F5EBDD] border border-[#DCCBB5] rounded-2xl p-4 mb-5">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#A8794E] font-bold mb-1">Your tracking number</p>
                <p className="font-mono text-xl font-black text-[#3B241A] tracking-wider">{trackingNo}</p>
                <p className="text-xs text-[#3B241A]/65 mt-1.5">Sent to {form.email} — track it any time at <a className="font-semibold text-[#A8794E] underline" href={`/track?tracking=${trackingNo}`}>/track</a></p>
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-5 text-xs text-amber-800">
                Your booking is confirmed. Tracking will be available shortly — check your email.
              </div>
            )}
            <div className="bg-[#F5EBDD] rounded-2xl p-4 mb-6"><NotifyStatus email={form.email} phone={form.phone}/></div>
            <button onClick={()=>{setDone(false);setShowCheckout(false);setQuote(null);setTrackingNo("");}} className="px-6 py-3 rounded-full bg-[#3B241A] text-white font-semibold">Done</button>
          </div>
        </div>)}
{/* ── Why ship with us ─────────────────────────────────────────────── */}
      <section className="bg-white border-t border-slate-100">
        <div className="container mx-auto px-4 py-16">
          <div className="text-center mb-12 max-w-2xl mx-auto">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-600 mb-3">Why ship with us</p>
            <h2 className="font-display text-3xl md:text-4xl font-black text-slate-900 tracking-tight">Built to move cargo, not guess at it</h2>
            <p className="text-slate-500 mt-3">Every quote is priced from the actual route and the live exchange rate — so the number you see before you pay is the number you pay.</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: MapPin, stat: "16 regions", title: "Real road distance", body: "Routes are priced from the actual road between towns — not a flat zone band — so short trips aren't overcharged and long ones aren't subsidised." },
              { icon: Globe, stat: "Live FX", title: "Exchange-rate honesty", body: "International freight is quoted in US dollars and converted at the prevailing rate when you price it, so the figure never hides a currency gap." },
              { icon: PackageCheck, stat: "Live countdown", title: "Route tracking + ETA", body: "Watch your shipment ink across the map as our team posts updates, with a countdown to arrival and an alert the moment anything changes." },
              { icon: Shield, stat: "1.5% cover", title: "Proportional protection", body: "Insurance from 1.5% of declared value, and fragile handling scored across packaging, value and weight instead of a flat per-item penalty." },
            ].map((f, i) => (
              <div key={f.title} className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-6 transition-all duration-300 hover:-translate-y-1.5 hover:border-emerald-300 hover:bg-white hover:shadow-[0_24px_50px_-24px_rgba(15,23,42,0.3)]">
                <span className="absolute top-0 left-0 h-[3px] w-full origin-left scale-x-0 bg-gradient-to-r from-emerald-500 to-cyan-500 transition-transform duration-500 group-hover:scale-x-100" />
                <div className="flex items-start justify-between mb-4">
                  <span className="grid h-12 w-12 place-items-center rounded-xl bg-white shadow-sm ring-1 ring-slate-200 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
                    <f.icon className="w-6 h-6 text-emerald-600" />
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 group-hover:text-emerald-600 transition-colors">{String(i + 1).padStart(2, "0")}</span>
                </div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-600 mb-1.5">{f.stat}</p>
                <h3 className="font-bold text-slate-900 mb-2">{f.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

          <PolicySection
        heading="How delivery pricing works"
        intro="Every quote is itemised before you confirm, so you never accept a total you haven't seen broken down."
        items={[
          { term: "Priced on the real road distance", detail: "Domestic quotes are calculated from the actual road distance between your pickup and delivery regions (routed distance, shown on the quote), plus weight and service speed. Short trips cost less than cross-country ones — there are no flat national zones." },
          { term: "Same-day & next-day — all 16 regions", detail: "Same-day and next-day delivery covers all 16 regions of Ghana. Same-day slots depend on distance (up to 150 km) and our 2:00pm dispatch cut-off — where same-day isn't possible, the quote tells you before you book and offers the fastest available service instead." },
          { term: "International prices & exchange rate", detail: "Air and sea freight are priced in USD, the currency carriers charge in, and converted at the live USD→GHS rate shown on your quote. If the rate moves, your cedi total moves with it — transparently, line by line." },
          { term: "Fragile & handling — assessed, not flat-rated", detail: "We score every shipment from what it is (glass, electronics, liquids…), how it's packed, its declared value, its weight and how far it travels. Well-packed goods pay little or nothing extra; unboxed glassware on a long journey pays more — and we offer to pack it properly instead. Insurance (+5% domestic, 3.5% international) is recommended automatically for high-value or high-risk items." },
        ]}
        note={<>Insurance is opt-in — tick it when you need cover for the declared value. We recommend it for electronics, glass and machinery.</>}
      />
      </div>
  );
}

// ── Track Shipment tab ─────────────────────────────────────────────────────
// Delegates to the shared tracker so this tab and /track can never disagree
// about milestones, statuses or the API contract.
function TrackShipmentSection() {
  return (
    <div className="bg-white rounded-2xl border border-[#DCCBB5] p-6">
      <div className="mb-5">
        <p className="text-[10px] uppercase tracking-[0.28em] text-[#A8794E] font-semibold mb-1.5">
          Real-time tracking
        </p>
        <h2 className="font-display text-2xl font-black text-[#3B241A]">Track Your Shipment</h2>
        <p className="text-sm text-[#3B241A]/70 mt-1">
          Enter the tracking number from your confirmation email to see exactly where your
          air or sea shipment is right now.
        </p>
      </div>
      <ShipmentTracker variant="inline" />
    </div>
  );
}
