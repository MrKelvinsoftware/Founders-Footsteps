"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft, Briefcase, Search, Clock, CheckCircle2, XCircle,
  Eye, ChevronRight, AlertCircle, Zap, FileText, Code, Home,
  Utensils, Palette, Wrench, Calendar, Filter,
} from "lucide-react";
import { getSubmissions, updateSubmissionStatus, type Submission, type SubmissionStatus } from "@/lib/submissions";

// Project-type submissions (custom projects, not simple product orders or rentals)
const PROJECT_TYPES = ["tech-repair", "construction", "graphic-design", "event"];

const categoryMeta: Record<string, { label: string; icon: React.ComponentType<{ className?: string }>; color: string }> = {
  "tech-repair": { label: "Technology / IT", icon: Wrench, color: "#7c3aed" },
  construction: { label: "Construction", icon: Home, color: "#64748b" },
  "graphic-design": { label: "Graphic Design", icon: Palette, color: "#f97316" },
  event: { label: "Events & Catering", icon: Utensils, color: "#d97706" },
};

const projectStatuses: SubmissionStatus[] = [
  "pending", "reviewed", "accepted", "completed", "rejected",
];

const statusStyle: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  reviewed: "bg-blue-50 text-blue-700 border-blue-200",
  accepted: "bg-emerald-50 text-emerald-700 border-emerald-200",
  completed: "bg-slate-100 text-slate-700 border-slate-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
  cancelled: "bg-red-100 text-red-700 border-red-300",
};

