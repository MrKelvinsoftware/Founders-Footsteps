"use client";

import { Suspense, useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useAuth } from "@/components/AuthProvider";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ShoppingCart, Calendar, Mail, Package, MapPin, Plane, Tag, Users,
  FileText, TrendingUp, DollarSign, Bell, Search, ArrowRight,
  Eye, EyeOff, RefreshCw, PenSquare, Activity, AlertCircle,
  CheckCircle2, Clock, Building2, Ship, Receipt, Car, Wrench,
  Scissors, Utensils, Truck, Home, Zap, ChevronRight, BarChart2,
} from "lucide-react";
import { getSubmissions, type Submission } from "@/lib/submissions";
import { normalizeBranding } from "@/lib/branding";

// ── Service metadata ──────────────────────────────────────────────────────
const SVC: Record<string, { name: string; icon: typeof Home; color: string; bg: string }> = {
  construction:  { name: "Construction",    icon: Home,         color: "#64748b", bg: "#f1f5f9" },
  "car-rental":  { name: "Car Services",    icon: Car,          color: "#2563eb", bg: "#eff6ff" },
  event:         { name: "Events",          icon: Utensils,     color: "#d97706", bg: "#fffbeb" },
  travel:        { name: "Travel",          icon: Plane,        color: "#0891b2", bg: "#ecfeff" },
  salon:         { name: "Salon",           icon: Scissors,     color: "#c026d3", bg: "#fdf4ff" },
  logistics:     { name: "Logistics",       icon: Truck,        color: "#059669", bg: "#f0fdf4" },
  "tech-repair": { name: "TechFix",         icon: Wrench,       color: "#7c3aed", bg: "#f5f3ff" },
  marketplace:   { name: "Marketplace",     icon: ShoppingCart, color: "#ef4444", bg: "#fef2f2" },
  "graphic-design": { name: "Design",       icon: PenSquare,    color: "#f97316", bg: "#fff7ed" },
};

// ── Intelligence engine — analyses submissions in real time ───────────────
// `nowMs` is passed in by the caller (taken from `lastRefresh`, which the
// 30s polling loop updates) instead of calling Date.now() inside the memo.
// A useMemo must be pure — reading the wall clock made this value stale, so
// the "last 24h / 7 days" windows never advanced between refreshes.
function useIntelligence(submissions: Submission[], nowMs: number) {
  return useMemo(() => {
    if (!submissions.length) return null;

    const now = nowMs;
    const today = submissions.filter(s => now - new Date(s.createdAt).getTime() < 86_400_000);
    const week  = submissions.filter(s => now - new Date(s.createdAt).getTime() < 7 * 86_400_000);
    const pending = submissions.filter(s => s.status === "pending");
    const orders = submissions.filter(s => s.type === "marketplace");
    const bookings = submissions.filter(s => s.type !== "marketplace");
    const revenue = submissions.reduce((s, x) => s + (x.total || 0), 0);
    const weekRevenue = week.reduce((s, x) => s + (x.total || 0), 0);

    // Top service by count
    const svcCount: Record<string, number> = {};
    submissions.forEach(s => { svcCount[s.type] = (svcCount[s.type] || 0) + 1; });
    const topService = Object.entries(svcCount).sort((a,b) => b[1]-a[1])[0];

    // AI insights — generated from real patterns
    const insights: { type: "alert" | "info" | "tip"; message: string }[] = [];

    if (pending.length > 5) insights.push({ type: "alert", message: `${pending.length} requests are waiting for your response. Reply within 2 hours to keep customers happy.` });
    if (today.length > 0) insights.push({ type: "info", message: `${today.length} new request${today.length > 1 ? "s" : ""} received today.` });
    if (topService) insights.push({ type: "tip", message: `${SVC[topService[0]]?.name || topService[0]} is your busiest service with ${topService[1]} requests. Consider expanding capacity.` });

    const uniqCustomers = new Set(submissions.map(s => s.customer?.email).filter(Boolean)).size;

    return { today: today.length, week: week.length, pending: pending.length, orders: orders.length, bookings: bookings.length, revenue, weekRevenue, uniqCustomers, topService, insights, svcCount };
  }, [submissions, nowMs]);
}

