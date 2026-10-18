"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft, Plus, Search, Package, Ship, Plane, Truck, MapPin,
  RefreshCw, Eye, Trash2, X, Check, Clock, AlertCircle, CheckCircle,
  Edit3, ExternalLink, Bell
} from "lucide-react";
import { adminFetch } from "@/lib/adminFetch";
import type { Shipment, ShipmentStatus } from "@/app/api/shipments/route";

const STATUS_COLORS: Record<ShipmentStatus, string> = {
  order_placed: "bg-slate-100 text-slate-700",
  payment_confirmed: "bg-cyan-50 text-cyan-700",
  processing: "bg-violet-50 text-violet-700",
  dispatched: "bg-blue-50 text-blue-700",
  in_transit: "bg-amber-50 text-amber-700",
  arrived_port: "bg-sky-50 text-sky-700",
  clearing_customs: "bg-orange-50 text-orange-700",
  out_for_delivery: "bg-orange-100 text-orange-800",
  at_pickup_point: "bg-emerald-50 text-emerald-700",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-50 text-red-700",
};

const ALL_STATUSES: { value: ShipmentStatus; label: string }[] = [
  { value: "order_placed", label: "Order Placed" },
  { value: "payment_confirmed", label: "Payment Confirmed" },
  { value: "processing", label: "Processing" },
  { value: "dispatched", label: "Dispatched" },
  { value: "in_transit", label: "In Transit" },
  { value: "arrived_port", label: "Arrived at Port" },
  { value: "clearing_customs", label: "Clearing Customs" },
  { value: "out_for_delivery", label: "Out for Delivery" },
  { value: "at_pickup_point", label: "At Pickup Point" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

const TYPE_ICON = {
  domestic: <Truck className="w-4 h-4 text-blue-600" />,
  sea: <Ship className="w-4 h-4 text-cyan-600" />,
  air: <Plane className="w-4 h-4 text-sky-600" />,
  marketplace: <Package className="w-4 h-4 text-purple-600" />,
};

const emptyForm = () => ({
  trackingNumber: "", type: "domestic" as Shipment["type"],
  customerName: "", customerEmail: "", customerPhone: "",
  origin: "Accra, Ghana", destination: "", description: "",
  weight: "", estimatedDelivery: "", loadingDate: "",
});

export default function AdminShipmentsPage() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [updateDrawer, setUpdateDrawer] = useState<Shipment | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [updateForm, setUpdateForm] = useState({ status: "" as ShipmentStatus, location: "", description: "" });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(""), 3000); };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await adminFetch("/api/shipments");
      const d = await r.json();
      if (d.ok) setShipments(d.data || []);
    } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = shipments.filter(s => {
    if (filterStatus !== "all" && s.currentStatus !== filterStatus) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!`${s.trackingNumber} ${s.customerName} ${s.customerEmail} ${s.destination}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const createShipment = async () => {
    if (!form.customerName || !form.destination) { flash("Customer name and destination required"); return; }
    setSaving(true);
    try {
      await adminFetch("/api/shipments", {
        method: "POST",
        body: JSON.stringify({ action: "create", shipment: { ...form, weight: form.weight ? parseFloat(form.weight) : undefined } }),
      });
      setDrawerOpen(false);
      setForm(emptyForm());
      await load();
      flash("Shipment created and customer notified ✓");
    } catch { flash("Error creating shipment"); } finally { setSaving(false); }
  };

  const addUpdate = async () => {
    if (!updateDrawer || !updateForm.status || !updateForm.location) { flash("Status and location required"); return; }
    setSaving(true);
    try {
      await adminFetch("/api/shipments", {
        method: "POST",
        body: JSON.stringify({ action: "add_event", id: updateDrawer.id, statusUpdate: updateForm }),
      });
      setUpdateDrawer(null);
      setUpdateForm({ status: "" as ShipmentStatus, location: "", description: "" });
      await load();
      flash("Status updated and customer notified ✓");
    } catch { flash("Error updating shipment"); } finally { setSaving(false); }
  };

  const deleteShipment = async (id: string) => {
    if (!confirm("Delete this shipment?")) return;
    await adminFetch("/api/shipments", { method: "POST", body: JSON.stringify({ action: "delete", id }) });
    await load(); flash("Deleted.");
  };

  const stats = {
    total: shipments.length,
    inTransit: shipments.filter(s => ["dispatched", "in_transit", "arrived_port", "clearing_customs"].includes(s.currentStatus)).length,
    outForDelivery: shipments.filter(s => s.currentStatus === "out_for_delivery").length,
    delivered: shipments.filter(s => s.currentStatus === "delivered").length,
  };

  return (
    <div className="min-h-screen bg-[#fafaf7]">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="p-2 rounded-lg hover:bg-slate-100"><ArrowLeft className="w-5 h-5 text-slate-600" /></Link>
            <div>
              <p className="text-[10px] uppercase tracking-[0.28em] text-cyan-600 font-semibold">Logistics</p>
              <h1 className="font-display text-2xl text-slate-900 leading-none">Shipment Tracking</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={load} className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"><RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /></button>
            <Link href="/track" target="_blank" className="px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"><ExternalLink className="w-3.5 h-3.5" /> Public Tracker</Link>
            <button onClick={() => { setForm(emptyForm()); setDrawerOpen(true); }} className="px-4 py-2.5 rounded-full bg-cyan-600 text-white text-sm font-semibold hover:bg-cyan-700 flex items-center gap-2"><Plus className="w-4 h-4" /> New Shipment</button>
          </div>
        </div>
      </header>

      <main className="p-6">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: "Total Shipments", value: stats.total, icon: Package, color: "text-slate-600", bg: "bg-slate-100" },
            { label: "In Transit", value: stats.inTransit, icon: Truck, color: "text-amber-600", bg: "bg-amber-50" },
            { label: "Out for Delivery", value: stats.outForDelivery, icon: MapPin, color: "text-orange-600", bg: "bg-orange-50" },
            { label: "Delivered", value: stats.delivered, icon: CheckCircle, color: "text-emerald-600", bg: "bg-emerald-50" },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center mb-3`}>
                <s.icon className={`w-5 h-5 ${s.color}`} />
              </div>
              <p className="font-display text-2xl text-slate-900 leading-none">{s.value}</p>
              <p className="text-[11px] uppercase tracking-widest text-slate-500 mt-1.5">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-5">
          <div className="relative flex-1 min-w-52">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tracking, customer, destination…" className="w-full pl-9 pr-3 py-2 rounded-lg bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-200" />
          </div>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm focus:outline-none">
            <option value="all">All Status</option>
            {ALL_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          {loading ? (
            <div className="py-16 text-center text-slate-500"><RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-400" />Loading shipments…</div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center">
              <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="font-semibold text-slate-700">No shipments found</p>
              <p className="text-sm text-slate-500 mt-1">Create one to get started</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-widest text-slate-500">
                <tr>
                  <th className="text-left px-5 py-3">Tracking #</th>
                  <th className="text-left px-4 py-3">Customer</th>
                  <th className="text-left px-4 py-3">Route</th>
                  <th className="text-left px-4 py-3">Current Location</th>
                  <th className="text-center px-4 py-3">Status</th>
                  <th className="text-center px-4 py-3">ETA</th>
                  <th className="text-right px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(s => (
                  <tr key={s.id} className="hover:bg-slate-50/60 group">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        {TYPE_ICON[s.type]}
                        <span className="font-mono font-bold text-slate-900 text-xs">{s.trackingNumber}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900 text-xs">{s.customerName}</p>
                      <p className="text-slate-500 text-[11px]">{s.customerEmail}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <p className="font-medium">{s.origin}</p>
                      <p className="text-slate-400">→ {s.destination}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-medium text-slate-800 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                        {s.currentLocation}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{new Date(s.updatedAt).toLocaleDateString()}</p>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${STATUS_COLORS[s.currentStatus]}`}>
                        {ALL_STATUSES.find(x => x.value === s.currentStatus)?.label || s.currentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-xs text-slate-500">
                      {s.estimatedDelivery ? new Date(s.estimatedDelivery).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "—"}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => { setUpdateDrawer(s); setUpdateForm({ status: s.currentStatus, location: s.currentLocation, description: "" }); }} className="p-2 rounded-lg hover:bg-cyan-50 text-slate-500 hover:text-cyan-600" title="Update status"><Bell className="w-4 h-4" /></button>
                        <Link href={`/track?tracking=${s.trackingNumber}`} target="_blank" className="p-2 rounded-lg hover:bg-blue-50 text-slate-500 hover:text-blue-600" title="View"><Eye className="w-4 h-4" /></Link>
                        <button onClick={() => deleteShipment(s.id)} className="p-2 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600" title="Delete"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>

      {/* Create shipment drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-full max-w-lg bg-white h-full overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
              <div><p className="text-[10px] uppercase tracking-widest text-cyan-600 font-semibold">New Shipment</p><h2 className="font-display text-xl text-slate-900">Create Shipment</h2></div>
              <button onClick={() => setDrawerOpen(false)} className="p-2 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="lbl2">Shipment Type</label>
                  <select value={form.type} onChange={e => setForm({...form, type: e.target.value as Shipment["type"]})} className="inp2">
                    <option value="domestic">Domestic Delivery</option>
                    <option value="sea">Sea Freight</option>
                    <option value="air">Air Freight</option>
                    <option value="marketplace">Marketplace Order</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="lbl2">Tracking Number (auto-generated if empty)</label>
                  <input value={form.trackingNumber} onChange={e => setForm({...form, trackingNumber: e.target.value})} className="inp2" placeholder="Leave blank to auto-generate" />
                </div>
                <div><label className="lbl2">Customer Name *</label><input required value={form.customerName} onChange={e => setForm({...form, customerName: e.target.value})} className="inp2" placeholder="Kwame Mensah" /></div>
                <div><label className="lbl2">Customer Phone</label><input value={form.customerPhone} onChange={e => setForm({...form, customerPhone: e.target.value})} className="inp2" placeholder="0244..." /></div>
                <div className="col-span-2"><label className="lbl2">Customer Email</label><input type="email" value={form.customerEmail} onChange={e => setForm({...form, customerEmail: e.target.value})} className="inp2" placeholder="customer@email.com" /></div>
                <div><label className="lbl2">Origin</label><input value={form.origin} onChange={e => setForm({...form, origin: e.target.value})} className="inp2" /></div>
                <div><label className="lbl2">Destination *</label><input required value={form.destination} onChange={e => setForm({...form, destination: e.target.value})} className="inp2" placeholder="Kumasi, Ghana" /></div>
                <div><label className="lbl2">Loading Date</label><input type="date" value={form.loadingDate} onChange={e => setForm({...form, loadingDate: e.target.value})} className="inp2" /></div>
                <div><label className="lbl2">ETA</label><input type="date" value={form.estimatedDelivery} onChange={e => setForm({...form, estimatedDelivery: e.target.value})} className="inp2" /></div>
                <div className="col-span-2"><label className="lbl2">Description</label><input value={form.description} onChange={e => setForm({...form, description: e.target.value})} className="inp2" placeholder="Contents / cargo description" /></div>
                <div><label className="lbl2">Weight (kg)</label><input type="number" value={form.weight} onChange={e => setForm({...form, weight: e.target.value})} className="inp2" placeholder="25" /></div>
              </div>
            </div>
            <div className="sticky bottom-0 bg-white border-t border-slate-200 px-6 py-4 flex gap-3">
              <button onClick={() => setDrawerOpen(false)} className="flex-1 py-3 rounded-full border border-slate-200 text-slate-700 font-semibold">Cancel</button>
              <button onClick={createShipment} disabled={saving} className="flex-1 py-3 rounded-full bg-cyan-600 text-white font-semibold hover:bg-cyan-700 flex items-center justify-center gap-2 disabled:opacity-50">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Create & Notify
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Update status drawer */}
      {updateDrawer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setUpdateDrawer(null)} />
          <div className="relative bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div><p className="text-xs text-slate-500">Update Status</p><p className="font-bold text-slate-900 font-mono">{updateDrawer.trackingNumber}</p></div>
              <button onClick={() => setUpdateDrawer(null)} className="p-2 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="lbl2">New Status *</label>
                <select value={updateForm.status} onChange={e => setUpdateForm({...updateForm, status: e.target.value as ShipmentStatus})} className="inp2">
                  <option value="">Select status…</option>
                  {ALL_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
              <div>
                <label className="lbl2">Current Location *</label>
                <input value={updateForm.location} onChange={e => setUpdateForm({...updateForm, location: e.target.value})} className="inp2" placeholder="e.g. Tema Port, Ghana" />
              </div>
              <div>
                <label className="lbl2">Update Message</label>
                <textarea value={updateForm.description} onChange={e => setUpdateForm({...updateForm, description: e.target.value})} rows={3} className="inp2 resize-none" placeholder="What happened? This message is sent to the customer." />
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800">
                <Bell className="w-3.5 h-3.5 inline mr-1" />
                Customer will receive an email notification with this update.
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 flex gap-3">
              <button onClick={() => setUpdateDrawer(null)} className="flex-1 py-3 rounded-full border border-slate-200 text-slate-700 font-semibold">Cancel</button>
              <button onClick={addUpdate} disabled={saving} className="flex-1 py-3 rounded-full bg-cyan-600 text-white font-semibold hover:bg-cyan-700 flex items-center justify-center gap-2 disabled:opacity-50">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Update & Notify
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-[60] bg-slate-900 text-white px-5 py-3 rounded-full shadow-xl flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" /> {toast}
        </div>
      )}

      <style jsx global>{`
        .lbl2 { display:block; font-size:10px; text-transform:uppercase; letter-spacing:.18em; color:#475569; font-weight:600; margin-bottom:5px; }
        .inp2 { width:100%; padding:10px 12px; border-radius:8px; border:1px solid #e2e8f0; font-size:14px; outline:none; background:white; }
        .inp2:focus { border-color:#0891b2; }
      `}</style>
    </div>
  );
}
