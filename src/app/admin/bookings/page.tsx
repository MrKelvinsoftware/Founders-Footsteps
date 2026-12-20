"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, Search, CheckCircle2, Clock, XCircle, Eye, Calendar,
  Home, Utensils, Scissors, Plane, CalendarCheck, ChevronRight, Truck, Wrench, Car, Palette, MapPin,
} from "lucide-react";
import { getSubmissions, updateSubmissionStatus, type Submission, type SubmissionStatus, type SubmissionType } from "@/lib/submissions";

const statusStyle: Record<SubmissionStatus, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  payment_review: "bg-orange-50 text-orange-700 border-orange-200",
  reviewed: "bg-blue-50 text-blue-700 border-blue-200",
  accepted: "bg-emerald-50 text-emerald-700 border-emerald-200",
  processing: "bg-cyan-50 text-cyan-700 border-cyan-200",
  completed: "bg-slate-100 text-slate-700 border-slate-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
  shipped: "bg-purple-50 text-purple-700 border-purple-200",
  at_pickup: "bg-yellow-50 text-yellow-700 border-yellow-200",
  out_for_delivery: "bg-orange-50 text-orange-700 border-orange-200",
  delivered: "bg-green-50 text-green-700 border-green-200",
  cancelled: "bg-red-100 text-red-700 border-red-300",
  refund_pending: "bg-yellow-50 text-yellow-700 border-yellow-200",
  refunded: "bg-slate-50 text-slate-500 border-slate-200",
};

const statusIcon: Record<SubmissionStatus, React.ReactNode> = {
  pending: <Clock className="w-3 h-3" />,
  payment_review: <Clock className="w-3 h-3" />,
  reviewed: <Eye className="w-3 h-3" />,
  accepted: <CheckCircle2 className="w-3 h-3" />,
  processing: <Clock className="w-3 h-3" />,
  completed: <CalendarCheck className="w-3 h-3" />,
  rejected: <XCircle className="w-3 h-3" />,
  shipped: <Truck className="w-3 h-3" />,
  at_pickup: <MapPin className="w-3 h-3" />,
  out_for_delivery: <Truck className="w-3 h-3" />,
  delivered: <CheckCircle2 className="w-3 h-3" />,
  cancelled: <XCircle className="w-3 h-3" />,
  refund_pending: <Clock className="w-3 h-3" />,
  refunded: <CheckCircle2 className="w-3 h-3" />,
};

const typeMeta: Record<SubmissionType, { label: string; icon: React.ComponentType<{ className?: string }>; color: string; accent: string }> = {
  construction: { label: "Construction", icon: Home, color: "#64748b", accent: "bg-slate-100 text-slate-700" },
  event: { label: "Catering & Events", icon: Utensils, color: "#d97706", accent: "bg-amber-50 text-amber-700" },
  salon: { label: "Salon & Beauty", icon: Scissors, color: "#c026d3", accent: "bg-pink-50 text-pink-700" },
  travel: { label: "Travel & Trips", icon: Plane, color: "#0891b2", accent: "bg-cyan-50 text-cyan-700" },
  logistics: { label: "Logistics", icon: Truck, color: "#059669", accent: "bg-emerald-50 text-emerald-700" },
  "tech-repair": { label: "Tech Repairs", icon: Wrench, color: "#7c3aed", accent: "bg-violet-50 text-violet-700" },
  "car-rental": { label: "Car Rental", icon: Car, color: "#2563eb", accent: "bg-blue-50 text-blue-700" },
  marketplace: { label: "Marketplace", icon: Calendar, color: "#059669", accent: "bg-emerald-50 text-emerald-700" },
  "graphic-design": { label: "Graphic Design", icon: Palette, color: "#f97316", accent: "bg-orange-50 text-orange-700" },
};

/**
 * Every type this page can filter by.
 *
 * The sidebar deep-links here with `?type=` (e.g. "Vehicle Inquiries" →
 * /admin/bookings?type=car-rental). That parameter used to be ignored — the
 * filter stayed on "all" — so construction bookings appeared inside the
 * Vehicle Inquiries view. It is now read on mount and validated against this
 * list so an unknown value can never silently show everything.
 */
