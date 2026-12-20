"use client";

import { useState, useEffect, useCallback } from "react";
import { Search, MessageCircle, HelpCircle, LifeBuoy, Clock } from "lucide-react";
import { getRecentlyViewed, clearRecentlyViewed, RECENT_EVENT, type RecentEntry } from "@/lib/recentlyViewed";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShoppingCart, Calendar, Mail, Heart, ArrowRight, Package,
  CheckCircle2, Truck, User, Settings, Wrench, Home, Plane,
  Scissors, Utensils, Truck as TruckIcon, Car, Palette, FileText,
  ChevronRight, AlertCircle, Eye, EyeOff, Phone, Lock, Check,
  RefreshCw, LogOut, MapPin, Plus, Trash2, Edit3, X,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { getSubmissions, type Submission } from "@/lib/submissions";

const statusStyle: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  reviewed: "bg-blue-50 text-blue-700 border-blue-200",
  accepted: "bg-emerald-50 text-emerald-700 border-emerald-200",
  completed: "bg-slate-100 text-slate-700 border-slate-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
  shipped: "bg-purple-50 text-purple-700 border-purple-200",
  at_pickup: "bg-yellow-50 text-yellow-700 border-yellow-200",
  out_for_delivery: "bg-orange-50 text-orange-700 border-orange-200",
  delivered: "bg-green-50 text-green-700 border-green-200",
  cancelled: "bg-red-100 text-red-700 border-red-300",
};

const typeMeta: Record<string, { label: string; icon: React.ComponentType<{ className?: string }>; color: string }> = {
  construction: { label: "Construction", icon: Home, color: "#64748b" },
  event: { label: "Catering & Events", icon: Utensils, color: "#d97706" },
  salon: { label: "Salon & Beauty", icon: Scissors, color: "#c026d3" },
  travel: { label: "Travel & Trips", icon: Plane, color: "#0891b2" },
  logistics: { label: "Logistics", icon: TruckIcon, color: "#059669" },
  "tech-repair": { label: "Tech Repairs", icon: Wrench, color: "#7c3aed" },
  "car-rental": { label: "Car Services", icon: Car, color: "#2563eb" },
  marketplace: { label: "Marketplace", icon: ShoppingCart, color: "#ef4444" },
  "graphic-design": { label: "Graphic Design", icon: Palette, color: "#f97316" },
};

type Tab = "orders" | "bookings" | "projects" | "profile" | "settings";

type Address = { id: string; label: string; line1: string; city: string; region: string; isDefault: boolean };

