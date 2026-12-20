"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ShoppingCart, Trash2, Plus, Minus, ArrowRight, CreditCard, Shield, MapPin, Truck, LogIn, AlertCircle } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { CART_EVENT } from "@/lib/cartStorage";

type CartItem = { id: string; name: string; slug: string; price: number; quantity: number; image: string };

const REGIONS = ["Greater Accra", "Ashanti", "Western", "Eastern", "Central", "Northern", "Volta", "Upper East", "Upper West", "Bono", "Bono East", "Ahafo", "Savannah", "North East", "Oti", "Western North"];
const SHIPPING_RATES: Record<string, number> = { "Greater Accra": 0, Ashanti: 45, Western: 60, Eastern: 40, Central: 35, Northern: 80, Volta: 55, "Upper East": 90, "Upper West": 95, Bono: 65, "Bono East": 70, Ahafo: 60, Savannah: 85, "North East": 90, Oti: 60, "Western North": 65 };

function parseCart(raw: string | null): CartItem[] {
  try {
    const value = JSON.parse(raw || "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((item) => item && typeof item.id === "string" && typeof item.name === "string" &&
      Number.isFinite(Number(item.price)) && Number(item.price) > 0 && Number.isSafeInteger(Number(item.quantity)) && Number(item.quantity) > 0)
      .slice(0, 30).map((item) => ({
        id: item.id.slice(0, 120), name: item.name.slice(0, 180), slug: typeof item.slug === "string" ? item.slug.slice(0, 180) : "",
        price: Number(item.price), quantity: Math.min(50, Number(item.quantity)),
        image: typeof item.image === "string" && (item.image.startsWith("https://") || item.image.startsWith("http://")) ? item.image : "",
      }));
  } catch { return []; }
}