export default function AdminProjectsPage() {
  const [projects, setProjects] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCat, setFilterCat] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Submission | null>(null);

  const load = async () => {
    setLoading(true);
    const all = await getSubmissions();
    // Filter to project-type inquiries only
    setProjects(all.filter((s) => PROJECT_TYPES.includes(s.type)));
    setLoading(false);
  };

  useEffect(() => {
    load();
    const id = setInterval(load, 20000);
    return () => clearInterval(id);
  }, []);

  const setStatus = async (id: string, status: SubmissionStatus) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
    if (selected?.id === id) setSelected({ ...selected, status });
    await updateSubmissionStatus(id, status);
  };

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      if (filterCat !== "all" && p.type !== filterCat) return false;
      if (filterStatus !== "all" && p.status !== filterStatus) return false;
      if (query && !JSON.stringify(p).toLowerCase().includes(query.toLowerCase())) return false;
      return true;
    });
  }, [projects, filterCat, filterStatus, query]);

  const counts = useMemo(() => ({
    all: projects.length,
    "tech-repair": projects.filter((p) => p.type === "tech-repair").length,
    construction: projects.filter((p) => p.type === "construction").length,
    "graphic-design": projects.filter((p) => p.type === "graphic-design").length,
    event: projects.filter((p) => p.type === "event").length,
  }), [projects]);

  return (
    <div className="min-h-screen bg-[#eaeef5]">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="p-2 hover:bg-slate-100 rounded-lg">
              <ArrowLeft className="w-5 h-5 text-slate-600" />
            </Link>
            <div>
              <p className="text-[11px] uppercase tracking-widest text-slate-500">Custom Projects</p>
              <h1 className="font-display text-2xl text-slate-900">Project Inquiries</h1>
            </div>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects…"
              className="pl-9 pr-3 py-2 rounded-lg bg-slate-100 border border-transparent focus:bg-white focus:border-slate-200 text-sm w-64"
            />
          </div>
        </div>
      </header>

      <main className="p-6 lg:p-8">
        {/* Category filter cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
          {[
            { key: "all", label: "All Projects", icon: Briefcase, count: counts.all },
            { key: "tech-repair", label: "Technology", icon: Wrench, count: counts["tech-repair"] },
            { key: "construction", label: "Construction", icon: Home, count: counts.construction },
            { key: "graphic-design", label: "Design", icon: Palette, count: counts["graphic-design"] },
            { key: "event", label: "Events", icon: Utensils, count: counts.event },
          ].map((c) => {
            const active = filterCat === c.key;
            return (
              <button
                key={c.key}
                onClick={() => setFilterCat(c.key)}
                className={`p-4 rounded-xl border text-left transition ${active ? "bg-slate-900 text-white border-slate-900" : "bg-white border-slate-200 hover:border-slate-300"}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <c.icon className={`w-5 h-5 ${active ? "text-white" : "text-slate-600"}`} />
                  <span className={`text-2xl font-display ${active ? "text-white" : "text-slate-900"}`}>{c.count}</span>
                </div>
                <p className={`text-sm font-semibold ${active ? "text-white" : "text-slate-900"}`}>{c.label}</p>
              </button>
            );
          })}
        </div>

        {/* Status filter */}
        <div className="flex gap-2 mb-6 overflow-x-auto">
          {["all", ...projectStatuses].map((s) => (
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
            <p className="text-slate-500">Loading project inquiries…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 py-20 text-center">
            <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="font-display text-2xl text-slate-900">No project inquiries yet</p>
            <p className="text-slate-500 mt-2 max-w-md mx-auto">
              When customers submit custom project requests (software, construction, design, events), they appear here with full details for quotation and tracking.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filtered.map((p) => {
              const meta = categoryMeta[p.type] || { label: p.type, icon: FileText, color: "#475569" };
              const Icon = meta.icon;
              return (
                <button
                  key={p.id}
                  onClick={() => setSelected(p)}
                  className="bg-white rounded-2xl border border-slate-200 p-5 text-left hover:shadow-lg transition-all"
                >
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${meta.color}15`, color: meta.color }}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{p.summary || meta.label}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {p.customer?.firstName} {p.customer?.lastName} · {new Date(p.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize border ${statusStyle[p.status] || statusStyle.pending}`}>
                      {p.status}
                    </span>
                  </div>
                  {p.total ? (
                    <p className="font-display text-lg text-slate-900">GH₵{p.total.toLocaleString()}</p>
                  ) : (
                    <p className="text-sm text-slate-400">Quotation pending</p>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </main>

      {/* Detail modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setSelected(null)} />
          <div className="relative bg-white rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-slate-500">{categoryMeta[selected.type]?.label}</p>
                <h2 className="font-display text-xl text-slate-900">{selected.summary || "Project Inquiry"}</h2>
              </div>
              <button onClick={() => setSelected(null)} className="p-2 hover:bg-slate-100 rounded-lg">✕</button>
            </div>
            <div className="p-6 space-y-4">
              {/* Customer info */}
              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-xs uppercase tracking-widest text-slate-500 mb-2">Customer</p>
                <p className="font-semibold text-slate-900">{selected.customer?.firstName} {selected.customer?.lastName}</p>
                <p className="text-sm text-slate-600">{selected.customer?.email}</p>
                {selected.customer?.phone && <p className="text-sm text-slate-600">{selected.customer.phone}</p>}
              </div>

              {/* Payload details */}
              <div>
                <p className="text-xs uppercase tracking-widest text-slate-500 mb-2">Project Details</p>
                <div className="space-y-1.5">
                  {Object.entries(selected.payload || {})
                    .filter(([k]) => !k.startsWith("_") && k !== "trackingNumber")
                    .map(([key, value]) => (
                      <div key={key} className="flex gap-2 text-sm">
                        <span className="text-slate-500 capitalize min-w-32">{key.replace(/([A-Z])/g, " $1").replace(/-/g, " ")}:</span>
                        <span className="text-slate-900 font-medium">
                          {typeof value === "object" ? JSON.stringify(value).slice(0, 200) : String(value).slice(0, 200)}
                        </span>
                      </div>
                    ))}
                </div>
              </div>

              {/* Status update */}
              <div>
                <p className="text-xs uppercase tracking-widest text-slate-500 mb-2">Update Status</p>
                <div className="flex flex-wrap gap-2">
                  {projectStatuses.map((s) => (
                    <button
                      key={s}
                      onClick={() => setStatus(selected.id, s)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize border transition ${
                        selected.status === s
                          ? statusStyle[s] + " ring-2 ring-offset-1 ring-slate-300"
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
