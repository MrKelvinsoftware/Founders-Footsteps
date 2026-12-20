"use client";

import { useEffect, useMemo, useState } from "react";
import { Ship, Plane, Truck, Package, MapPin, Flag } from "lucide-react";
import {
  timelineFor,
  progressIndex,
  STATUS_LABELS,
  type Shipment,
} from "@/lib/shipmentTypes";
import { GHANA_REGIONS, haversineKm, ROAD_FACTOR } from "@/lib/logistics/geo";
import { prefersReducedMotion } from "@/components/anim/motion";

type Props = { shipment: Shipment };

/** Quadratic Bézier point + tangent for path "M60,176 Q400,36 740,176". */
function arcPoint(t: number): { x: number; y: number } {
  const p0 = { x: 60, y: 176 };
  const p1 = { x: 400, y: 36 };
  const p2 = { x: 740, y: 176 };
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
  };
}

/** Match a free-text origin/destination to a Ghana region when possible. */
function matchRegion(text: string) {
  const hay = (text || "").toLowerCase();
  return GHANA_REGIONS.find(
    (r) => hay.includes(r.name.toLowerCase()) || hay.includes(r.capital.toLowerCase()),
  );
}

function parseEta(value: string): Date | null {
  if (!value) return null;
  const t = new Date(value);
  return Number.isNaN(t.getTime()) ? null : t;
}

function splitDiff(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    mins: Math.floor((s % 3600) / 60),
    secs: s % 60,
  };
}

/**
 * Animated trade-route visualisation.
 *
 * The route line draws itself up to the shipment's current milestone (this is
 * the "tracker" the customer sees move), a vehicle marker travels along it,
 * and — when an ETA date is known — a live countdown ticks down to delivery.
 *
 * Positions are derived from the shipment's real status history: every time
 * an admin posts an update, the line extends to that milestone. Nothing here
 * invents movement — with no updates, the marker stays where the last scan
 * left it.
 */