// ── Brand logo — loads from branding API, same logic as Navigation ────────
function BrandLogo() {
  const [b, setB] = useState<{ logo?: string; logoMark?: string; brandName?: string; brandColor?: string } | null>(null);
  useEffect(() => {
    try { const c = localStorage.getItem("ff_branding"); if (c) setB(normalizeBranding(JSON.parse(c))); } catch { /* ignore */ }
    fetch("/api/admin/branding").then(r => r.json()).then(d => { if (d.ok && d.data) setB(normalizeBranding(d.data)); }).catch(() => {});
  }, []);
  if (b?.logo) return <img src={b.logo} alt={b.brandName || "Founders & Footsteps"} className="h-12 object-contain mx-auto" />;
  if (b?.logoMark) return <img src={b.logoMark} alt="" className="w-14 h-14 rounded-xl object-cover mx-auto" />;
  return (
    <div className="w-14 h-14 rounded-xl flex items-center justify-center mx-auto font-bold text-2xl text-white" style={{ backgroundColor: b?.brandColor || "#2563eb" }}>
      {(b?.brandName || "F").charAt(0).toUpperCase()}
    </div>
  );
}

// ── Login portal ──────────────────────────────────────────────────────────
function LoginPortal() {
  const { login, logout } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(""); setLoading(true);
    try {
      const user = await login(email, password);
      if (user.role !== "admin") { await logout(); throw new Error("This account does not have admin access."); }
      const next = searchParams.get("next") ?? "/admin";
      router.replace(next);
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Invalid credentials.");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
      {/* Background grid */}
      <div className="absolute inset-0 opacity-[0.03]" style={{backgroundImage:"linear-gradient(rgba(255,255,255,.3) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.3) 1px,transparent 1px)",backgroundSize:"40px 40px"}} />

      <div className="relative w-full max-w-md">
        {/* Logo — loads from branding API */}
        <div className="text-center mb-8">
          <BrandLogo />
          <h1 className="text-white text-2xl font-bold mt-4">Control Room</h1>
          <p className="text-slate-500 text-sm mt-1">Founders &amp; Footsteps</p>
        </div>

        {/* Card */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-7 backdrop-blur-sm">
          {err && (
            <div className="mb-5 flex items-center gap-2 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" /> {err}
            </div>
          )}
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="block text-xs text-slate-400 uppercase tracking-widest mb-1.5">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
                className="w-full px-4 py-3 rounded-xl bg-white/8 border border-white/10 text-white placeholder:text-slate-600 focus:outline-none focus:border-blue-500/60 text-sm"
                placeholder="admin@foundersfootsteps.com" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 uppercase tracking-widest mb-1.5">Password</label>
              <div className="relative">
                <input type={show ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} required
                  className="w-full px-4 py-3 pr-12 rounded-xl bg-white/8 border border-white/10 text-white placeholder:text-slate-600 focus:outline-none focus:border-blue-500/60 text-sm"
                  placeholder="••••••••" />
                <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                  {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60 mt-2">
              {loading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Signing in…</> : <>Enter Control Room <ArrowRight className="w-4 h-4" /></>}
            </button>
          </form>
          <div className="mt-5 text-center">
            <Link href="/auth/forgot-password" className="text-xs text-slate-500 hover:text-slate-300 transition-colors">
              Forgot your password?
            </Link>
          </div>
        </div>
        <p className="text-center text-slate-600 text-xs mt-5">
          <Link href="/" className="hover:text-slate-400 transition-colors">← Back to public site</Link>
        </p>
      </div>
    </div>
  );
}

// ── Metric card ───────────────────────────────────────────────────────────
function MetricCard({ label, value, sub, icon: Icon, color }: {
  label: string; value: string | number; sub?: string;
  icon: typeof ShoppingCart; color: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 hover:shadow-md transition-all group">
      <div className="flex items-start justify-between mb-4">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${color}12` }}>
          <Icon className="w-5 h-5" style={{ color }} />
        </div>
      </div>
      <p className="font-display text-3xl text-slate-900 leading-none mb-1">{value}</p>
      <p className="text-xs uppercase tracking-widest text-slate-500 mt-2">{label}</p>
      {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
    </div>
  );
}

// ── Dashboard ─────────────────────────────────────────────────────────────
function Dashboard({ user }: { user: { firstName: string; lastName: string; email: string } }) {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const all = await getSubmissions();
      setSubmissions(all);
    } finally {
      setLoading(false);
      setLastRefresh(new Date());
    }
  }, []);

  useEffect(() => { load(); const id = setInterval(load, 30000); return () => clearInterval(id); }, [load]);

  const intel = useIntelligence(submissions, lastRefresh.getTime());
  const recent = [...submissions].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8);

  // Service performance from real data
  const svcPerf = useMemo(() => {
    return Object.entries(SVC).map(([key, meta]) => {
      const items = submissions.filter(s => s.type === key);
      const revenue = items.reduce((s, x) => s + (x.total || 0), 0);
      return { key, meta, count: items.length, revenue };
    }).filter(s => s.count > 0).sort((a, b) => b.revenue - a.revenue);
  }, [submissions]);

  const maxRevenue = Math.max(1, ...svcPerf.map(s => s.revenue));

  const statusColor: Record<string, string> = {
    pending: "bg-amber-100 text-amber-700",
    reviewed: "bg-blue-100 text-blue-700",
    accepted: "bg-emerald-100 text-emerald-700",
    completed: "bg-slate-100 text-slate-600",
    delivered: "bg-emerald-100 text-emerald-700",
    shipped: "bg-purple-100 text-purple-700",
    cancelled: "bg-red-100 text-red-700",
    rejected: "bg-red-100 text-red-700",
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      {/* Top bar */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center gap-4 sticky top-0 z-30">
        <div className="relative flex-1 max-w-sm hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input placeholder="Search orders, customers…" className="w-full pl-9 pr-4 py-2 rounded-lg bg-slate-100 border border-transparent focus:bg-white focus:border-slate-200 focus:outline-none text-sm" />
        </div>
        <div className="flex-1 md:hidden" />
        <div className="flex items-center gap-2">
          <button onClick={load} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500" title="Refresh">
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <span className="text-xs text-slate-400 hidden sm:block">
            Updated {lastRefresh.toLocaleTimeString()}
          </span>
          <div className="flex items-center gap-2 pl-3 border-l border-slate-200">
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-sm">
              {user.firstName?.charAt(0)}
            </div>
            <div className="hidden md:block">
              <p className="text-sm font-semibold text-slate-900 leading-none">{user.firstName} {user.lastName}</p>
              <p className="text-[10px] text-slate-400">Administrator</p>
            </div>
          </div>
        </div>
      </header>

      <main className="p-6 lg:p-8 space-y-8 overflow-auto">
        {/* Welcome */}
        <div>
          <h1 className="font-display text-3xl text-slate-900">
            Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"}, {user.firstName}.
          </h1>
          <p className="text-slate-500 mt-1">
            {intel
              ? `${intel.today} new request${intel.today !== 1 ? "s" : ""} today · ${intel.pending} pending review`
              : "Loading your dashboard…"}
          </p>
        </div>

        {/* AI Intelligence Insights */}
        {intel && intel.insights.length > 0 && (
          <div className="space-y-2">
            {intel.insights.map((insight, i) => (
              <div key={i} className={`flex items-start gap-3 px-4 py-3 rounded-xl text-sm ${
                insight.type === "alert" ? "bg-amber-50 border border-amber-200 text-amber-800"
                : insight.type === "tip" ? "bg-blue-50 border border-blue-100 text-blue-800"
                : "bg-emerald-50 border border-emerald-100 text-emerald-800"
              }`}>
                {insight.type === "alert" ? <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  : insight.type === "tip" ? <Zap className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  : <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />}
                <span>{insight.message}</span>
              </div>
            ))}
          </div>
        )}

        {/* Metrics — real data only */}
        {intel ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MetricCard label="Total Revenue" value={`GH₵${intel.revenue.toLocaleString()}`} sub="All time" icon={DollarSign} color="#2563eb" />
            <MetricCard label="Orders" value={intel.orders} sub="Marketplace" icon={ShoppingCart} color="#059669" />
            <MetricCard label="Bookings" value={intel.bookings} sub="All services" icon={Calendar} color="#7c3aed" />
            <MetricCard label="Customers" value={intel.uniqCustomers} sub="Unique" icon={Users} color="#d97706" />
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1,2,3,4].map(i => <div key={i} className="bg-white rounded-2xl border border-slate-100 p-5 h-28 animate-pulse" />)}
          </div>
        )}

        {/* Main grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Service performance */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="font-display text-xl text-slate-900">Service Performance</h2>
                <p className="text-xs text-slate-400 mt-0.5">Based on actual bookings</p>
              </div>
              <Link href="/admin/reports" className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1">
                Full report <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
            {svcPerf.length === 0 ? (
              <div className="py-12 text-center">
                <Activity className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-slate-400 text-sm">No bookings yet — performance data will appear here.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {svcPerf.map(({ key, meta, count, revenue }) => {
                  const pct = (revenue / maxRevenue) * 100;
                  const Icon = meta.icon;
                  return (
                    <div key={key}>
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: meta.bg, color: meta.color }}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{meta.name}</p>
                            <p className="text-[11px] text-slate-400">{count} request{count !== 1 ? "s" : ""}</p>
                          </div>
                        </div>
                        <p className="font-display text-base text-slate-900">
                          {revenue > 0 ? `GH₵${revenue.toLocaleString()}` : "Inquiries only"}
                        </p>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${pct}%`, background: meta.color }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick actions */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <h2 className="font-display text-lg text-slate-900 mb-4">Quick Actions</h2>
              <div className="space-y-2">
                {[
                  { label: "New Shipment", href: "/admin/shipments", icon: Ship, color: "#0891b2" },
                  { label: "Create Receipt", href: "/admin/pos/create", icon: Receipt, color: "#059669" },
                  { label: "Add Property", href: "/admin/properties", icon: Building2, color: "#2563eb" },
                  { label: "New Trip", href: "/admin/trips", icon: Plane, color: "#7c3aed" },
                  { label: "Send Message", href: "/admin/inbox", icon: Bell, color: "#d97706" },
                  { label: "View Customers", href: "/admin/customers", icon: Users, color: "#ef4444" },
                ].map(a => (
                  <Link key={a.href} href={a.href}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 transition-colors group">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${a.color}12`, color: a.color }}>
                      <a.icon className="w-4 h-4" />
                    </div>
                    <span className="text-sm font-medium text-slate-700 group-hover:text-slate-900">{a.label}</span>
                    <ChevronRight className="w-4 h-4 text-slate-300 ml-auto group-hover:text-slate-500 transition-colors" />
                  </Link>
                ))}
              </div>
            </div>

            {/* Pending alert */}
            {intel && intel.pending > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-4 h-4 text-amber-600" />
                  <p className="font-semibold text-amber-900 text-sm">Needs Attention</p>
                </div>
                <p className="text-amber-700 text-sm mb-3">
                  <strong>{intel.pending}</strong> request{intel.pending !== 1 ? "s are" : " is"} waiting for review.
                </p>
                <Link href="/admin/bookings" className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:text-amber-800">
                  Review now <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Recent activity */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 flex items-center justify-between border-b border-slate-100">
            <h2 className="font-display text-xl text-slate-900">Recent Activity</h2>
            <div className="flex gap-2">
              <Link href="/admin/orders" className="text-xs text-blue-600 hover:underline">Orders</Link>
              <span className="text-slate-300">·</span>
              <Link href="/admin/bookings" className="text-xs text-blue-600 hover:underline">Bookings</Link>
            </div>
          </div>
          {loading ? (
            <div className="divide-y divide-slate-100">
              {[1,2,3,4].map(i => <div key={i} className="px-6 py-4 animate-pulse"><div className="h-4 bg-slate-100 rounded w-3/4" /></div>)}
            </div>
          ) : recent.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <Activity className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-slate-400 text-sm">No activity yet. When customers place orders or bookings they appear here.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {recent.map(s => {
                const meta = SVC[s.type] || { name: s.type, icon: Activity, color: "#475569", bg: "#f8fafc" };
                const Icon = meta.icon;
                const status = s.status || "pending";
                return (
                  <div key={s.id} className="px-6 py-4 flex items-center gap-4 hover:bg-slate-50/60 transition-colors">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: meta.bg, color: meta.color }}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {s.customer?.firstName} {s.customer?.lastName}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{s.summary || meta.name}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-display text-slate-900">
                        {s.total ? `GH₵${s.total.toLocaleString()}` : "—"}
                      </p>
                      <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize mt-0.5 ${statusColor[status] || "bg-slate-100 text-slate-600"}`}>
                        {status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 flex-shrink-0 hidden sm:block">
                      {new Date(s.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// ── Page entry ────────────────────────────────────────────────────────────
function AdminPageContent() {
  const { user, isAdmin, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center animate-pulse">
          <span className="text-white font-bold text-xl">F</span>
        </div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#0b0f17]" />}>
        <LoginPortal />
      </Suspense>
    );
  }

  return <Dashboard user={user} />;
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0b0f17]" />}>
      <AdminPageContent />
    </Suspense>
  );
}
