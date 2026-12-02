"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import Link from "next/link";
import {
  Search, Sparkles, TrendingUp, SlidersHorizontal, X,
  ShoppingBag, Tag, Star, ChevronRight,
} from "lucide-react";
import type { Product, Category } from "@/lib/products";
import MarketplaceCard from "./MarketplaceCard";
import {
  toNum, priceCeiling, posToPrice, priceToPos, SLIDER_STEPS, PRICE_FLOOR, PRICE_PRESETS,
} from "@/lib/priceScale";

type Sort = "featured" | "price-asc" | "price-desc" | "rating" | "selling";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export default function MarketplaceClient({
  products: serverProducts,
  categories,
}: {
  products: Product[];
  categories: Category[];
}) {
  const products = serverProducts;

  const [query, setQuery] = useState("");
  // Seed the search box from ?q= on mount so external entry points — the
  // account page's search bar, shared links — land here with the term applied.
  // Deferred to an effect to avoid an SSR/hydration mismatch.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setQuery(q);
  }, []);
  const [activeCat, setActiveCat] = useState<string>("all");
  const [sort, setSort] = useState<Sort>("featured");
  // Price cap. `null` means "no limit" — the default — so nothing is hidden
  // until the shopper actually narrows the range. The ceiling is derived from
  // the live catalogue instead of a hard-coded 20,000, which used to remove
  // 17 products (all of Heavy Machinery) before sorting could run.
  const ceiling = useMemo(() => priceCeiling(products.map((p) => toNum(p.price))), [products]);
  const [priceCap, setPriceCap] = useState<number | null>(null);
  const maxPrice = priceCap ?? ceiling;
  const setMaxPrice = useCallback(
    (v: number) => setPriceCap(v >= ceiling ? null : Math.max(PRICE_FLOOR, v)),
    [ceiling],
  );
  const [activeLetter, setActiveLetter] = useState<string>("all");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // ── Hero slideshow ────────────────────────────────────────────
  const heroImgs = useMemo(
    () => products.filter((p) => p.images?.[0]).slice(0, 6).map((p) => p.images[0]),
    [products],
  );
  const [slide, setSlide] = useState(0);
  useEffect(() => {
    if (heroImgs.length < 2) return;
    const id = setInterval(() => setSlide((s) => (s + 1) % heroImgs.length), 4200);
    return () => clearInterval(id);
  }, [heroImgs.length]);

  // ── Deal of the day ───────────────────────────────────────────
  const hotDeals = useMemo(() => products.filter((p) => p.comparePrice).slice(0, 4), [products]);
  const [dealIdx, setDealIdx] = useState(0);
  useEffect(() => {
    if (hotDeals.length === 0) return;
    const id = setInterval(() => setDealIdx((i) => (i + 1) % hotDeals.length), 5000);
    return () => clearInterval(id);
  }, [hotDeals.length]);

  // ── Which letters have products ───────────────────────────────
  const lettersWithProducts = useMemo(() => {
    const set = new Set<string>();
    const source = activeCat === "all" ? products : products.filter((p) => p.category === activeCat);
    for (const p of source) {
      const first = p.name[0]?.toUpperCase();
      if (first && /[A-Z]/.test(first)) set.add(first);
    }
    return set;
  }, [products, activeCat]);

  // ── Filtered list ─────────────────────────────────────────────
  const filtered = useMemo(() => {
    let list = products;

    // Category
    if (activeCat !== "all") list = list.filter((p) => p.category === activeCat);

    // Text search
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.description ?? "").toLowerCase().includes(q) ||
          (p.brand && p.brand.toLowerCase().includes(q)),
      );
    }

    // Alphabet letter
    if (activeLetter !== "all") {
      list = list.filter((p) => p.name[0]?.toUpperCase() === activeLetter);
    }

    // Price cap — only applied when the shopper has actually set one.
    if (priceCap !== null) list = list.filter((p) => toNum(p.price) <= priceCap);

    // Sort. Every comparator uses toNum() (never NaN) and falls back to the
    // product name, so ties resolve identically every render instead of
    // shuffling — a NaN/0 comparator result is what makes a sort look broken.
    const byName = (a: Product, b: Product) => a.name.localeCompare(b.name);
    switch (sort) {
      case "price-asc":
        list = [...list].sort((a, b) => toNum(a.price) - toNum(b.price) || byName(a, b));
        break;
      case "price-desc":
        list = [...list].sort((a, b) => toNum(b.price) - toNum(a.price) || byName(a, b));
        break;
      case "rating":
        list = [...list].sort(
          (a, b) => toNum(b.rating) - toNum(a.rating) || toNum(b.reviews) - toNum(a.reviews) || byName(a, b),
        );
        break;
      case "selling":
        list = [...list].sort((a, b) => toNum(b.sold) - toNum(a.sold) || byName(a, b));
        break;
    }
    return list;
  }, [products, activeCat, query, activeLetter, sort, priceCap]);

  const trending = useMemo(() => [...products].sort((a, b) => toNum(b.sold) - toNum(a.sold)).slice(0, 4), [products]);
  const featuredDeal = hotDeals[dealIdx];

  const hasFilters = query || activeCat !== "all" || activeLetter !== "all" || priceCap !== null;

  const reset = useCallback(() => {
    setQuery("");
    setActiveCat("all");
    setSort("featured");
    setPriceCap(null);
    setActiveLetter("all");
  }, []);

  const handleCatClick = (id: string) => {
    setActiveCat(id);
    setActiveLetter("all"); // reset letter when changing category
    document.getElementById("grid")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleLetterClick = (letter: string) => {
    setActiveLetter((prev) => (prev === letter ? "all" : letter));
    document.getElementById("grid")?.scrollIntoView({ behavior: "smooth" });
  };

  // ── Sidebar ───────────────────────────────────────────────────
  // A render function, not a nested component. Defining a component inside
  // render gives it a brand-new type every render, so React unmounts and
  // remounts it (dropping any state) on every parent update.
  const renderSidebar = () => (
    <div className="space-y-8">
      {/* Categories */}
      <div>
        <h3 className="font-display text-lg text-slate-900 mb-4 flex items-center gap-2">
          <ShoppingBag className="w-4 h-4" /> Categories
        </h3>
        <div className="space-y-1">
          <button
            onClick={() => handleCatClick("all")}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-all ${
              activeCat === "all"
                ? "bg-slate-900 text-white shadow-md"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <span className="font-medium flex items-center gap-2">
              <span>🛍️</span> All products
            </span>
            <span className={`text-xs px-1.5 py-0.5 rounded-full ${activeCat === "all" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-500"}`}>
              {products.length}
            </span>
          </button>
          {categories.map((c) => {
            const count = products.filter((p) => p.category === c.id).length;
            const active = activeCat === c.id;
            return (
              <button
                key={c.id}
                onClick={() => handleCatClick(c.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-all ${
                  active ? "bg-slate-900 text-white shadow-md" : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span className="flex items-center gap-2 font-medium">
                  <span>{c.icon}</span>{c.name}
                </span>
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${active ? "bg-white/20 text-white" : "bg-slate-200 text-slate-500"}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Price range — logarithmic, so a GH₵300 accessory and a GH₵1.8M
          loader are both reachable. Right edge = no limit. */}
      <div>
        <h3 className="font-display text-lg text-slate-900 mb-4 flex items-center gap-2">
          <Tag className="w-4 h-4" /> Max price
        </h3>
        <input
          type="range"
          min={0}
          max={SLIDER_STEPS}
          step={1}
          value={priceToPos(maxPrice, ceiling)}
          onChange={(e) => setMaxPrice(posToPrice(parseInt(e.target.value, 10), ceiling))}
          aria-label="Maximum price"
          className="w-full accent-orange-500"
        />
        <div className="flex justify-between text-xs text-slate-500 mt-1">
          <span>GH₵{PRICE_FLOOR.toLocaleString()}</span>
          <span className="font-semibold text-slate-900">
            {priceCap === null ? "Any price" : `GH₵${maxPrice.toLocaleString()}`}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5 mt-3">
          {PRICE_PRESETS.filter((v) => v < ceiling).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setMaxPrice(v)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                priceCap === v
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
              }`}
            >
              Under {v.toLocaleString()}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPriceCap(null)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
              priceCap === null
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
            }`}
          >
            Any price
          </button>
        </div>
      </div>

      {/* Clear filters */}
      {hasFilters && (
        <button
          onClick={reset}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-red-50 hover:border-red-200 hover:text-red-600 text-sm font-medium transition-colors"
        >
          <X className="w-3.5 h-3.5" /> Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#fafaf7] relative">
      {/* ── Hero ─────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-slate-900 text-white">
        <div className="absolute inset-0">
          {heroImgs.map((src, i) => (
            <div key={i} className="absolute inset-0 transition-opacity duration-[1800ms] ease-in-out" style={{ opacity: i === slide ? 1 : 0 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="w-full h-full object-cover" style={{ transform: i === slide ? "scale(1.08)" : "scale(1)", transition: "transform 6s ease-out" }} />
            </div>
          ))}
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/70 to-slate-950/40" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
        </div>

        <div className="relative container mx-auto px-4 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-10 items-center">
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em] text-orange-300 font-semibold mb-4 flex items-center gap-2">
              <span className="w-6 h-[1px] bg-orange-400" /> Marketplace · {products.length} items
            </p>
            <h1 className="font-display text-4xl md:text-5xl leading-tight mb-5">
              Everything you need,<br /><em className="text-orange-400 not-italic">delivered today.</em>
            </h1>
            <p className="text-white/80 text-lg max-w-lg leading-relaxed">
              Phones, laptops, TVs, heavy machinery, kitchen appliances — one trusted catalogue.
            </p>

            <div className="mt-8 relative max-w-xl">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text" value={query} onChange={(e) => setQuery(e.target.value)}
                placeholder="Search brands, products, categories…"
                className="w-full pl-14 pr-28 py-4 rounded-full bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none ring-2 ring-transparent focus:ring-orange-400 transition text-base"
                onKeyDown={(e) => e.key === "Enter" && document.getElementById("grid")?.scrollIntoView({ behavior: "smooth" })}
              />
              <button
                onClick={() => document.getElementById("grid")?.scrollIntoView({ behavior: "smooth" })}
                className="absolute right-2 top-1/2 -translate-y-1/2 px-5 py-2.5 rounded-full bg-slate-900 text-white text-sm font-semibold hover:bg-orange-500 transition-colors"
              >
                Search
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-white/60">Popular:</span>
              {["iPhone 16", "MacBook", "Air Fryer", "Wheel Loader", "Samsung TV"].map((s) => (
                <button key={s} onClick={() => { setQuery(s); setActiveLetter("all"); document.getElementById("grid")?.scrollIntoView({ behavior: "smooth" }); }}
                  className="px-3 py-1 rounded-full bg-white/10 text-white hover:bg-orange-500 transition-colors backdrop-blur-sm border border-white/10">
                  {s}
                </button>
              ))}
            </div>

            <div className="mt-8 flex items-center gap-1.5">
              {heroImgs.map((_, i) => (
                <button key={i} onClick={() => setSlide(i)} aria-label={`Slide ${i + 1}`} className={`h-1 rounded-full transition-all ${i === slide ? "w-10 bg-orange-400" : "w-3 bg-white/30"}`} />
              ))}
            </div>
          </div>

          {featuredDeal && (
            <Link href={`/marketplace/${featuredDeal.slug}`} className="group relative block rounded-3xl overflow-hidden bg-black/40 backdrop-blur-md border border-white/10 text-white shadow-2xl aspect-[4/5] lg:aspect-square">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={featuredDeal.images[0]} alt={featuredDeal.name} className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-700" />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
              <div className="absolute top-5 left-5">
                <span className="px-3 py-1 rounded-full bg-orange-500 text-white text-[10px] font-bold uppercase tracking-widest inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Deal of the day
                </span>
              </div>
              <div className="absolute bottom-0 left-0 right-0 p-6">
                <p className="text-xs uppercase tracking-widest text-orange-300 mb-2">{featuredDeal.brand}</p>
                <h3 className="font-display text-2xl mb-3 leading-tight">{featuredDeal.name}</h3>
                <div className="flex items-baseline gap-3 mb-4">
                  <span className="font-display text-3xl">GH₵{parseFloat(featuredDeal.price).toLocaleString()}</span>
                  {featuredDeal.comparePrice && <span className="text-white/50 line-through">GH₵{parseFloat(featuredDeal.comparePrice).toLocaleString()}</span>}
                </div>
                <div className="flex items-center gap-1.5">
                  {hotDeals.map((_, i) => (
                    <button key={i} onClick={(e) => { e.preventDefault(); setDealIdx(i); }} className={`h-1 rounded-full transition-all ${i === dealIdx ? "w-8 bg-orange-400" : "w-3 bg-white/30"}`} aria-label={`Deal ${i + 1}`} />
                  ))}
                </div>
              </div>
            </Link>
          )}
        </div>

        {/* Trending marquee */}
        <div className="relative border-t border-white/10 bg-black/40 backdrop-blur-sm overflow-hidden">
          <div className="flex gap-12 whitespace-nowrap py-3 text-sm animate-marquee">
            {[...trending, ...trending, ...trending].map((p, i) => (
              <span key={i} className="flex items-center gap-2 text-white/80">
                <TrendingUp className="w-3.5 h-3.5 text-orange-400" />
                <span className="font-medium text-white">{p.name}</span>
                <span className="text-white/40">·</span>
                <span className="text-orange-300">GH₵{parseFloat(p.price).toLocaleString()}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── A–Z Alphabet Bar ─────────────────────────────────────── */}
      <div className="sticky top-16 z-30 bg-white border-b border-slate-200 shadow-sm">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-1 py-2 overflow-x-auto scrollbar-hide">
            <button
              onClick={() => handleLetterClick("all")}
              className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeLetter === "all"
                  ? "bg-slate-900 text-white"
                  : "text-slate-500 hover:bg-slate-100"
              }`}
            >
              ALL
            </button>
            <div className="w-px h-5 bg-slate-200 mx-1 flex-shrink-0" />
            {ALPHABET.map((letter) => {
              const hasItems = lettersWithProducts.has(letter);
              const active = activeLetter === letter;
              return (
                <button
                  key={letter}
                  onClick={() => hasItems && handleLetterClick(letter)}
                  disabled={!hasItems}
                  title={hasItems ? `Products starting with ${letter}` : `No products starting with ${letter}`}
                  className={`flex-shrink-0 w-8 h-8 rounded-lg text-xs font-bold transition-all ${
                    active
                      ? "bg-orange-500 text-white shadow-md scale-110"
                      : hasItems
                      ? "text-slate-700 hover:bg-orange-50 hover:text-orange-600 bg-white border border-slate-200"
                      : "text-slate-300 cursor-not-allowed bg-slate-50"
                  }`}
                >
                  {letter}
                </button>
              );
            })}
          </div>
          {activeLetter !== "all" && (
            <div className="pb-2 flex items-center gap-2">
              <span className="text-xs text-slate-500">
                Showing products starting with
                <strong className="text-slate-900 ml-1">&ldquo;{activeLetter}&rdquo;</strong>
                <span className="ml-1 text-orange-600">— {filtered.length} result{filtered.length !== 1 ? "s" : ""}</span>
              </span>
              <button onClick={() => setActiveLetter("all")} className="text-xs text-slate-400 hover:text-red-500 flex items-center gap-0.5">
                <X className="w-3 h-3" /> clear
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Body ─────────────────────────────────────────────────── */}
      <div className="container mx-auto px-4 py-10 grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-8 overflow-hidden">

        {/* Desktop sidebar — sticky, does NOT scroll with page */}
        <aside className="hidden lg:block">
          <div className="sticky top-20 max-h-[calc(100vh-5rem)] overflow-y-auto scrollbar-hide">
            {renderSidebar()}
          </div>
        </aside>

        {/* Mobile filter button */}
        <div className="lg:hidden fixed bottom-6 right-6 z-40">
          <button
            onClick={() => setMobileFiltersOpen(true)}
            className="flex items-center gap-2 px-5 py-3 rounded-full bg-slate-900 text-white shadow-xl font-semibold text-sm"
          >
            <SlidersHorizontal className="w-4 h-4" /> Filters
            {hasFilters && <span className="w-5 h-5 rounded-full bg-orange-500 text-white text-[10px] font-bold flex items-center justify-center">!</span>}
          </button>
        </div>

        {/* Mobile filters drawer */}
        {mobileFiltersOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-black/40" onClick={() => setMobileFiltersOpen(false)} />
            <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl p-6 max-h-[85vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display text-xl text-slate-900">Filters</h2>
                <button onClick={() => setMobileFiltersOpen(false)} className="p-2 rounded-xl hover:bg-slate-100"><X className="w-5 h-5" /></button>
              </div>
              {renderSidebar()}
              <button onClick={() => setMobileFiltersOpen(false)} className="mt-6 w-full py-3.5 rounded-xl bg-slate-900 text-white font-semibold">
                Show {filtered.length} results
              </button>
            </div>
          </div>
        )}

        <main id="grid">
          {/* Header row */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-200">
            <div className="flex items-baseline gap-3 flex-wrap">
              <h2 className="font-display text-2xl text-slate-900">
                {activeLetter !== "all"
                  ? `Products — "${activeLetter}"`
                  : activeCat === "all"
                  ? "All products"
                  : categories.find((c) => c.id === activeCat)?.name}
              </h2>
              <span className="text-sm text-slate-500">
                {filtered.length} item{filtered.length !== 1 ? "s" : ""}
                {query && <> matching <strong className="text-slate-900">&ldquo;{query}&rdquo;</strong></>}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-slate-500" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 focus:outline-none focus:border-orange-500"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: low → high</option>
                <option value="price-desc">Price: high → low</option>
                <option value="rating">Top rated</option>
                <option value="selling">Best selling</option>
              </select>
            </div>
          </div>

          {/* Active filters chips */}
          {hasFilters && (
            <div className="flex flex-wrap gap-2 mb-5">
              {activeCat !== "all" && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 text-white text-xs font-medium">
                  {categories.find((c) => c.id === activeCat)?.icon} {categories.find((c) => c.id === activeCat)?.name}
                  <button onClick={() => setActiveCat("all")} className="hover:text-orange-300"><X className="w-3 h-3" /></button>
                </span>
              )}
              {activeLetter !== "all" && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500 text-white text-xs font-medium">
                  Letter: {activeLetter}
                  <button onClick={() => setActiveLetter("all")} className="hover:text-orange-200"><X className="w-3 h-3" /></button>
                </span>
              )}
              {query && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-600 text-white text-xs font-medium">
                  &ldquo;{query}&rdquo;
                  <button onClick={() => setQuery("")} className="hover:text-blue-200"><X className="w-3 h-3" /></button>
                </span>
              )}
              {priceCap !== null && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-medium">
                  ≤ GH₵{maxPrice.toLocaleString()}
                  <button onClick={() => setPriceCap(null)} aria-label="Clear price limit" className="hover:text-emerald-200"><X className="w-3 h-3" /></button>
                </span>
              )}
              <button onClick={reset} className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-slate-300 text-slate-600 text-xs hover:bg-red-50 hover:border-red-300 hover:text-red-600">
                <X className="w-3 h-3" /> Clear all
              </button>
            </div>
          )}

          {/* Trending row — only on default view */}
          {activeCat === "all" && !query && activeLetter === "all" && (
            <div className="mb-10">
              <h3 className="font-display text-xl text-slate-900 flex items-center gap-2 mb-4">
                <TrendingUp className="w-5 h-5 text-orange-500" /> Trending now
              </h3>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {trending.map((p, i) => (
                  <Link key={p.id} href={`/marketplace/${p.slug}`}
                    className="group relative bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-xl hover:-translate-y-0.5 transition-all">
                    <div className="absolute top-2 left-2 z-10 w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center">#{i + 1}</div>
                    <div className="aspect-square overflow-hidden bg-slate-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    </div>
                    <div className="p-3">
                      <p className="text-sm font-semibold text-slate-900 line-clamp-1">{p.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                        <Star className="w-3 h-3 fill-orange-400 text-orange-400" /> {p.rating} · {p.sold.toLocaleString()} sold
                      </p>
                      <p className="text-orange-600 font-bold mt-1">GH₵{parseFloat(p.price).toLocaleString()}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Letter jump nav when letter is active */}
          {activeLetter !== "all" && filtered.length > 0 && (
            <div className="mb-6 p-4 bg-orange-50 border border-orange-200 rounded-2xl flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-orange-500 text-white flex items-center justify-center font-display text-2xl font-bold flex-shrink-0">
                {activeLetter}
              </div>
              <div>
                <p className="font-semibold text-slate-900">{filtered.length} products starting with &ldquo;{activeLetter}&rdquo;</p>
                <p className="text-sm text-slate-600">
                  {activeCat !== "all" && `in ${categories.find((c) => c.id === activeCat)?.name} · `}
                  Sorted by {sort === "featured" ? "featured" : sort === "price-asc" ? "price (low)" : sort === "price-desc" ? "price (high)" : sort === "rating" ? "rating" : "best selling"}
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-orange-400 ml-auto" />
            </div>
          )}

          {/* Empty state */}
          {filtered.length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-slate-300 py-20 text-center">
              <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="font-display text-2xl text-slate-900 mb-2">
                {activeLetter !== "all"
                  ? `No products start with "${activeLetter}"`
                  : "Nothing matches that search"}
              </p>
              <p className="text-slate-500 max-w-sm mx-auto mb-6">
                {activeLetter !== "all"
                  ? "Try a different letter or browse all products."
                  : "Try a different keyword or widen the price range."}
              </p>
              <button onClick={reset} className="px-5 py-2.5 rounded-full bg-slate-900 text-white text-sm font-semibold hover:bg-orange-500 transition-colors">
                Show all products
              </button>
            </div>
          ) : (
            <div key={`${activeCat}-${query}-${sort}-${maxPrice}-${activeLetter}`}
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filtered.map((p, i) => (
                <div key={p.id} className="animate-rise" style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}>
                  <MarketplaceCard product={p} />
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
