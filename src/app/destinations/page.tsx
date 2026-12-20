"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MapPin, ArrowRight } from "lucide-react";

type Destination = { id: string; name: string; slug: string; country: string; description: string; image: string; gallery?: string[]; startingPrice?: string; isPopular?: boolean; isFeatured?: boolean };

export default function DestinationsPage() {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    fetch("/api/cms?slug=destinations", { cache: "no-store" }).then((response) => response.json()).then((json) => {
      if (active && json?.ok && Array.isArray(json?.data?.content)) {
        setDestinations(json.data.content.filter((item: Destination) => item && typeof item.id === "string" && item.name && item.country && item.description && item.image));
      }
    }).catch(() => { if (active) setDestinations([]); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const featured = useMemo(() => destinations.filter((destination) => destination.isFeatured), [destinations]);

  return <main className="min-h-screen bg-[#f7f3ed]">
    <section className="bg-[#3B241A] px-4 py-16 text-center text-[#F8EFE3]"><p className="text-xs uppercase tracking-[0.3em] text-[#D4B38C]">Travel desk</p><h1 className="mt-3 font-display text-4xl md:text-5xl">Destinations</h1><p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-[#E7D9C8]">Explore destinations selected and published by our travel team. Trip dates, inclusions and pricing are confirmed before booking.</p></section>
    <section className="mx-auto max-w-7xl px-4 py-12">
      {loading ? <p className="py-16 text-center text-slate-500">Loading destinations…</p> : destinations.length === 0 ? <div className="rounded-2xl border border-dashed border-[#d9c9b8] bg-white p-12 text-center"><MapPin className="mx-auto h-10 w-10 text-[#A8794E]" /><h2 className="mt-4 font-display text-2xl text-[#3B241A]">No destinations published yet</h2><p className="mt-2 text-sm text-slate-600">Our travel team will publish destination information here.</p><Link href="/contact" className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#3B241A] px-5 py-3 text-sm font-semibold text-white">Contact the travel team <ArrowRight className="h-4 w-4" /></Link></div> : <>
        {featured.length > 0 && <div className="mb-10"><h2 className="mb-5 font-display text-2xl text-[#3B241A]">Featured destinations</h2><div className="grid gap-6 md:grid-cols-2">{featured.map((item) => <DestinationCard key={item.id} item={item} />)}</div></div>}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{destinations.filter((item) => !item.isFeatured).map((item) => <DestinationCard key={item.id} item={item} />)}</div>
      </>}
    </section>
  </main>;
}

function DestinationCard({ item }: { item: Destination }) {
  const price = Number(item.startingPrice);
  return <article className="overflow-hidden rounded-2xl border border-[#e7ddd2] bg-white shadow-sm">
    <img src={item.image} alt={item.name} className="aspect-[4/3] w-full object-cover" />
    <div className="p-5"><p className="text-xs uppercase tracking-[0.2em] text-[#A8794E]">{item.country}</p><h2 className="mt-2 font-display text-xl text-[#3B241A]">{item.name}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{item.description}</p>
      {Number.isFinite(price) && price > 0 && <p className="mt-4 text-sm font-semibold text-[#A8794E]">Indicative starting price: GH₵{price.toLocaleString()}</p>}
      <Link href={`/services/travel-trips?destination=${encodeURIComponent(item.slug || item.name)}`} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#3B241A]">Enquire about this destination <ArrowRight className="h-4 w-4" /></Link>
    </div>
  </article>;
}
