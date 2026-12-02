"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft, Search, MessageSquare, Mail, Phone, Clock,
  CheckCircle2, XCircle, AlertCircle, ChevronRight, RefreshCw,
  Send, User, Tag, Calendar, Filter, X, Reply,
} from "lucide-react";
import { getSubmissions, updateSubmissionStatus, type Submission, type SubmissionStatus } from "@/lib/submissions";
import { adminFetch } from "@/lib/adminFetch";

// ── We treat submissions with source "contact_page" or topic-based inquiries
// as "customer messages". These are separate from bookings and orders.
// ─────────────────────────────────────────────────────────────────────────────

type MessageStatus = "new" | "open" | "in_progress" | "resolved" | "closed";

const STATUS_META: Record<string, { label: string; style: string; icon: React.ReactNode }> = {
  pending:    { label: "New",         style: "bg-red-100 text-red-700 border-red-200",       icon: <AlertCircle className="w-3 h-3" /> },
  reviewed:   { label: "Open",        style: "bg-blue-100 text-blue-700 border-blue-200",    icon: <MessageSquare className="w-3 h-3" /> },
  accepted:   { label: "In Progress", style: "bg-amber-100 text-amber-700 border-amber-200", icon: <Clock className="w-3 h-3" /> },
  completed:  { label: "Resolved",    style: "bg-emerald-100 text-emerald-700 border-emerald-200", icon: <CheckCircle2 className="w-3 h-3" /> },
  rejected:   { label: "Closed",      style: "bg-slate-100 text-slate-600 border-slate-200", icon: <XCircle className="w-3 h-3" /> },
};

const CATEGORIES = [
  { id: "all",         label: "All Messages" },
  { id: "general",     label: "General Inquiries" },
  { id: "booking",     label: "Booking Support" },
  { id: "payment",     label: "Payment / Orders" },
  { id: "partnership", label: "Partnerships" },
  { id: "complaint",   label: "Complaints" },
  { id: "other",       label: "Other" },
];

// Identify customer messages — contact form submissions and generic inquiries
function isCustomerMessage(s: Submission): boolean {
  const src = String(s.payload?.source ?? "");
  const topic = String(s.payload?.topic ?? "").toLowerCase();
  const msg = String(s.payload?.message ?? "").trim();
  return (
    src === "contact_page" ||
    src === "quote_modal" ||
    topic.includes("general inquiry") ||
    topic.includes("inquiry") ||
    (s.type === "construction" && !s.payload?.projectType && !s.payload?.requestType && msg.length > 0)
  );
}

function getCategoryFromPayload(s: Submission): string {
  const subject = String(s.payload?.subject ?? s.payload?.topic ?? "").toLowerCase();
  if (subject.includes("booking") || subject.includes("appointment")) return "booking";
  if (subject.includes("payment") || subject.includes("order") || subject.includes("refund")) return "payment";
  if (subject.includes("partner") || subject.includes("business")) return "partnership";
  if (subject.includes("complaint") || subject.includes("issue") || subject.includes("problem")) return "complaint";
  if (subject.includes("general") || subject === "") return "general";
  return "other";
}