export default function TradeRouteMap({ shipment }: Props) {
  const reduced = prefersReducedMotion();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [reduced]);

  const steps = timelineFor(shipment.type);
  const idx = progressIndex(shipment.type, shipment.currentStatus);
  const cancelled = shipment.currentStatus === "cancelled";
  const fraction = cancelled || idx < 0 ? 0 : idx / Math.max(1, steps.length - 1);

  const marker = arcPoint(fraction);
  const markerPct = { left: `${(marker.x / 800) * 100}%`, top: `${(marker.y / 220) * 100}%` };

  const eta = useMemo(() => parseEta(shipment.estimatedDelivery), [shipment.estimatedDelivery]);
  const remaining = eta ? eta.getTime() - now : 0;
  const overdue = eta !== null && remaining <= 0 && shipment.currentStatus !== "delivered";
  const parts = splitDiff(Math.max(0, remaining));

  const roadKm = useMemo(() => {
    const a = matchRegion(shipment.origin);
    const b = matchRegion(shipment.destination);
    if (!a || !b || a.name === b.name) return null;
    return Math.round(haversineKm(a.coords, b.coords) * ROAD_FACTOR);
  }, [shipment.origin, shipment.destination]);

  const remainingKm = roadKm ? Math.max(0, Math.round(roadKm * (1 - fraction))) : null;

  const Icon =
    shipment.type === "sea" ? Ship : shipment.type === "air" ? Plane : shipment.type === "marketplace" ? Package : Truck;

  const nodeLabel = (i: number) => {
    if (i === 0) return "Origin";
    if (i === steps.length - 1) return "Destination";
    return STATUS_LABELS[steps[i]].replace("Confirmed", "").replace("Placed", "").trim();
  };

  return (
    <div className="border-b border-[#DCCBB5] bg-[#F5EBDD] px-5 pb-5 pt-4 sm:px-6">
      <div className="mb-1 flex items-center justify-between">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-[#A8794E]">
          Live route
        </p>
        <p className="text-xs font-semibold text-[#3B241A]/70">
          {shipment.origin} <span className="text-[#A8794E]">→</span> {shipment.destination}
        </p>
      </div>

      <div className="relative" role="img" aria-label={`Route from ${shipment.origin} to ${shipment.destination}. ${STATUS_LABELS[shipment.currentStatus]}, ${Math.round(fraction * 100)} percent of the journey complete.`}>
        <svg viewBox="0 0 800 220" className="h-auto w-full" aria-hidden="true">
          <defs>
            <linearGradient id="ff-route-done" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#A8794E" />
              <stop offset="100%" stopColor="#DCCBB5" />
            </linearGradient>
          </defs>

          {/* Remaining route */}
          <path d="M60,176 Q400,36 740,176" fill="none" stroke="#DCCBB5" strokeWidth="4" strokeLinecap="round" strokeDasharray="1 12" />
          {/* Completed route — drawn up to the current milestone */}
          <path
            d="M60,176 Q400,36 740,176"
            fill="none"
            stroke="url(#ff-route-done)"
            strokeWidth="5"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={100}
            strokeDashoffset={100 - fraction * 100}
            style={{ transition: reduced ? "none" : "stroke-dashoffset 1.2s cubic-bezier(.22,1,.36,1)" }}
          />

          {/* Milestone nodes */}
          {steps.map((step, i) => {
            const t = steps.length > 1 ? i / (steps.length - 1) : 0;
            const p = arcPoint(t);
            const reached = idx >= i && !cancelled;
            const current = idx === i && !cancelled;
            return (
              <g key={step}>
                {current && (
                  <circle cx={p.x} cy={p.y} r="16" fill="#A8794E" opacity="0.25">
                    {!reduced && <animate attributeName="r" values="10;20;10" dur="2s" repeatCount="indefinite" />}
                    {!reduced && <animate attributeName="opacity" values="0.35;0.05;0.35" dur="2s" repeatCount="indefinite" />}
                  </circle>
                )}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={current ? 9 : 6}
                  fill={reached ? "#3B241A" : "#FFFFFF"}
                  stroke={reached ? "#3B241A" : "#DCCBB5"}
                  strokeWidth="3"
                />
                <text
                  x={p.x}
                  y={p.y + (p.y > 150 ? 30 : -18)}
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight={current ? 800 : 600}
                  fill={reached ? "#3B241A" : "#A8917F"}
                >
                  {nodeLabel(i)}
                </text>
              </g>
            );
          })}

          {/* Origin / destination flags */}
          <circle cx="60" cy="176" r="5" fill="#3B241A" />
          <circle cx="740" cy="176" r="5" fill={shipment.currentStatus === "delivered" ? "#A8794E" : "#FFFFFF"} stroke="#3B241A" strokeWidth="3" />
        </svg>

        {/* Travelling marker */}
        <div
          className="absolute z-10 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#3B241A] text-[#F5EBDD] shadow-lg ring-4 ring-[#F5EBDD]"
          style={{
            ...markerPct,
            transition: reduced ? "none" : "left 1.2s cubic-bezier(.22,1,.36,1), top 1.2s cubic-bezier(.22,1,.36,1)",
          }}
          aria-hidden="true"
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>

      {/* Countdown / remaining */}
      <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[#3B241A]/70">
          <MapPin className="h-3.5 w-3.5 text-[#A8794E]" />
          <span>
            <strong className="text-[#3B241A]">{shipment.currentLocation}</strong>
            {remainingKm !== null && shipment.currentStatus !== "delivered" && (
              <> · ~{remainingKm.toLocaleString()} km to go</>
            )}
          </span>
        </div>

        {shipment.currentStatus === "delivered" ? (
          <span className="flex items-center gap-1.5 rounded-full bg-[#3B241A] px-3 py-1.5 text-xs font-bold text-[#F5EBDD]">
            <Flag className="h-3.5 w-3.5" /> Delivered
          </span>
        ) : cancelled ? (
          <span className="rounded-full bg-red-100 px-3 py-1.5 text-xs font-bold text-red-700">Cancelled</span>
        ) : eta ? (
          overdue ? (
            <span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-800">
              Due now — awaiting final scan
            </span>
          ) : (
            <div className="flex items-center gap-1.5" aria-label={`Estimated delivery in ${parts.days} days ${parts.hours} hours`}>
              <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-[#3B241A]/60">Arrives in</span>
              {[
                { v: parts.days, l: "days" },
                { v: parts.hours, l: "hrs" },
                { v: parts.mins, l: "min" },
                { v: parts.secs, l: "sec" },
              ].map((u) => (
                <span key={u.l} className="min-w-[52px] rounded-lg bg-[#3B241A] px-2 py-1.5 text-center text-[#F5EBDD]">
                  <span className="block font-mono text-sm font-black leading-none tabular-nums">
                    {String(u.v).padStart(2, "0")}
                  </span>
                  <span className="block text-[9px] uppercase tracking-wider text-[#DCCBB5]">{u.l}</span>
                </span>
              ))}
            </div>
          )
        ) : (
          <span className="text-xs text-[#3B241A]/60">ETA confirmed by operations once dispatched</span>
        )}
      </div>
    </div>
  );
}
