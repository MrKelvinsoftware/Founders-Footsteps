import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Destinations — Founders & Footsteps Travel",
  description: "Explore travel destinations offered by Founders & Footsteps. Book a trip today.",
};

export const dynamic = "force-dynamic";

export default function DestinationsPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <section className="relative h-72 flex items-center overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=1920&q=80')" }}
        >
          <div className="absolute inset-0 bg-slate-900/70" />
        </div>
        <div className="relative z-10 container mx-auto px-4">
          <p className="text-[11px] uppercase tracking-[0.28em] text-amber-400 font-semibold mb-2">Travel</p>
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">Explore Destinations</h1>
          <p className="text-slate-300 text-sm max-w-xl">Discover breathtaking destinations through our curated travel packages.</p>
        </div>
      </section>
      <section className="container mx-auto px-4 py-16 text-center max-w-lg">
        <p className="text-slate-500 text-sm mb-6">Our travel team curates destinations and packages regularly. Browse available trips on our travel page.</p>
        <Link href="/services/travel-trips" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors">
          View Travel Packages
        </Link>
      </section>
    </div>
  );
}
