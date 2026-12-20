"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Tag, ArrowRight } from "lucide-react";

type Deal = { id: string; title: string; slug: string; description: string; image: string; originalPrice: string; dealPrice: string; discount: number; badge: string; startDate: string; endDate: string; isActive: boolean };

export default function DealsPage() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    fetch("/api/cms?slug=deals", { cache: "no-store" }).then((response) => response.json()).then((json) => {
      const content = json?.data?.content;
      const saved = Array.isArray(content?.custom) ? content.custom : [];
      const hidden = new Set(Array.isArray(content?.hidden) ? content.hidden : []);
      if (active && json?.ok) setDeals(saved.filter((deal: Deal) => deal && deal.id && !hidden.has(deal.id) && deal.isActive && deal.title && Number(deal.dealPrice) > 0));
    }).catch(() => { if (active) setDeals([]); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const visibleDeals = useMemo(() => {
    const now = new Date();
    return deals.filter((deal) => {
      const start = deal.startDate ? new Date(`${deal.startDate}T00:00:00`) : null;
      const end = deal.endDate ? new Date(`${deal.endDate}T23:59:59`) : null;
      return (!start || Number.isNaN(start.getTime()) || now >= start) && (!end || Number.isNaN(end.getTime()) || now <= end);
    });
  }, [deals]);

  return <main className="min-h-screen bg-[#f7f3ed]">
    <section className="bg-[#3B241A] px-4 py-16 text-center text-[#F8EFE3]"><p className="text-xs uppercase tracking-[0.3em] text-[#D4B38C]">Founders &amp; Footsteps</p><h1 className="mt-3 font-display text-4xl md:text-5xl">Current Offers</h1><p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-[#E7D9C8]">Offers published by our admin team. Each offer includes its own dates and terms.</p></section>
    <section className="mx-auto max-w-7xl px-4 py-12">
      {loading ? <p className="py-16 text-center text-slate-500">Loading offers…</p> : visibleDeals.length === 0 ? <div className="rounded-2xl border border-dashed border-[#d9c9b8] bg-white p-12 text-center"><Tag className="mx-auto h-10 w-10 text-[#A8794E]" /><h2 className="mt-4 font-display text-2xl text-[#3B241A]">No offers published right now</h2><p className="mt-2 text-sm text-slate-600">Please check back later.</p><Link href="/marketplace" className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#3B241A] px-5 py-3 text-sm font-semibold text-white">Browse marketplace <ArrowRight className="h-4 w-4" /></Link></div> : <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visibleDeals.map((deal) => <article key={deal.id} className="overflow-hidden rounded-2xl border border-[#e7ddd2] bg-white shadow-sm">
          {deal.image ? <img src={deal.image} alt={deal.title} className="aspect-[4/3] w-full object-cover" /> : <div className="aspect-[4/3] bg-[#eee4d8]" />}
          <div className="p-5"><div className="flex flex-wrap gap-2">{deal.badge && <span className="rounded-full bg-[#f3e8db] px-3 py-1 text-xs font-semibold text-[#70472f]">{deal.badge}</span>}{deal.discount > 0 && <span className="rounded-full bg-[#3B241A] px-3 py-1 text-xs font-semibold text-white">{deal.discount}% off</span>}</div>
            <h2 className="mt-3 font-display text-xl text-[#3B241A]">{deal.title}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{deal.description}</p>
            <div className="mt-4 flex items-baseline gap-3"><span className="text-xl font-bold text-[#A8794E]">GH₵{Number(deal.dealPrice).toLocaleString()}</span>{Number(deal.originalPrice) > Number(deal.dealPrice) && <span className="text-sm text-slate-400 line-through">GH₵{Number(deal.originalPrice).toLocaleString()}</span>}</div>
            <p className="mt-3 text-xs text-slate-500">{deal.endDate ? `Offer ends ${new Date(`${deal.endDate}T00:00:00`).toLocaleDateString()}` : "Contact us for offer details."}</p>
            <Link href="/contact" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#3B241A] hover:text-[#A8794E]">Enquire about this offer <ArrowRight className="h-4 w-4" /></Link>
          </div></article>)}
      </div>}
    </section>
  </main>;
}
