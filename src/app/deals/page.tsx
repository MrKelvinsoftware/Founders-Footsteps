import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Deals & Offers — Founders & Footsteps",
  description: "Exclusive deals on travel, marketplace products, and services. Check back for new offers.",
};

export default function DealsPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <section className="bg-slate-900 text-white">
        <div className="container mx-auto px-4 py-14">
          <p className="text-[11px] uppercase tracking-[0.28em] text-amber-400 font-semibold mb-2">Special Offers</p>
          <h1 className="font-display text-4xl font-bold leading-tight mb-3">Deals &amp; Promotions</h1>
          <p className="text-slate-400 text-base">Exclusive offers on travel packages, marketplace products, and services.</p>
        </div>
      </section>
      <div className="container mx-auto px-4 py-16 text-center max-w-lg">
        <p className="text-slate-500 text-sm mb-6">New deals are added regularly. Check back soon for amazing offers on travel packages, products, and services.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/marketplace" className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors">Browse Marketplace</Link>
          <Link href="/services/travel-trips" className="px-5 py-2.5 rounded-lg border border-slate-200 text-slate-700 font-semibold text-sm hover:bg-slate-100 transition-colors">View Travel Packages</Link>
        </div>
      </div>
    </div>
  );
}