const FILTER_TYPES = [
  "all", "construction", "event", "salon", "travel",
  "logistics", "tech-repair", "car-rental", "graphic-design",
] as const;

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<"all" | SubmissionType>("all");
  const [filterStatus, setFilterStatus] = useState<"all" | SubmissionStatus>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Submission | null>(null);

  const load = async () => {
    setLoading(true);
    const all = await getSubmissions();
    setBookings(all.filter((s) => s.type !== "marketplace"));
    setLoading(false);
  };

  // Apply the deep-linked type filter from the sidebar.
  // Read in an effect (not useSearchParams) so no Suspense boundary is needed.
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("type");
    if (t && (FILTER_TYPES as readonly string[]).includes(t)) {
      setFilterType(t as "all" | SubmissionType);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, []);

  const counts = useMemo(() => ({
    all: bookings.length,
    construction: bookings.filter((b) => b.type === "construction").length,
    event: bookings.filter((b) => b.type === "event").length,
    salon: bookings.filter((b) => b.type === "salon").length,
    travel: bookings.filter((b) => b.type === "travel").length,
    logistics: bookings.filter((b) => b.type === "logistics").length,
    "tech-repair": bookings.filter((b) => b.type === "tech-repair").length,
    "car-rental": bookings.filter((b) => b.type === "car-rental").length,
    "graphic-design": bookings.filter((b) => b.type === "graphic-design").length,
  }), [bookings]);

  const setStatus = async (id: string, status: SubmissionStatus) => {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
    if (selected?.id === id) setSelected({ ...selected, status });
    await updateSubmissionStatus(id, status);
  };

  const filtered = bookings.filter((b) => {
    if (filterType !== "all" && b.type !== filterType) return false;
    if (filterStatus !== "all" && b.status !== filterStatus) return false;
    if (query && !JSON.stringify(b).toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-[#eaeef5]">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="p-2 hover:bg-slate-100 rounded-lg"><ArrowLeft className="w-5 h-5 text-slate-600" /></Link>
            <div>
              <p className="text-[11px] uppercase tracking-widest text-slate-500">Service lines</p>
              <h1 className="font-display text-2xl text-slate-900">Bookings & Requests</h1>
            </div>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search bookings…" className="pl-9 pr-3 py-2 rounded-lg bg-slate-100 border border-transparent focus:bg-white focus:border-slate-200 text-sm w-64" />
          </div>
        </div>
      </header>

      <main className="p-6 lg:p-8">
        {/* Type filter */}
        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3 mb-6">
          {FILTER_TYPES.map((t) => {
            const meta = t === "all" ? null : typeMeta[t];
            const Icon = meta?.icon;
            const active = filterType === t;
            return (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`p-3 rounded-xl border text-center transition-all min-w-0 ${active ? "bg-[#3B241A] text-[#F5EBDD] border-[#3B241A] shadow-md" : "bg-white border-slate-200 hover:border-[#A8794E] hover:shadow-sm"}`}
              >
                <div className="flex items-center justify-center gap-1.5 mb-1">
                  {Icon ? (
                    <span style={!active && meta ? { color: meta.color } : undefined}><Icon className="w-4 h-4 shrink-0" /></span>
                  ) : <Calendar className="w-4 h-4 shrink-0" />}
                  <span className={`text-xl font-black tabular-nums leading-none ${active ? "" : "text-slate-900"}`}>{t === "all" ? counts.all : counts[t as keyof typeof counts]}</span>
                </div>
                <p className={`text-[11px] font-semibold leading-tight truncate ${active ? "" : "text-slate-600"}`}>{t === "all" ? "All" : meta?.label}</p>
              </button>
            );
          })}
        </div>

        {/* Status filter */}
        <div className="flex gap-2 mb-6 overflow-x-auto">
          {(["all", "pending", "reviewed", "accepted", "completed"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium capitalize whitespace-nowrap ${filterStatus === s ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-700"}`}
            >
              {s}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200/70 py-20 text-center">
            <p className="text-slate-500">Loading bookings…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 py-20 text-center">
            <CalendarCheck className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="font-display text-2xl text-slate-900">No bookings yet</p>
            <p className="text-slate-500 mt-2 max-w-md mx-auto">When a customer submits a request from Construction, Events, Salon, Travel, Logistics, Tech Repairs or Car Rental, it lands here instantly with full details.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filtered.map((b) => {
              const meta = typeMeta[b.type];
              const Icon = meta.icon;
              return (
                <button
                  key={b.id}
                  onClick={() => setSelected(b)}
                  className="text-left bg-white rounded-2xl border border-slate-200/70 p-5 hover:shadow-lg hover:-translate-y-0.5 transition-all group"
                >
                  {/* Header: type badge + booking ID */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center" style={{ background: `${meta.color}18`, color: meta.color }}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-widest font-semibold" style={{ color: meta.color }}>{meta.label}</p>
                        <p className="text-xs font-mono text-slate-500 truncate">#{b.id.slice(0, 10)}</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300 shrink-0 group-hover:text-slate-600 transition" />
                  </div>

                  {/* Summary — truncated so it never bleeds into the customer block */}
                  <p className="text-sm font-semibold text-slate-900 line-clamp-2 mb-3 leading-snug">{b.summary || "Service request"}</p>

                  {/* Customer + date on separate rows, never overlapping */}
                  <div className="space-y-1.5 text-xs text-slate-600 mb-3">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-900 truncate mr-2">{b.customer?.firstName} {b.customer?.lastName}</span>
                      <span className="shrink-0 text-slate-500">{new Date(b.createdAt).toLocaleDateString()}</span>
                    </div>
                    {b.customer?.phone && <p className="text-slate-500 truncate">{b.customer.phone}</p>}
                  </div>

                  {/* Status + total on a ruled footer */}
                  <div className="flex items-center justify-between pt-2.5 border-t border-slate-100">
                    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${statusStyle[b.status]}`}>
                      {statusIcon[b.status]} {b.status}
                    </span>
                    {b.total ? <span className="font-display text-base text-slate-900">GH₵{b.total.toLocaleString()}</span> : <span className="text-[11px] text-slate-400">Estimate pending</span>}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>

      {selected && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl print:max-h-none print:shadow-none print:rounded-none" onClick={(e) => e.stopPropagation()}>
            {/* ── Print-friendly header ──────────────────────────────────── */}
            <div className="p-6 border-b border-slate-100">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center print:border print:border-slate-300" style={{ background: `${typeMeta[selected.type].color}18`, color: typeMeta[selected.type].color }}>
                    {(() => { const I = typeMeta[selected.type].icon; return <I className="w-5 h-5" />; })()}
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-widest font-semibold" style={{ color: typeMeta[selected.type].color }}>{typeMeta[selected.type].label}</p>
                    <p className="text-[10px] uppercase tracking-widest text-slate-400 mt-0.5">Booking ID</p>
                    <p className="font-mono text-lg font-bold text-slate-900 select-all leading-tight">#{selected.id.slice(0, 12)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 print:hidden">
                  <button onClick={() => window.print()} title="Print this booking" className="p-2 hover:bg-slate-100 rounded-lg text-slate-500"><svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v8H6z" /></svg></button>
                  <button onClick={() => setSelected(null)} className="p-2 hover:bg-slate-100 rounded-lg"><XCircle className="w-5 h-5 text-slate-400" /></button>
                </div>
              </div>
            </div>

            {/* ── Customer info (clean grid, never overlapping) ────────── */}
            <div className="px-6 pt-5 pb-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm border-b border-slate-100">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-400 mb-0.5">Customer</p>
                <p className="font-semibold text-slate-900">{selected.customer?.firstName} {selected.customer?.lastName}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-400 mb-0.5">Phone</p>
                <p className="font-semibold text-slate-900">{selected.customer?.phone || "—"}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-400 mb-0.5">Email</p>
                <p className="font-semibold text-slate-900 break-all">{selected.customer?.email || "—"}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-400 mb-0.5">Received</p>
                <p className="font-semibold text-slate-900">{new Date(selected.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
              </div>
            </div>

            {/* ── Request details (clean table, not a raw dump) ────────── */}
            <div className="px-6 py-5">
              <p className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold mb-3">Request details</p>
              <table className="w-full text-sm">
                <tbody>
                  {Object.entries(selected.payload).map(([k, v]) => {
                    if (v === "" || v === null || v === undefined) return null;
                    if (k.startsWith("_") || ["trackingNumber","paymentRef","source","reference"].includes(k)) return null;
                    const formatVal = (item: unknown): string => {
                      if (item === null || item === undefined) return "";
                      if (typeof item === "object") {
                        const obj = item as Record<string, unknown>;
                        if (obj.label) return `${obj.label}${obj.price ? ` (GH₵${obj.price})` : ""}`;
                        if (obj.name) return `${obj.name}${obj.price ? ` (GH₵${obj.price})` : ""}`;
                        return Object.entries(obj).map(([subK, subV]) => `${subK}: ${subV}`).join("; ");
                      }
                      return String(item);
                    };
                    const val = Array.isArray(v) ? v.map(formatVal).join(", ") : formatVal(v);
                    if (!val) return null;
                    return (
                      <tr key={k} className="border-b border-slate-50 last:border-0">
                        <td className="py-2 pr-4 text-slate-500 capitalize align-top whitespace-nowrap">{k.replace(/([A-Z])/g, " $1").replace(/_/g, " ").trim()}</td>
                        <td className="py-2 font-medium text-slate-900 text-right">{val}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* ── Total ───────────────────────────────────────────────── */}
            {selected.total ? (
              <div className="mx-6 mb-5 flex items-center justify-between p-4 rounded-xl bg-[#3B241A] text-[#F5EBDD]">
                <span className="text-sm font-semibold">Estimated total</span>
                <span className="font-display text-2xl font-black">GH₵{selected.total.toLocaleString()}</span>
              </div>
            ) : null}

            {/* ── Status update (print-hidden) ────────────────────────── */}
            <div className="px-6 pb-6 print:hidden">
              <p className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold mb-2">Update status</p>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {(["pending", "reviewed", "accepted", "completed", "rejected"] as SubmissionStatus[]).map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatus(selected.id, st)}
                    className={`text-xs py-2 rounded-lg border capitalize transition-all ${selected.status === st ? statusStyle[st] + " ring-2 ring-offset-1 ring-slate-300" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"}`}
                  >
                    {st.replace(/_/g, " ")}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
