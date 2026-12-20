"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

export default function PaymentCallbackPage() {
  const params = useSearchParams();
  const reference = params.get("reference") || params.get("trxref") || "";
  const [state, setState] = useState<"checking" | "success" | "review" | "failed">("checking");
  const [tracking, setTracking] = useState("");
  const [message, setMessage] = useState("Verifying your payment securely with Paystack…");

  useEffect(() => {
    let active = true;
    if (!reference) {
      setState("failed"); setMessage("A payment reference was not provided.");
      return;
    }
    fetch("/api/payments/verify", {
      method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference }),
    }).then(async (response) => {
      const json = await response.json();
      if (!response.ok || !json.ok) throw new Error(json.error || "We could not verify the payment.");
      if (!active) return;
      setTracking(json.trackingNumber || "");
      if (json.status === "payment_review") {
        setState("review"); setMessage("Payment was received. Your order needs a manual review before fulfilment.");
      } else {
        setState("success"); setMessage("Payment verified. Your order has been recorded.");
      }
    }).catch((error) => {
      if (!active) return;
      setState("failed"); setMessage(error instanceof Error ? error.message : "Payment verification failed.");
    });
    return () => { active = false; };
  }, [reference]);

  return <main className="min-h-[70vh] bg-slate-50 px-4 py-16 flex items-center justify-center">
    <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      {state === "checking" ? <Loader2 className="mx-auto h-12 w-12 animate-spin text-amber-600" /> : state === "failed" ? <AlertCircle className="mx-auto h-12 w-12 text-red-600" /> : <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />}
      <h1 className="mt-5 text-2xl font-bold text-slate-900">{state === "checking" ? "Checking payment" : state === "success" ? "Payment confirmed" : state === "review" ? "Payment received" : "Payment not confirmed"}</h1>
      <p className="mt-3 text-sm leading-6 text-slate-600">{message}</p>
      {tracking && <div className="mt-5 rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Order tracking reference</p><p className="mt-1 font-mono text-lg font-bold text-slate-900">{tracking}</p></div>}
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        {tracking && <Link href={`/track?tracking=${encodeURIComponent(tracking)}`} className="rounded-full bg-[#3B241A] px-5 py-3 text-sm font-semibold text-white">Track order</Link>}
        <Link href="/account" className="rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700">My account</Link>
        <Link href="/marketplace" className="rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700">Marketplace</Link>
      </div>
    </section>
  </main>;
}