export default function AdminMessagesPage() {
  const [messages, setMessages] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [selected, setSelected] = useState<Submission | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState("");

  const flash = (msg: string) => { setToast(msg); setTimeout(() => setToast(""), 3000); };

  const load = useCallback(async () => {
    setLoading(true);
    const all = await getSubmissions();
    setMessages(all.filter(isCustomerMessage));
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 20000);
    return () => clearInterval(id);
  }, [load]);

  const filtered = useMemo(() => messages.filter((m) => {
    if (filterStatus !== "all" && m.status !== filterStatus) return false;
    if (filterCategory !== "all" && getCategoryFromPayload(m) !== filterCategory) return false;
    if (query) {
      const q = query.toLowerCase();
      const searchStr = `${m.customer?.firstName} ${m.customer?.lastName} ${m.customer?.email} ${m.summary} ${m.payload?.message}`.toLowerCase();
      if (!searchStr.includes(q)) return false;
    }
    return true;
  }), [messages, filterStatus, filterCategory, query]);

  const counts = useMemo(() => ({
    all: messages.length,
    new: messages.filter((m) => m.status === "pending").length,
    open: messages.filter((m) => m.status === "reviewed").length,
    in_progress: messages.filter((m) => m.status === "accepted").length,
    resolved: messages.filter((m) => m.status === "completed").length,
  }), [messages]);

  const setStatus = async (id: string, status: SubmissionStatus) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
    if (selected?.id === id) setSelected((s) => s ? { ...s, status } : null);
    await updateSubmissionStatus(id, status);
  };

  const sendReply = async () => {
    if (!selected || !replyText.trim()) return;
    if (!selected.customer?.email) { flash("No email address for this customer"); return; }
    setSending(true);
    try {
      // Look up the user by email to send an inbox message
      const searchRes = await adminFetch(`/api/admin/customers?search=${encodeURIComponent(selected.customer.email)}&limit=5`);
      const searchData = await searchRes.json();
      const matchedUser = (searchData.customers || []).find(
        (c: { email: string }) => c.email.toLowerCase() === selected.customer!.email!.toLowerCase()
      );
      if (matchedUser?.id) {
        await adminFetch("/api/admin/customers", {
          method: "POST",
          body: JSON.stringify({
            action: "send_message",
            userId: matchedUser.id,
            title: `Re: ${selected.summary || "Your inquiry"}`,
            message: replyText,
            type: "system",
          }),
        });
        flash("✓ Reply sent to customer inbox");
      } else {
        // Customer has no account — we still mark as replied
        flash("⚠ Customer has no account. Reply recorded but not delivered to inbox.");
      }
      // Mark the message as "in progress" / reviewed after replying
      await setStatus(selected.id, "accepted");
      setReplyText("");
    } catch {
      flash("Error sending reply");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#eaeef5]">
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-slate-900 text-white text-sm font-medium shadow-lg">
          {toast}
        </div>
      )}

      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="p-2 hover:bg-slate-100 rounded-lg">
              <ArrowLeft className="w-5 h-5 text-slate-600" />
            </Link>
            <div>
              <p className="text-[11px] uppercase tracking-widest text-slate-500">Customer Support</p>
              <h1 className="font-display text-2xl text-slate-900">Messages</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={load} className="p-2 rounded-lg hover:bg-slate-100 text-slate-600">
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search messages…"
                className="pl-9 pr-3 py-2 rounded-lg bg-slate-100 text-sm w-56 focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-200"
              />
            </div>
          </div>
        </div>
      </header>

      <main className="p-6 lg:p-8">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: "New",         count: counts.new,         color: "text-red-600",     bg: "bg-red-50" },
            { label: "Open",        count: counts.open,        color: "text-blue-600",    bg: "bg-blue-50" },
            { label: "In Progress", count: counts.in_progress, color: "text-amber-600",   bg: "bg-amber-50" },
            { label: "Resolved",    count: counts.resolved,    color: "text-emerald-600", bg: "bg-emerald-50" },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-4">
              <p className={`font-display text-3xl ${s.color}`}>{s.count}</p>
              <p className="text-xs text-slate-500 mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-4">
          {["all", "pending", "reviewed", "accepted", "completed", "rejected"].map((s) => {
            const meta = s === "all" ? null : STATUS_META[s];
            return (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium capitalize transition-colors ${
                  filterStatus === s ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {s === "all" ? `All (${counts.all})` : (meta?.label ?? s)}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setFilterCategory(c.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                filterCategory === c.id ? "bg-blue-600 text-white" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 py-20 text-center">
            <RefreshCw className="w-6 h-6 text-slate-400 animate-spin mx-auto mb-3" />
            <p className="text-slate-500">Loading messages…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 py-20 text-center">
            <MessageSquare className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="font-display text-2xl text-slate-900">No messages</p>
            <p className="text-slate-500 mt-2 max-w-md mx-auto text-sm">
              Customer messages from the contact form and general inquiry modal appear here. They are separate from orders and bookings.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filtered.map((m) => {
              const meta = STATUS_META[m.status] ?? STATUS_META.pending;
              const category = getCategoryFromPayload(m);
              const isSelected = selected?.id === m.id;
              return (
                <div
                  key={m.id}
                  onClick={() => setSelected(isSelected ? null : m)}
                  className={`bg-white rounded-xl border transition-all cursor-pointer hover:shadow-md ${
                    isSelected ? "border-blue-500 ring-2 ring-blue-100" : "border-slate-200"
                  } ${m.status === "pending" ? "border-l-4 border-l-red-400" : ""}`}
                >
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
                          <User className="w-4 h-4 text-slate-500" />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900 text-sm">
                            {m.customer?.firstName} {m.customer?.lastName}
                          </p>
                          <p className="text-xs text-slate-500">{m.customer?.email}</p>
                        </div>
                      </div>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border flex items-center gap-1 flex-shrink-0 ${meta.style}`}>
                        {meta.icon} {meta.label}
                      </span>
                    </div>

                    <p className="text-sm font-medium text-slate-800 mb-1 line-clamp-1">
                      {m.summary || String(m.payload?.topic ?? "General Inquiry")}
                    </p>
                    <p className="text-xs text-slate-500 line-clamp-2 mb-3">
                      {String(m.payload?.message ?? "").slice(0, 160)}
                    </p>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase tracking-widest text-slate-400 px-2 py-0.5 bg-slate-100 rounded">
                          {CATEGORIES.find((c) => c.id === category)?.label ?? "Other"}
                        </span>
                        {m.customer?.phone && (
                          <a href={`tel:${m.customer.phone}`} onClick={(e) => e.stopPropagation()} className="text-[10px] text-blue-600 hover:underline flex items-center gap-0.5">
                            <Phone className="w-3 h-3" /> {m.customer.phone}
                          </a>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {new Date(m.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Detail / reply panel */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setSelected(null)} />
          <div className="relative bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            {/* Panel header */}
            <div className="sticky top-0 bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-slate-400">Customer Message</p>
                <h2 className="font-display text-xl text-slate-900 leading-tight">
                  {selected.customer?.firstName} {selected.customer?.lastName}
                </h2>
              </div>
              <button onClick={() => setSelected(null)} className="p-2 hover:bg-slate-100 rounded-lg">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Customer info */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 rounded-lg p-3">
                  <p className="text-[10px] uppercase tracking-widest text-slate-400 mb-1">Email</p>
                  <p className="text-sm font-medium text-slate-900">{selected.customer?.email || "—"}</p>
                </div>
                <div className="bg-slate-50 rounded-lg p-3">
                  <p className="text-[10px] uppercase tracking-widest text-slate-400 mb-1">Phone</p>
                  <p className="text-sm font-medium text-slate-900">{selected.customer?.phone || "—"}</p>
                </div>
              </div>

              {/* Message content */}
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
                <p className="text-[10px] uppercase tracking-widest text-blue-500 mb-2">Message</p>
                <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {String(selected.payload?.["message"] ?? selected.summary ?? "No message content")}
                </p>
                <p className="text-[11px] text-slate-400 mt-3">
                  Received {new Date(selected.createdAt).toLocaleString()}
                </p>
              </div>

              {Boolean(selected.payload?.["topic"]) && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-1">Subject / Topic</p>
                  <p className="text-sm text-slate-900">{String(selected.payload?.["topic"] ?? "")}</p>
                </div>
              )}
              {Boolean(selected.payload?.["service"]) && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-1">Service of Interest</p>
                  <p className="text-sm text-slate-900">{String(selected.payload?.["service"] ?? "")}</p>
                </div>
              )}

              {/* Status management */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-2">Status</p>
                <div className="flex flex-wrap gap-2">
                  {(["pending", "reviewed", "accepted", "completed", "rejected"] as SubmissionStatus[]).map((s) => {
                    const meta = STATUS_META[s];
                    const active = selected.status === s;
                    return (
                      <button
                        key={s}
                        onClick={() => setStatus(selected.id, s)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 border transition-all ${
                          active ? `${meta.style} ring-2 ring-offset-1 ring-slate-300` : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {meta.icon} {meta.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick action links */}
              <div className="flex flex-wrap gap-2">
                {selected.customer?.email && (
                  <a
                    href={`mailto:${selected.customer.email}?subject=Re: ${encodeURIComponent(selected.summary || "Your inquiry")}`}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200 transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" /> Email directly
                  </a>
                )}
                {selected.customer?.phone && (
                  <a
                    href={`https://wa.me/233${selected.customer.phone.replace(/^0/, "").replace(/\s/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-green-50 text-green-700 text-xs font-medium hover:bg-green-100 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" /> WhatsApp
                  </a>
                )}
                <Link
                  href={`/admin/customers/${encodeURIComponent(selected.customer?.email ?? "")}`}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-50 text-blue-700 text-xs font-medium hover:bg-blue-100 transition-colors"
                  onClick={() => setSelected(null)}
                >
                  <User className="w-3.5 h-3.5" /> View customer profile
                </Link>
              </div>

              {/* Reply via inbox */}
              {selected.customer?.email && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-2">
                    Reply to Customer (sends to their inbox)
                  </p>
                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write your reply here…"
                    rows={4}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm resize-none focus:outline-none focus:border-blue-400"
                  />
                  <button
                    onClick={sendReply}
                    disabled={sending || !replyText.trim()}
                    className="mt-2 flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm disabled:opacity-50 transition-colors"
                  >
                    {sending
                      ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Sending</>
                      : <><Send className="w-4 h-4" /> Send Reply</>}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
