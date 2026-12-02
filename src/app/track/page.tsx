"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Package, Search, MapPin, Calendar, Clock, CheckCircle, Truck,
  Ship, Plane, AlertCircle, ArrowRight, RefreshCw, Home, Eye
} from "lucide-react";
import type { Shipment, ShipmentStatus } from "@/app/api/shipments/route";

const STATUS_CONFIG: Record<ShipmentStatus, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
  order_placed:       { label: "Order Placed",        color: "#64748b", bg: "#f1f5f9", icon: <Package className="w-4 h-4" /> },
  payment_confirmed:  { label: "Payment Confirmed",   color: "#0891b2", bg: "#e0f2fe", icon: <CheckCircle className="w-4 h-4" /> },
  processing:         { label: "Processing",          color: "#7c3aed", bg: "#f5f3ff", icon: <RefreshCw className="w-4 h-4" /> },
  dispatched:         { label: "Dispatched",          color: "#2563eb", bg: "#eff6ff", icon: <Truck className="w-4 h-4" /> },
  in_transit:         { label: "In Transit",          color: "#d97706", bg: "#fffbeb", icon: <Truck className="w-4 h-4" /> },
  arrived_port:       { label: "Arrived at Port",     color: "#0891b2", bg: "#ecfeff", icon: <MapPin className="w-4 h-4" /> },
  clearing_customs:   { label: "Clearing Customs",    color: "#d97706", bg: "#fff7ed", icon: <Clock className="w-4 h-4" /> },
  out_for_delivery:   { label: "Out for Delivery",    color: "#f97316", bg: "#fff7ed", icon: <Truck className="w-4 h-4" /> },
  at_pickup_point:    { label: "At Pickup Point",     color: "#059669", bg: "#ecfdf5", icon: <MapPin className="w-4 h-4" /> },
  delivered:          { label: "Delivered",           color: "#059669", bg: "#f0fdf4", icon: <CheckCircle className="w-4 h-4" /> },
  cancelled:          { label: "Cancelled",           color: "#dc2626", bg: "#fef2f2", icon: <AlertCircle className="w-4 h-4" /> },
};

const TIMELINE_STEPS: ShipmentStatus[] = [
  "order_placed", "payment_confirmed", "processing", "dispatched",
  "in_transit", "arrived_port", "clearing_customs", "out_for_delivery",
  "at_pickup_point", "delivered"
];

