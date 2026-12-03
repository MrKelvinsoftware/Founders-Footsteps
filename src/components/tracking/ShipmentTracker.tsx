"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search, MapPin, Calendar, Clock, CheckCircle, Truck, Ship, Plane,
  Package, AlertCircle, RefreshCw, Copy, Check, ArrowRight, Box,
} from "lucide-react";
import TradeRouteMap from "./TradeRouteMap";
import {
  timelineFor,
  progressPercent,
  progressIndex,
  STATUS_LABELS,
  type Shipment,
  type ShipmentStatus,
} from "@/lib/shipmentTypes";

type Props = {
  /** Auto-search on mount, e.g. from /track?tracking=… */
  initialTracking?: string;
  /** "page" = standalone route, "inline" = embedded in the logistics page. */
  variant?: "page" | "inline";
};

const STATUS_META: Record<ShipmentStatus, { color: string; bg: string }> = {
  order_placed: { color: "#64748b", bg: "#f1f5f9" },
  payment_confirmed: { color: "#0891b2", bg: "#e0f2fe" },
  processing: { color: "#7c3aed", bg: "#f5f3ff" },
  dispatched: { color: "#2563eb", bg: "#eff6ff" },
  in_transit: { color: "#d97706", bg: "#fffbeb" },
  arrived_port: { color: "#0891b2", bg: "#ecfeff" },
  clearing_customs: { color: "#d97706", bg: "#fff7ed" },
  out_for_delivery: { color: "#f97316", bg: "#fff7ed" },
  at_pickup_point: { color: "#059669", bg: "#ecfdf5" },
  delivered: { color: "#059669", bg: "#f0fdf4" },
  cancelled: { color: "#dc2626", bg: "#fef2f2" },
};

const TYPE_META = {
  sea: { label: "Sea Freight", icon: Ship, hint: "SM0DDMMYY·····" },
  air: { label: "Air Freight", icon: Plane, hint: "AF0DDMMYY·····" },
  domestic: { label: "Domestic Delivery", icon: Truck, hint: "DOMDDMMYY·····" },
  marketplace: { label: "Marketplace Order", icon: Package, hint: "MKTDDMMYY·····" },
} as const;

function stepIcon(status: ShipmentStatus) {
  switch (status) {
    case "delivered": return <CheckCircle className="w-4 h-4" />;
    case "cancelled": return <AlertCircle className="w-4 h-4" />;
    case "dispatched":
    case "in_transit":
    case "out_for_delivery": return <Truck className="w-4 h-4" />;
    case "arrived_port": return <Ship className="w-4 h-4" />;
    case "clearing_customs": return <Clock className="w-4 h-4" />;
    case "at_pickup_point": return <MapPin className="w-4 h-4" />;
    case "processing": return <RefreshCw className="w-4 h-4" />;
    default: return <Box className="w-4 h-4" />;
  }
}

const fmtDate = (d: string) => {
  const t = new Date(d);
  return Number.isNaN(t.getTime())
    ? d
    : t.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};
const fmtDateTime = (d: string) => {
  const t = new Date(d);
  return Number.isNaN(t.getTime())
    ? d
    : t.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
};

/**
 * Shared shipment tracker.
 *
 * One implementation used by both /track and the Logistics page's Track tab —
 * they previously duplicated the logic and could disagree about statuses.
 *
 * The timeline is MODE-AWARE (see timelineFor): a domestic delivery no longer
 * shows "Arrived at Port"/"Clearing Customs" milestones it will never reach,
 * and progress is a real percentage of the steps that apply to that shipment.
 */