export default function CartPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [deliveryRegion, setDeliveryRegion] = useState("Greater Accra");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");
  const [freeThreshold, setFreeThreshold] = useState(500);
  const [freeDeliveryEnabled, setFreeDeliveryEnabled] = useState(true);

  useEffect(() => { setItems(parseCart(localStorage.getItem("ff_cart"))); }, []);
  useEffect(() => { localStorage.setItem("ff_cart", JSON.stringify(items)); }, [items]);
  useEffect(() => {
    fetch("/api/admin/settings", { cache: "no-store" }).then((response) => response.json()).then((settings) => {
      if (typeof settings.freeDeliveryThreshold === "number" && Number.isFinite(settings.freeDeliveryThreshold)) setFreeThreshold(settings.freeDeliveryThreshold);
      if (typeof settings.freeDeliveryEnabled === "boolean") setFreeDeliveryEnabled(settings.freeDeliveryEnabled);
    }).catch(() => undefined);
  }, []);

  const updateQty = (id: string, delta: number) => setItems((previous) => previous.map((item) => item.id === id ? { ...item, quantity: Math.max(1, Math.min(50, item.quantity + delta)) } : item));
  const remove = (id: string) => setItems((previous) => previous.filter((item) => item.id !== id));
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shipping = freeDeliveryEnabled && subtotal >= freeThreshold ? 0 : (SHIPPING_RATES[deliveryRegion] ?? 35);
  const estimatedTotal = subtotal + shipping;

  const handlePay = async () => {
    if (!user || paying || items.length === 0) return;
    if (!deliveryAddress.trim() || deliveryAddress.trim().length < 8) { setPayError("Enter a complete delivery address."); return; }
    setPaying(true); setPayError("");
    try {
      const idempotencyKey = crypto.randomUUID().replace(/-/g, "");
      const response = await fetch("/api/marketplace/initialize", {
        method: "POST", credentials: "include", cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((item) => ({ productId: item.id, quantity: item.quantity })),
          region: deliveryRegion,
          address: deliveryAddress.trim(),
          idempotencyKey,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok || typeof result.authorizationUrl !== "string") {
        throw new Error(result.error || "Secure checkout could not be started.");
      }
      window.location.assign(result.authorizationUrl);
    } catch (error) {
      setPayError(error instanceof Error ? error.message : "Checkout could not be started. Please try again.");
      setPaying(false);
    }
  };

  if (items.length === 0) return (
    <div className="min-h-screen bg-slate-50 py-20"><div className="container mx-auto px-4 text-center"><div className="bg-white rounded-2xl shadow-sm p-12 max-w-lg mx-auto"><ShoppingCart className="w-20 h-20 text-slate-300 mx-auto mb-6" /><h2 className="font-display text-3xl text-slate-900 mb-3">Your cart is empty</h2><Link href="/marketplace" className="btn-primary px-6 py-3 inline-flex items-center gap-2">Browse marketplace <ArrowRight className="w-4 h-4" /></Link></div></div></div>
  );

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="container mx-auto px-4 max-w-6xl">
        <h1 className="font-display text-4xl text-slate-900 mb-8">Your cart</h1>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {items.map((item) => <div key={item.id} className="bg-white rounded-2xl p-4 flex gap-4 border border-slate-200/70">
              <div className="w-24 h-24 rounded-xl overflow-hidden bg-slate-100 flex-shrink-0">{item.image ? <img src={item.image} alt={item.name} className="w-full h-full object-cover" /> : <div className="w-full h-full grid place-items-center text-slate-400">No image</div>}</div>
              <div className="flex-1 min-w-0"><p className="font-semibold text-slate-900 line-clamp-1">{item.name}</p><p className="text-orange-600 font-bold mt-1">GH₵{item.price.toLocaleString()}</p><div className="flex items-center gap-3 mt-3"><div className="flex items-center gap-1 border border-slate-200 rounded-lg"><button onClick={() => updateQty(item.id, -1)} aria-label="Decrease quantity" className="w-8 h-8 flex items-center justify-center hover:bg-slate-50"><Minus className="w-3 h-3" /></button><span className="w-8 text-center text-sm font-semibold">{item.quantity}</span><button onClick={() => updateQty(item.id, 1)} aria-label="Increase quantity" className="w-8 h-8 flex items-center justify-center hover:bg-slate-50"><Plus className="w-3 h-3" /></button></div><button onClick={() => remove(item.id)} className="text-red-600 text-sm hover:underline flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> Remove</button></div></div>
              <p className="font-display text-lg text-slate-900">GH₵{(item.price * item.quantity).toLocaleString()}</p>
            </div>)}
          </div>
          <div className="lg:col-span-1"><div className="bg-white rounded-2xl p-6 border border-slate-200/70 sticky top-24">
            <h3 className="font-display text-xl text-slate-900 mb-4">Order summary</h3>
            <div className="mb-4"><label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2"><MapPin className="w-4 h-4" /> Delivery region</label><select value={deliveryRegion} onChange={(event) => setDeliveryRegion(event.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm">{REGIONS.map((region) => <option key={region} value={region}>{region}</option>)}</select></div>
            <div className="space-y-2 text-sm pb-4 border-b border-slate-100"><div className="flex justify-between text-slate-600"><span>Subtotal ({items.reduce((sum, item) => sum + item.quantity, 0)} items)</span><span>GH₵{subtotal.toLocaleString()}</span></div><div className="flex justify-between text-slate-600"><span className="flex items-center gap-1"><Truck className="w-3.5 h-3.5" /> Estimated shipping</span><span>{shipping === 0 ? "GH₵0" : `GH₵${shipping}`}</span></div></div>
            <div className="flex justify-between items-center py-4"><span className="font-semibold">Estimated total</span><span className="font-display text-2xl text-slate-900">GH₵{estimatedTotal.toLocaleString()}</span></div>
            <p className="mb-4 text-xs leading-5 text-slate-500">The server confirms current prices, delivery charges and available stock before Paystack checkout. The final amount is shown on the secure payment page.</p>
            {user ? <div className="space-y-3"><div className="bg-slate-50 rounded-lg p-3 text-sm"><p className="font-medium text-slate-900">{user.firstName} {user.lastName}</p><p className="text-slate-600 text-xs">{user.email}</p></div><textarea value={deliveryAddress} onChange={(event) => setDeliveryAddress(event.target.value)} placeholder="Full delivery address, house number, area and landmark" rows={3} maxLength={500} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm resize-y" />{payError && <div role="alert" className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm"><AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /><span>{payError}</span></div>}<button onClick={handlePay} disabled={paying || !deliveryAddress.trim()} className="w-full py-3.5 rounded-lg bg-[#3B241A] hover:bg-[#68432F] text-white font-semibold disabled:opacity-50 flex items-center justify-center gap-2"><CreditCard className="w-4 h-4" />{paying ? "Preparing secure checkout…" : "Continue to secure payment"}</button></div> : <div className="space-y-3"><p className="text-sm text-slate-600 text-center">Sign in to checkout.</p><Link href="/auth/signin" className="w-full py-3.5 rounded-lg bg-[#3B241A] text-white font-semibold flex items-center justify-center gap-2"><LogIn className="w-4 h-4" /> Sign in to checkout</Link></div>}
            <div className="mt-4 flex items-center gap-2 text-xs text-slate-500"><Shield className="w-3.5 h-3.5" /> Payment is processed by Paystack. We verify the transaction on our server.</div>
          </div></div>
        </div>
      </div>
    </div>
  );
}