function TrackContent() {
  const params = useSearchParams();
  const [trackingInput, setTrackingInput] = useState(params.get("tracking") || "");
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  // Declared before the effect that calls it (a `const` arrow function is not
  // hoisted, so referencing it above relied on the effect running later).
  const search = async (override?: string) => {
    const q = (override || trackingInput).trim().toUpperCase();
    if (!q) return;
    setLoading(true); setError(""); setSearched(true);
    try {
      const res = await fetch(`/api/shipments?tracking=${encodeURIComponent(q)}`);
      const d = await res.json();
      if (d.ok) setShipment(d.data);
      else { setShipment(null); setError("No shipment found with that tracking number. Please check and try again."); }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (params.get("tracking")) search(params.get("tracking")!);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const typeIcon = shipment?.type === "sea" ? <Ship className="w-5 h-5" /> 
    : shipment?.type === "air" ? <Plane className="w-5 h-5" />
    : <Truck className="w-5 h-5" />;

  const currentStepIdx = shipment ? TIMELINE_STEPS.indexOf(shipment.currentStatus) : -1;
  const conf = shipment ? STATUS_CONFIG[shipment.currentStatus] : null;

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <div className="border-b border-slate-800">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-white/80 hover:text-white transition-colors">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-sm">F</div>
            <span className="font-semibold text-sm hidden sm:block">Founders &amp; Footsteps</span>
          </Link>
          <div className="flex items-center gap-2 text-slate-400 text-sm">
            <Package className="w-4 h-4" />
            <span>Shipment Tracker</span>
          </div>
          <Link href="/" className="text-slate-400 hover:text-white text-sm flex items-center gap-1.5">
            <Home className="w-4 h-4" /> Home
          </Link>
        </div>
      </div>

      <div className="container mx-auto px-4 py-10 max-w-2xl">
        {/* Hero search */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-slate-800 border border-slate-700 mb-4">
            <Package className="w-6 h-6 text-blue-400" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-1">Track Your Shipment</h1>
          <p className="text-slate-400 text-sm">Enter your tracking number to see real-time updates</p>
        </div>

        {/* Search box */}
        <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 mb-5">
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={trackingInput}
                onChange={e => setTrackingInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && search()}
                placeholder="e.g. SM024T250826VKN1"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 text-sm font-mono uppercase"
              />
            </div>
            <button
              onClick={() => search()}
              disabled={loading}
              className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center gap-2 disabled:opacity-50 transition-colors"
            >
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span className="hidden sm:inline">Track</span>
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-2.5 text-center">
            Your tracking number was sent to your email when the shipment was created
          </p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-6 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <p className="text-red-300 text-sm">{error}</p>
          </div>
        )}

        {/* Shipment card — like the screenshot */}
        {shipment && conf && (
          <div className="space-y-4">
            {/* Main status card */}
            <div className="bg-white rounded-2xl overflow-hidden shadow-2xl">
              {/* Header */}
              <div className="bg-gradient-to-r from-slate-800 to-slate-900 px-5 py-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-slate-300 text-sm">
                    {typeIcon}
                    <span className="capitalize">{shipment.type === "sea" ? "Sea Shipment" : shipment.type === "air" ? "Air Freight" : shipment.type === "marketplace" ? "Marketplace Order" : "Domestic Delivery"}</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold" style={{ color: conf.color, background: conf.bg }}>
                    {conf.label}
                  </span>
                </div>
                <p className="text-white font-mono font-bold text-lg tracking-wider">{shipment.trackingNumber}</p>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 divide-x divide-slate-100 border-b border-slate-100">
                {shipment.loadingDate && (
                  <div className="px-5 py-3">
                    <p className="text-xs text-slate-500 flex items-center gap-1.5 mb-1"><Calendar className="w-3.5 h-3.5" /> Loading Date</p>
                    <p className="font-bold text-slate-900 text-sm">{new Date(shipment.loadingDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "2-digit" })}</p>
                  </div>
                )}
                {shipment.estimatedDelivery && (
                  <div className="px-5 py-3">
                    <p className="text-xs text-slate-500 flex items-center gap-1.5 mb-1"><Clock className="w-3.5 h-3.5" /> ETA</p>
                    <p className="font-bold text-slate-900 text-sm">{new Date(shipment.estimatedDelivery).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "2-digit" })}</p>
                  </div>
                )}
              </div>

              {/* Current location — highlighted green like screenshot */}
              <div className="px-5 py-4 bg-emerald-50">
                <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5 mb-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse inline-block" />
                  Current Location
                </p>
                <p className="font-bold text-slate-900 text-base">{shipment.currentLocation}</p>
                <p className="text-xs text-slate-500 mt-1">
                  Updated {new Date(shipment.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                </p>
                {shipment.events.length > 1 && (
                  <p className="text-xs text-slate-400 mt-0.5">
                    From: {shipment.events[shipment.events.length - 2]?.location}
                  </p>
                )}
              </div>

              {/* Route */}
              <div className="px-5 py-4 border-t border-slate-100">
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-medium text-slate-700">{shipment.origin}</span>
                  <ArrowRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <span className="font-medium text-slate-700">{shipment.destination}</span>
                </div>
                {shipment.description && <p className="text-xs text-slate-500 mt-1">{shipment.description}</p>}
              </div>
            </div>

            {/* Progress timeline */}
            <div className="bg-white rounded-2xl p-5 shadow-xl">
              <h3 className="font-bold text-slate-900 mb-5 flex items-center gap-2">
                <Truck className="w-4 h-4 text-blue-600" /> Shipment Progress
              </h3>
              <div className="relative">
                <div className="absolute left-4 top-0 bottom-0 w-px bg-slate-200" />
                <div className="space-y-0">
                  {TIMELINE_STEPS.map((status, idx) => {
                    const isReached = idx <= currentStepIdx;
                    const isCurrent = idx === currentStepIdx;
                    const cfg = STATUS_CONFIG[status];
                    const event = shipment.events.find(e => e.status === status);
                    return (
                      <div key={status} className="relative pl-10 pb-4 last:pb-0">
                        {/* Dot */}
                        <div className={`absolute left-2 top-1 w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${
                          isCurrent ? "border-blue-500 bg-blue-500 scale-125"
                          : isReached ? "border-emerald-500 bg-emerald-500"
                          : "border-slate-300 bg-white"
                        }`}>
                          {isReached && !isCurrent && <div className="w-2 h-2 rounded-full bg-white" />}
                          {isCurrent && <div className="w-2 h-2 rounded-full bg-white animate-pulse" />}
                        </div>
                        <div className={`${isCurrent ? "opacity-100" : isReached ? "opacity-80" : "opacity-40"}`}>
                          <p className={`text-sm font-semibold ${isCurrent ? "text-blue-700" : isReached ? "text-slate-900" : "text-slate-500"}`}>
                            {cfg.label}
                            {isCurrent && <span className="ml-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">CURRENT</span>}
                          </p>
                          {event && (
                            <p className="text-xs text-slate-500 mt-0.5">{event.location}</p>
                          )}
                          {event?.timestamp && (
                            <p className="text-[11px] text-slate-400">
                              {new Date(event.timestamp).toLocaleDateString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Full event history */}
            {shipment.events.length > 0 && (
              <div className="bg-white rounded-2xl p-5 shadow-xl">
                <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <Eye className="w-4 h-4 text-purple-600" /> Full History
                </h3>
                <div className="space-y-3">
                  {[...shipment.events].reverse().map((ev, i) => {
                    const cfg = STATUS_CONFIG[ev.status];
                    return (
                      <div key={i} className="flex gap-3">
                        <div className="flex-shrink-0 mt-1">
                          <div className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: cfg.bg, color: cfg.color }}>
                            {cfg.icon}
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-slate-900">{cfg.label}</p>
                            <p className="text-[11px] text-slate-400 flex-shrink-0">
                              {new Date(ev.timestamp).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                            </p>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">{ev.description}</p>
                          <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3" /> {ev.location}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Support */}
            <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 text-center">
              <p className="text-slate-400 text-sm mb-2">Need help with your shipment?</p>
              <div className="flex flex-wrap gap-2 justify-center">
                <a href="tel:+233261404904" className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors">Call 0261404904</a>
                <a href="https://wa.me/233257664762" target="_blank" rel="noreferrer" className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition-colors">WhatsApp</a>
              </div>
            </div>
          </div>
        )}

        {/* Empty state */}
        {!shipment && !error && !loading && !searched && (
          <div className="text-center py-10">
            <div className="text-slate-600 text-sm space-y-2">
              <p>Enter a tracking number above to get started.</p>
              <p>Your tracking number was included in your confirmation email.</p>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2">
              {[
                { icon: Ship, label: "Sea Freight", ex: "SM024T…" },
                { icon: Plane, label: "Air Freight", ex: "AF0…" },
                { icon: Truck, label: "Domestic", ex: "DOM…" },
              ].map(t => (
                <div key={t.label} className="bg-slate-900 border border-slate-800 rounded-lg p-3 text-center">
                  <t.icon className="w-5 h-5 text-slate-500 mx-auto mb-1" />
                  <p className="text-white text-xs font-medium">{t.label}</p>
                  <p className="text-slate-500 text-[10px]">{t.ex}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
      </div>
    }>
      <TrackContent />
    </Suspense>
  );
}