export default function ShipmentTracker({ initialTracking = "", variant = "page" }: Props) {
  const [trackingInput, setTrackingInput] = useState(initialTracking);
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const search = async (raw?: string) => {
    const q = (raw ?? trackingInput).trim().toUpperCase();
    if (!q) {
      setError("Enter a tracking number to continue.");
      setShipment(null);
      return;
    }
    setLoading(true);
    setError("");
    setShipment(null);
    try {
      const res = await fetch(`/api/shipments?tracking=${encodeURIComponent(q)}`, { cache: "no-store" });
      const d = (await res.json()) as { ok: boolean; data?: Shipment; error?: string };
      if (d.ok && d.data) setShipment(d.data);
      else setError(d.error || "No shipment matches that tracking number.");
    } catch {
      setError("We couldn't reach the tracking service. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialTracking) void search(initialTracking);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTracking]);

  const copy = async () => {
    if (!shipment) return;
    try {
      await navigator.clipboard.writeText(shipment.trackingNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable — the number is visible anyway */
    }
  };

  const steps = shipment ? timelineFor(shipment.type) : [];
  const pct = shipment ? progressPercent(shipment.type, shipment.currentStatus) : 0;
  const idx = shipment ? progressIndex(shipment.type, shipment.currentStatus) : -1;
  const meta = shipment ? TYPE_META[shipment.type] : null;
  const TypeIcon = meta?.icon ?? Truck;
  const conf = shipment ? STATUS_META[shipment.currentStatus] : null;
  const isTerminal = shipment?.currentStatus === "delivered" || shipment?.currentStatus === "cancelled";

  const shell = variant === "page" ? "max-w-3xl" : "max-w-2xl";

  return (
    <div className={shell}>
      {/* ── Search ─────────────────────────────────────────────────────── */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void search();
        }}
        className="mb-6"
        role="search"
      >
        <label htmlFor="ff-tracking" className="mb-2 block text-xs font-semibold uppercase tracking-widest text-[#A8794E]">
          Tracking number
        </label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3B241A]/40" />
            <input
              id="ff-tracking"
              value={trackingInput}
              onChange={(e) => setTrackingInput(e.target.value.toUpperCase())}
              placeholder="e.g. AF010126X7Q2M"
              autoComplete="off"
              spellCheck={false}
              className="w-full rounded-xl border border-[#DCCBB5] bg-white py-3.5 pl-11 pr-4 font-mono text-sm uppercase tracking-wider text-[#3B241A] placeholder:normal-case placeholder:tracking-normal placeholder:text-[#3B241A]/40 focus:border-[#A8794E] focus:outline-none focus:ring-2 focus:ring-[#A8794E]/25"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 rounded-xl bg-[#3B241A] px-6 py-3.5 text-sm font-bold text-[#F5EBDD] transition-all hover:bg-[#A8794E] disabled:opacity-60 active:scale-[0.98]"
          >
            {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Track
          </button>
        </div>
        <p className="mt-2 text-xs text-[#3B241A]/55">
          Air <code className="rounded bg-[#F5EBDD] px-1">AF0…</code> · Sea{" "}
          <code className="rounded bg-[#F5EBDD] px-1">SM0…</code> · Domestic{" "}
          <code className="rounded bg-[#F5EBDD] px-1">DOM…</code> · Marketplace{" "}
          <code className="rounded bg-[#F5EBDD] px-1">MKT…</code> — it was emailed to you when the
          booking was confirmed.
        </p>
      </form>

      {/* ── States ─────────────────────────────────────────────────────── */}
      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-[#DCCBB5] bg-white p-5 text-sm text-[#3B241A]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#A8794E]" />
          <div>
            <p className="font-semibold">{error}</p>
            <p className="mt-1 text-[#3B241A]/65">
              Check the number from your confirmation email, or{" "}
              <Link href="/contact" className="font-semibold text-[#A8794E] underline">
                contact us
              </Link>{" "}
              and we&apos;ll look it up for you.
            </p>
          </div>
        </div>
      )}

      {loading && (
        <div className="flex items-center gap-3 rounded-2xl border border-[#DCCBB5] bg-white p-5 text-sm text-[#3B241A]/70">
          <RefreshCw className="h-4 w-4 animate-spin text-[#A8794E]" /> Looking up your shipment…
        </div>
      )}

      {/* ── Result ─────────────────────────────────────────────────────── */}
      {shipment && conf && meta && (
        <div className="overflow-hidden rounded-3xl border border-[#DCCBB5] bg-white shadow-[0_24px_60px_-30px_rgba(59,36,26,0.45)]">
          {/* Header */}
          <div className="bg-[#3B241A] px-6 py-5 text-[#F5EBDD]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#DCCBB5]">
                  <TypeIcon className="h-3.5 w-3.5" /> {meta.label}
                  {shipment.serviceLabel && (
                    <span className="rounded-full bg-[#F5EBDD]/15 px-2 py-0.5 normal-case tracking-normal">
                      {shipment.serviceLabel}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 font-mono text-lg font-bold tracking-wider sm:text-xl">
                  {shipment.trackingNumber}
                </p>
              </div>
              <button
                onClick={copy}
                className="flex items-center gap-1.5 rounded-lg bg-[#F5EBDD]/12 px-3 py-1.5 text-xs font-semibold text-[#F5EBDD] transition-colors hover:bg-[#F5EBDD]/22"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>

            {/* Progress */}
            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#DCCBB5]">
                <span>{STATUS_LABELS[shipment.currentStatus]}</span>
                <span>{isTerminal ? (shipment.currentStatus === "delivered" ? "Complete" : "Stopped") : `${pct}%`}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[#F5EBDD]/18">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#A8794E] to-[#DCCBB5] transition-[width] duration-700 ease-out"
                  style={{ width: `${Math.max(pct, shipment.currentStatus === "order_placed" ? 4 : 0)}%` }}
                />
              </div>
            </div>
          </div>

          <TradeRouteMap shipment={shipment} />

          {/* Facts */}
          <div className="grid grid-cols-2 gap-px bg-[#DCCBB5] sm:grid-cols-4">
            {[
              { icon: MapPin, label: "From", value: shipment.origin },
              { icon: MapPin, label: "To", value: shipment.destination },
              ...(shipment.loadingDate
                ? [{ icon: Calendar, label: "Loaded", value: fmtDate(shipment.loadingDate) }]
                : []),
              ...(shipment.estimatedDelivery
                ? [{ icon: Calendar, label: "Est. delivery", value: fmtDate(shipment.estimatedDelivery) }]
                : [{ icon: Clock, label: "Updated", value: fmtDate(shipment.updatedAt) }]),
            ].map((f, i) => (
              <div key={i} className="bg-white px-4 py-3.5">
                <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#3B241A]/50">
                  <f.icon className="h-3 w-3" /> {f.label}
                </p>
                <p className="mt-1 truncate text-sm font-semibold text-[#3B241A]" title={f.value}>
                  {f.value || "—"}
                </p>
              </div>
            ))}
          </div>

          {/* Current position */}
          <div className="border-b border-[#DCCBB5] bg-[#F5EBDD] px-6 py-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#3B241A]/55">
              Current location
            </p>
            <p className="mt-0.5 font-semibold text-[#3B241A]">{shipment.currentLocation}</p>
            <p className="mt-0.5 text-xs text-[#3B241A]/60">Last updated {fmtDateTime(shipment.updatedAt)}</p>
          </div>

          {/* Timeline — only milestones this mode of transport actually visits */}
          <div className="px-6 py-6">
            <p className="mb-4 text-[10px] font-semibold uppercase tracking-widest text-[#A8794E]">
              Journey · {steps.length} milestones
            </p>
            <ol className="relative space-y-0">
              {steps.map((step, i) => {
                const reached = idx >= i;
                const current = idx === i;
                const meta2 = STATUS_META[step];
                return (
                  <li key={step} className="relative flex gap-4 pb-5 last:pb-0">
                    {i < steps.length - 1 && (
                      <span
                        aria-hidden
                        className={`absolute left-[15px] top-8 h-[calc(100%-16px)] w-0.5 ${
                          idx > i ? "bg-[#A8794E]" : "bg-[#DCCBB5]"
                        }`}
                      />
                    )}
                    <span
                      className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 ${
                        reached ? "border-[#A8794E] bg-[#A8794E] text-[#F5EBDD]" : "border-[#DCCBB5] bg-white text-[#3B241A]/35"
                      } ${current ? "ring-4 ring-[#A8794E]/22" : ""}`}
                    >
                      {stepIcon(step)}
                    </span>
                    <div className="min-w-0 pt-1">
                      <p className={`text-sm font-semibold ${reached ? "text-[#3B241A]" : "text-[#3B241A]/45"}`}>
                        {STATUS_LABELS[step]}
                      </p>
                      {current && (
                        <p className="mt-0.5 text-xs text-[#A8794E]">
                          {shipment.currentLocation} · {fmtDateTime(shipment.updatedAt)}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Event history (newest first) */}
          {shipment.events.length > 0 && (
            <div className="border-t border-[#DCCBB5] bg-white px-6 py-5">
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-[#A8794E]">
                History
              </p>
              <ul className="space-y-3">
                {[...shipment.events].reverse().map((ev, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#A8794E]" />
                    <div className="min-w-0">
                      <p className="text-sm text-[#3B241A]">{ev.description}</p>
                      <p className="text-xs text-[#3B241A]/55">
                        {STATUS_LABELS[ev.status]} · {ev.location} · {fmtDateTime(ev.timestamp)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Footer actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCCBB5] bg-[#F5EBDD] px-6 py-4">
            <p className="text-xs text-[#3B241A]/65">
              Questions about this shipment?{" "}
              <Link href="/contact" className="font-semibold text-[#A8794E] underline">
                Talk to logistics
              </Link>
            </p>
            <Link
              href="/services/logistics"
              className="flex items-center gap-1.5 text-xs font-bold text-[#3B241A] hover:text-[#A8794E]"
            >
              Book another shipment <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