export default function AccountPage() {
  const { user, isLoading, logout, refreshUser } = useAuth();
  const router = useRouter();

  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const [unreadInbox, setUnreadInbox] = useState(0);
  const [tab, setTab] = useState<Tab>("orders");
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  // Profile
  const [profileForm, setProfileForm] = useState({ firstName: "", lastName: "", phone: "" });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Password
  const [pwForm, setPwForm] = useState({ current: "", next: "", confirm: "" });
  const [showPw, setShowPw] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Addresses (stored in localStorage — no backend needed for MVP)
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addrForm, setAddrForm] = useState<Partial<Address> | null>(null);

  const load = useCallback(async () => {
    if (!user?.email) return;
    setActivityLoading(true);
    try {
      const [all, inboxRes] = await Promise.all([
        // `mine` is enforced server-side — the API scopes rows to this session,
        // so the client-side filter below is defence-in-depth, not the only guard.
        getSubmissions({ mine: true }),
        fetch("/api/inbox?count=true").then((r) => r.json()).catch(() => ({ unreadCount: 0 })),
      ]);
      setSubmissions(all.filter((s) => s.customer?.email?.toLowerCase() === user.email.toLowerCase()));
      setUnreadInbox(inboxRes.unreadCount || 0);
    } finally {
      setActivityLoading(false);
    }
  }, [user?.email]);

  useEffect(() => {
    if (isLoading) return;
    if (!user) { router.push("/auth/signin?next=/account"); return; }
    setProfileForm({ firstName: user.firstName || "", lastName: user.lastName || "", phone: user.phone || "" });
    try {
      const stored = JSON.parse(localStorage.getItem("ff_addresses") || "[]");
      setAddresses(stored);
    } catch { /* ignore */ }
    load();
  }, [isLoading, user, router, load]);

  const orders   = submissions.filter((s) => s.type === "marketplace");
  const bookings = submissions.filter((s) => !["marketplace", "construction", "graphic-design"].includes(s.type) && String(s.payload?.source) !== "quote_modal");
  const projects = submissions.filter((s) => ["construction", "graphic-design"].includes(s.type) || String(s.payload?.source) === "quote_modal");
  const totalSpent = submissions.reduce((s, x) => s + (x.total || 0), 0);

  // ── Save profile ──────────────────────────────────────────────────────────
  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null); setProfileSaving(true);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(profileForm),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Update failed");
      await refreshUser();
      setProfileMsg({ ok: true, text: "Profile updated successfully" });
    } catch (err) {
      setProfileMsg({ ok: false, text: err instanceof Error ? err.message : "Update failed" });
    } finally {
      setProfileSaving(false);
    }
  };

  // ── Change password ───────────────────────────────────────────────────────
  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (pwForm.next !== pwForm.confirm) { setPwMsg({ ok: false, text: "Passwords do not match" }); return; }
    if (pwForm.next.length < 12) { setPwMsg({ ok: false, text: "Password must be at least 12 characters" }); return; }
    setPwSaving(true);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ currentPassword: pwForm.current, newPassword: pwForm.next }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Password change failed");
      setPwMsg({ ok: true, text: "Password updated successfully" });
      setPwForm({ current: "", next: "", confirm: "" });
    } catch (err) {
      setPwMsg({ ok: false, text: err instanceof Error ? err.message : "Failed" });
    } finally {
      setPwSaving(false);
    }
  };

  // ── Address helpers ───────────────────────────────────────────────────────
  const saveAddress = () => {
    if (!addrForm?.label || !addrForm?.line1 || !addrForm?.city) return;
    const newAddr: Address = {
      id: addrForm.id || `addr_${Date.now()}`,
      label: addrForm.label,
      line1: addrForm.line1,
      city: addrForm.city,
      region: addrForm.region || "",
      isDefault: addrForm.isDefault || addresses.length === 0,
    };
    const next = addrForm.id
      ? addresses.map((a) => (a.id === addrForm.id ? newAddr : a))
      : [...addresses, newAddr];
    setAddresses(next);
    localStorage.setItem("ff_addresses", JSON.stringify(next));
    setAddrForm(null);
  };

  const removeAddress = (id: string) => {
    const next = addresses.filter((a) => a.id !== id);
    setAddresses(next);
    localStorage.setItem("ff_addresses", JSON.stringify(next));
  };

  const setDefault = (id: string) => {
    const next = addresses.map((a) => ({ ...a, isDefault: a.id === id }));
    setAddresses(next);
    localStorage.setItem("ff_addresses", JSON.stringify(next));
  };

  // ── Loading ───────────────────────────────────────────────────────────────
  // ── Account search → hands off to the real marketplace search (?q=) ─────
  const [term, setTerm] = useState("");
  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = term.trim();
    router.push(q ? `/marketplace?q=${encodeURIComponent(q)}` : "/marketplace");
  };

  // ── Recently viewed (real browsing history, local to this browser) ──────
  const [recent, setRecent] = useState<RecentEntry[]>([]);
  useEffect(() => {
    const sync = () => setRecent(getRecentlyViewed());
    sync();
    window.addEventListener(RECENT_EVENT, sync);
    return () => window.removeEventListener(RECENT_EVENT, sync);
  }, []);

  // ── Company WhatsApp, read from the same branding record the footer uses
  const [waNumber, setWaNumber] = useState("233257664762");
  useEffect(() => {
    fetch("/api/admin/branding")
      .then((r) => r.json())
      .then((d) => {
        const raw = String(d?.data?.whatsapp || "").replace(/\D/g, "");
        if (raw) setWaNumber(raw.startsWith("233") ? raw : `233${raw.replace(/^0/, "")}`);
      })
      .catch(() => {});
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return null;

  const TABS: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "orders",   label: `Orders (${orders.length})`,   icon: ShoppingCart },
    { id: "bookings", label: `Bookings (${bookings.length})`, icon: Calendar },
    { id: "projects", label: `Projects (${projects.length})`, icon: FileText },
    { id: "profile",  label: "Profile",                       icon: User },
    { id: "settings", label: "Settings",                      icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <section className="bg-slate-900 text-white">
        <div className="container mx-auto px-4 py-12">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-14 h-14 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-2xl flex-shrink-0">
              {user.firstName?.charAt(0) || user.email.charAt(0)}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">{user.firstName} {user.lastName}</h1>
              <p className="text-slate-400 text-sm">{user.email}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "Orders",      value: orders.length,                 icon: ShoppingCart },
              { label: "Bookings",    value: bookings.length,               icon: Calendar },
              { label: "Total Spent", value: `GH₵${totalSpent.toLocaleString()}`, icon: Package },
              { label: "Unread",      value: unreadInbox,                   icon: Mail, href: "/inbox" },
            ].map((s) => (
              <Link key={s.label} href={(s as { href?: string }).href || "#"} onClick={(e) => { if (!(s as { href?: string }).href) e.preventDefault(); }} className="bg-white/5 border border-white/10 rounded-xl p-4 hover:bg-white/10 transition-colors">
                <div className="flex items-center gap-3">
                  <s.icon className="w-5 h-5 text-blue-300 flex-shrink-0" />
                  <div>
                    <p className="font-bold text-white text-xl leading-none">{s.value}</p>
                    <p className="text-slate-400 text-xs mt-1">{s.label}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Search + Support ──────────────────────────────────────────── */}
      <section className="bg-slate-900 pb-8">
        <div className="container mx-auto px-4 max-w-4xl space-y-5">
          <form onSubmit={submitSearch} className="flex gap-2" role="search">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                type="search"
                aria-label="Search marketplace products"
                placeholder="Search products, brands and categories…"
                className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-white text-slate-900 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
            <button type="submit" className="px-6 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold text-sm transition-colors active:scale-95">
              Search
            </button>
          </form>

          <div className="grid sm:grid-cols-3 gap-3">
            <a
              href={`https://wa.me/${waNumber}?text=${encodeURIComponent("Hello Founders & Footsteps — I need help with my account.")}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 rounded-xl bg-white/5 border border-white/10 px-4 py-3.5 hover:bg-white/10 transition-colors group"
            >
              <MessageCircle className="w-5 h-5 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-white text-sm font-semibold">WhatsApp</p>
                <p className="text-slate-400 text-xs truncate">Chat with our team</p>
              </div>
            </a>
            <Link href="/help" className="flex items-center gap-3 rounded-xl bg-white/5 border border-white/10 px-4 py-3.5 hover:bg-white/10 transition-colors">
              <HelpCircle className="w-5 h-5 text-blue-300 shrink-0" />
              <div className="min-w-0">
                <p className="text-white text-sm font-semibold">Help &amp; Support</p>
                <p className="text-slate-400 text-xs truncate">FAQs and guides</p>
              </div>
            </Link>
            <Link href="/contact" className="flex items-center gap-3 rounded-xl bg-white/5 border border-white/10 px-4 py-3.5 hover:bg-white/10 transition-colors">
              <LifeBuoy className="w-5 h-5 text-amber-300 shrink-0" />
              <div className="min-w-0">
                <p className="text-white text-sm font-semibold">Contact us</p>
                <p className="text-slate-400 text-xs truncate">Open a support request</p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Recently viewed ───────────────────────────────────────────── */}
      {recent.length > 0 && (
        <section className="bg-white border-b border-slate-200">
          <div className="container mx-auto px-4 max-w-4xl py-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Recently viewed</h2>
              <button onClick={clearRecentlyViewed} className="text-xs text-slate-400 hover:text-red-500 transition-colors">
                Clear history
              </button>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
              {recent.map((r) => (
                <Link key={r.id} href={`/marketplace/${r.slug}`} className="group w-[132px] shrink-0">
                  <div className="aspect-square rounded-lg overflow-hidden bg-slate-100 mb-1.5">
                    {r.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.image} alt={r.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-full grid place-items-center text-[10px] text-slate-400 text-center px-2">No image</div>
                    )}
                  </div>
                  <p className="text-xs text-slate-700 line-clamp-2 leading-snug group-hover:text-blue-600 transition-colors">{r.name}</p>
                  <p className="text-xs font-bold text-slate-900 mt-0.5">GH₵{parseFloat(r.price || "0").toLocaleString()}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Tab bar */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="container mx-auto px-4">
          <div className="flex gap-1 overflow-x-auto py-3 scrollbar-hide">
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${active ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <t.icon className="w-4 h-4" />{t.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {/* ── ORDERS ─────────────────────────────────────────────────────── */}
        {tab === "orders" && (
          <div>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-bold text-slate-900">My Orders</h2>
              <Link href="/marketplace" className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1">Continue shopping <ArrowRight className="w-3.5 h-3.5" /></Link>
            </div>
            {activityLoading ? (
              <div className="text-center py-16"><div className="w-6 h-6 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin mx-auto" /></div>
            ) : orders.length === 0 ? (
              <EmptyState icon={ShoppingCart} title="No orders yet" message="Browse the marketplace and place your first order." cta="Browse Marketplace" href="/marketplace" />
            ) : (
              <div className="space-y-3">
                {orders.map((o) => {
                  const items = (o.payload?.items as Array<{ name: string; quantity: number; price: number }>) || [];
                  const tracking = String(o.payload?.trackingNumber || "");
                  const expanded = expandedOrder === o.id;
                  return (
                    <div key={o.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                      <button onClick={() => setExpandedOrder(expanded ? null : o.id)} className="w-full p-5 flex items-center gap-4 hover:bg-slate-50 transition-colors text-left">
                        <div className="w-10 h-10 rounded-lg bg-orange-50 flex items-center justify-center flex-shrink-0">
                          <Package className="w-5 h-5 text-orange-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-900 text-sm truncate">{o.summary || "Marketplace order"}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {tracking && <span className="font-mono mr-2">{tracking}</span>}
                            {new Date(o.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          {o.total ? <p className="font-bold text-slate-900 text-sm">GH₵{o.total.toLocaleString()}</p> : null}
                          <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize mt-1 border ${statusStyle[o.status] || statusStyle.pending}`}>{o.status}</span>
                        </div>
                        <ChevronRight className={`w-4 h-4 text-slate-400 transition-transform flex-shrink-0 ${expanded ? "rotate-90" : ""}`} />
                      </button>
                      {expanded && (
                        <div className="px-5 pb-5 border-t border-slate-100 pt-4 space-y-3">
                          {items.length > 0 && (
                            <div className="space-y-1.5">
                              {items.map((item, i) => (
                                <div key={i} className="flex justify-between text-sm">
                                  <span className="text-slate-700">{item.name} × {item.quantity}</span>
                                  <span className="text-slate-900 font-medium">GH₵{(item.price * item.quantity).toLocaleString()}</span>
                                </div>
                              ))}
                            </div>
                          )}
                          {tracking && (
                            <Link href={`/services/logistics?tracking=${tracking}`} className="inline-flex items-center gap-1.5 text-sm text-blue-600 hover:underline">
                              <Truck className="w-4 h-4" /> Track shipment
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── BOOKINGS ────────────────────────────────────────────────────── */}
        {tab === "bookings" && (
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-5">My Bookings</h2>
            {activityLoading ? (
              <div className="text-center py-16"><div className="w-6 h-6 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin mx-auto" /></div>
            ) : bookings.length === 0 ? (
              <EmptyState icon={Calendar} title="No bookings yet" message="Book a service — car rental, salon, travel, and more." cta="Explore Services" href="/booking" />
            ) : (
              <div className="space-y-3">
                {bookings.map((b) => {
                  const meta = typeMeta[b.type] || { label: b.type, icon: FileText, color: "#475569" };
                  const Icon = meta.icon;
                  const tracking = String(b.payload?.trackingNumber || "");
                  return (
                    <div key={b.id} className="bg-white rounded-xl border border-slate-200 p-5 flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${meta.color}15`, color: meta.color }}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-900 text-sm truncate">{b.summary || meta.label}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {meta.label}
                          {tracking && <span className="font-mono ml-2">{tracking}</span>}
                          <span className="ml-2">{new Date(b.createdAt).toLocaleDateString()}</span>
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        {b.total ? <p className="font-bold text-slate-900 text-sm">GH₵{b.total.toLocaleString()}</p> : <p className="text-slate-400 text-xs">Quote</p>}
                        <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize mt-1 border ${statusStyle[b.status] || statusStyle.pending}`}>{b.status}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── PROJECTS ────────────────────────────────────────────────────── */}
        {tab === "projects" && (
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-5">My Project Inquiries</h2>
            {activityLoading ? (
              <div className="text-center py-16"><div className="w-6 h-6 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin mx-auto" /></div>
            ) : projects.length === 0 ? (
              <EmptyState icon={FileText} title="No project inquiries" message="Request a quote for construction, design, software, or IT projects." cta="Get a Quote" href="/contact" />
            ) : (
              <div className="space-y-3">
                {projects.map((p) => {
                  const meta = typeMeta[p.type] || { label: p.type, icon: FileText, color: "#475569" };
                  const Icon = meta.icon;
                  return (
                    <div key={p.id} className="bg-white rounded-xl border border-slate-200 p-5 flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${meta.color}15`, color: meta.color }}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-900 text-sm truncate">{p.summary || meta.label}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{meta.label} · {new Date(p.createdAt).toLocaleDateString()}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        {p.total ? <p className="font-bold text-slate-900 text-sm">GH₵{p.total.toLocaleString()}</p> : <p className="text-slate-400 text-xs">Pending quote</p>}
                        <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize mt-1 border ${statusStyle[p.status] || statusStyle.pending}`}>{p.status}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── PROFILE ─────────────────────────────────────────────────────── */}
        {tab === "profile" && (
          <div className="max-w-lg space-y-6">
            <h2 className="text-xl font-bold text-slate-900">My Profile</h2>

            {/* Profile form */}
            <form onSubmit={saveProfile} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
              <h3 className="font-semibold text-slate-900">Personal Information</h3>
              {profileMsg && (
                <div className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm ${profileMsg.ok ? "bg-emerald-50 border border-emerald-200 text-emerald-700" : "bg-red-50 border border-red-200 text-red-700"}`}>
                  {profileMsg.ok ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                  {profileMsg.text}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">First name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input value={profileForm.firstName} onChange={(e) => setProfileForm((f) => ({ ...f, firstName: e.target.value }))} required className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-blue-400" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Last name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input value={profileForm.lastName} onChange={(e) => setProfileForm((f) => ({ ...f, lastName: e.target.value }))} required className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-blue-400" />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input value={user.email} disabled className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 text-sm bg-slate-50 text-slate-500 cursor-not-allowed" />
                </div>
                <p className="text-xs text-slate-400 mt-1">Email cannot be changed.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Phone number</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input value={profileForm.phone} onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))} placeholder="0244 123 456" className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-blue-400" />
                </div>
              </div>
              <button type="submit" disabled={profileSaving} className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60 transition-colors">
                {profileSaving ? <><RefreshCw className="w-4 h-4 animate-spin" /> Saving</> : <><Check className="w-4 h-4" /> Save Profile</>}
              </button>
            </form>

            {/* Addresses */}
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-slate-900">Saved Addresses</h3>
                <button onClick={() => setAddrForm({ label: "", line1: "", city: "", region: "", isDefault: false })} className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 font-medium">
                  <Plus className="w-4 h-4" /> Add address
                </button>
              </div>
              {addresses.length === 0 && !addrForm && (
                <p className="text-sm text-slate-400">No saved addresses. Add one for faster checkout.</p>
              )}
              <div className="space-y-3">
                {addresses.map((a) => (
                  <div key={a.id} className={`flex items-start gap-3 p-3 rounded-lg border ${a.isDefault ? "border-blue-200 bg-blue-50" : "border-slate-100 bg-slate-50"}`}>
                    <MapPin className="w-4 h-4 text-slate-500 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-900 text-sm">{a.label} {a.isDefault && <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-600 font-bold">Default</span>}</p>
                      <p className="text-xs text-slate-500">{a.line1}, {a.city}{a.region ? `, ${a.region}` : ""}</p>
                    </div>
                    <div className="flex gap-1 flex-shrink-0">
                      {!a.isDefault && <button onClick={() => setDefault(a.id)} className="text-xs text-blue-600 hover:underline">Set default</button>}
                      <button onClick={() => setAddrForm(a)} className="p-1 hover:bg-slate-200 rounded"><Edit3 className="w-3.5 h-3.5 text-slate-500" /></button>
                      <button onClick={() => removeAddress(a.id)} className="p-1 hover:bg-red-50 rounded"><Trash2 className="w-3.5 h-3.5 text-red-400" /></button>
                    </div>
                  </div>
                ))}
              </div>
              {addrForm && (
                <div className="mt-4 border border-slate-200 rounded-lg p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className="text-xs text-slate-600 mb-1 block">Label (e.g. Home)</label><input value={addrForm.label || ""} onChange={(e) => setAddrForm((f) => ({ ...f, label: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" /></div>
                    <div><label className="text-xs text-slate-600 mb-1 block">Region</label><input value={addrForm.region || ""} onChange={(e) => setAddrForm((f) => ({ ...f, region: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" /></div>
                  </div>
                  <div><label className="text-xs text-slate-600 mb-1 block">Street address</label><input value={addrForm.line1 || ""} onChange={(e) => setAddrForm((f) => ({ ...f, line1: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" /></div>
                  <div><label className="text-xs text-slate-600 mb-1 block">City</label><input value={addrForm.city || ""} onChange={(e) => setAddrForm((f) => ({ ...f, city: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" /></div>
                  <div className="flex gap-2">
                    <button onClick={saveAddress} className="flex-1 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-blue-600 transition-colors">Save address</button>
                    <button onClick={() => setAddrForm(null)} className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 text-sm hover:bg-slate-50 transition-colors"><X className="w-4 h-4" /></button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── SETTINGS ────────────────────────────────────────────────────── */}
        {tab === "settings" && (
          <div className="max-w-lg space-y-6">
            <h2 className="text-xl font-bold text-slate-900">Account Settings</h2>

            {/* Change password */}
            <form onSubmit={changePassword} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
              <h3 className="font-semibold text-slate-900">Change Password</h3>
              {pwMsg && (
                <div className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm ${pwMsg.ok ? "bg-emerald-50 border border-emerald-200 text-emerald-700" : "bg-red-50 border border-red-200 text-red-700"}`}>
                  {pwMsg.ok ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                  {pwMsg.text}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Current password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type={showPw ? "text" : "password"} value={pwForm.current} onChange={(e) => setPwForm((f) => ({ ...f, current: e.target.value }))} required className="w-full pl-9 pr-10 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-blue-400" />
                  <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">{showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">New password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type={showPw ? "text" : "password"} value={pwForm.next} onChange={(e) => setPwForm((f) => ({ ...f, next: e.target.value }))} required minLength={12} placeholder="Minimum 12 characters" className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-blue-400" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Confirm new password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type={showPw ? "text" : "password"} value={pwForm.confirm} onChange={(e) => setPwForm((f) => ({ ...f, confirm: e.target.value }))} required className={`w-full pl-9 pr-3 py-2.5 rounded-lg border text-sm focus:outline-none ${pwForm.confirm && pwForm.confirm !== pwForm.next ? "border-red-400 focus:border-red-400" : "border-slate-200 focus:border-blue-400"}`} />
                </div>
              </div>
              <button type="submit" disabled={pwSaving} className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60 transition-colors">
                {pwSaving ? <><RefreshCw className="w-4 h-4 animate-spin" /> Saving</> : <><Lock className="w-4 h-4" /> Update Password</>}
              </button>
            </form>

            {/* Quick links */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
              <h3 className="font-semibold text-slate-900 mb-2">Quick Links</h3>
              {[
                { label: "My Inbox", href: "/inbox", icon: Mail, badge: unreadInbox },
                { label: "My Wishlist", href: "/favorites", icon: Heart },
                { label: "Track Shipment", href: "/services/logistics", icon: Truck },
                { label: "Contact Support", href: "/contact", icon: AlertCircle },
              ].map((l) => (
                <Link key={l.href} href={l.href} className="flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-slate-50 transition-colors group">
                  <div className="flex items-center gap-3">
                    <l.icon className="w-4 h-4 text-slate-500" />
                    <span className="text-sm font-medium text-slate-700">{l.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {(l as { badge?: number }).badge ? <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-600 text-xs font-bold">{(l as { badge: number }).badge}</span> : null}
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-600" />
                  </div>
                </Link>
              ))}
            </div>

            {/* Sign out */}
            <div className="bg-white rounded-xl border border-red-100 p-6">
              <h3 className="font-semibold text-slate-900 mb-2">Sign Out</h3>
              <p className="text-sm text-slate-500 mb-4">You will be signed out of your account on this device.</p>
              <button onClick={() => { logout(); router.push("/"); }} className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-red-200 text-red-600 font-semibold text-sm hover:bg-red-50 transition-colors">
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function EmptyState({ icon: Icon, title, message, cta, href }: {
  icon: React.ComponentType<{ className?: string }>;
  title: string; message: string; cta: string; href: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-dashed border-slate-300 py-16 text-center">
      <Icon className="w-12 h-12 text-slate-300 mx-auto mb-4" />
      <h3 className="font-bold text-xl text-slate-900 mb-2">{title}</h3>
      <p className="text-slate-500 text-sm max-w-xs mx-auto mb-5">{message}</p>
      <Link href={href} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors">
        {cta} <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
}
