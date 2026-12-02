"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Star, ChevronLeft, ChevronRight, Eye, ShoppingCart, Check } from "lucide-react";
import type { Product, Category } from "@/lib/products";
import { toNum } from "@/lib/priceScale";
import { addToCart } from "@/lib/cartStorage";
import ProductQuickView from "@/components/marketplace/ProductQuickView";
import Reveal from "@/components/anim/Reveal";

const ghs = (n: number) => `GH₵${n.toLocaleString()}`;

/**
 * Horizontal, drag-scrollable product showcase.
 *
 * Everything rendered here is REAL inventory: products come straight from
 * `@/lib/products` (the same source the marketplace page and detail pages
 * use), so names, prices, images, ratings and stock all match the catalogue.
 * Nothing is faked or duplicated — no placeholder items.
 *
 * Clicking a card opens the animated quick-view, which is wired to the real
 * cart. "Add to cart" from the card itself writes to the same cart store the
 * header badge listens to.
 */
export default function ShowcaseRail({ products, categories }: { products: Product[]; categories: Category[] }) {
  const [active, setActive] = useState<string>("all");
  const [quick, setQuick] = useState<Product | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);
  const railRef = useRef<HTMLDivElement>(null);

  const list = useMemo(() => {
    const base = active === "all" ? products : products.filter((p) => p.category === active);
    // Prefer products that actually have an image, then newest-ish by sold.
    return [...base].sort((a, b) => toNum(b.sold) - toNum(a.sold)).slice(0, 18);
  }, [active, products]);

  const scrollBy = (dir: 1 | -1) => {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.round(el.clientWidth * 0.8), behavior: "smooth" });
  };

  const quickAdd = (p: Product) => {
    addToCart({
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: parseFloat(p.price) || 0,
      quantity: 1,
      image: p.images?.[0] ?? "",
    });
    setAddedId(p.id);
    window.setTimeout(() => setAddedId((v) => (v === p.id ? null : v)), 1600);
  };

  return (
    <section className="py-20 bg-white border-t border-[#DCCBB5] overflow-hidden">
      <div className="container mx-auto px-4">
        {/* Header */}
        <Reveal variant="fade-up" className="flex flex-wrap items-end justify-between gap-6 mb-9">
          <div>
            <p className="text-[#A8794E] font-semibold text-xs uppercase tracking-[0.3em] mb-3">
              Marketplace picks
            </p>
            <h2 className="text-3xl md:text-5xl font-black text-[#3B241A] tracking-tight">
              Featured Products
            </h2>
            <p className="text-[#3B241A]/70 mt-3 max-w-xl text-base">
              Live catalogue prices and stock — add anything to your cart in one tap.
            </p>
          </div>

          {/* Desktop arrows */}
          <div className="hidden md:flex items-center gap-2">
            <button
              onClick={() => scrollBy(-1)}
              aria-label="Scroll products left"
              className="w-11 h-11 rounded-full border border-[#DCCBB5] grid place-items-center text-[#3B241A]/75 hover:bg-[#3B241A] hover:text-[#F5EBDD] hover:border-[#3B241A] transition-all active:scale-95"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => scrollBy(1)}
              aria-label="Scroll products right"
              className="w-11 h-11 rounded-full border border-[#DCCBB5] grid place-items-center text-[#3B241A]/75 hover:bg-[#3B241A] hover:text-[#F5EBDD] hover:border-[#3B241A] transition-all active:scale-95"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </Reveal>

        {/* Category chips */}
        <Reveal variant="fade-up" delay={0.05} className="mb-8 -mx-4 px-4 overflow-x-auto scrollbar-hide">
          <div className="flex items-center gap-2 w-max">
            <Chip active={active === "all"} onClick={() => setActive("all")}>
              All products
            </Chip>
            {categories.map((c) => (
              <Chip key={c.id} active={active === c.id} onClick={() => setActive(c.id)}>
                {c.name}
              </Chip>
            ))}
          </div>
        </Reveal>

        {/* Rail */}
        <div
          ref={railRef}
          className="flex gap-5 overflow-x-auto pb-4 -mx-4 px-4 snap-x snap-mandatory scrollbar-hide cursor-grab active:cursor-grabbing"
        >
          {list.map((p, i) => {
            const price = parseFloat(p.price) || 0;
            const compare = p.comparePrice ? parseFloat(p.comparePrice) : 0;
            const out = (p.inStock ?? 0) <= 0;
            const added = addedId === p.id;
            return (
              <Reveal
                key={p.id}
                variant="fade-up"
                delay={Math.min(i, 6) * 0.06}
                duration={0.7}
                className="w-[248px] sm:w-[276px] shrink-0 snap-start"
              >
                <article className="group relative h-full rounded-2xl bg-white border border-[#DCCBB5] overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_22px_46px_-20px_rgba(15,23,42,0.32)] hover:border-[#DCCBB5]">
                  {/* Image */}
                  <button
                    onClick={() => setQuick(p)}
                    aria-label={`Quick view ${p.name}`}
                    className="relative block w-full aspect-square overflow-hidden bg-[#DCCBB5]/50"
                  >
                    {p.images?.[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.images[0]}
                        alt={p.name}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.08]"
                      />
                    ) : (
                      <div className="w-full h-full grid place-items-center text-[#3B241A]/50 text-xs px-4 text-center">
                        Image unavailable — upload in Admin
                      </div>
                    )}

                    {/* Hover veil + quick view prompt */}
                    <span className="absolute inset-0 bg-[#3B241A]/0 transition-colors duration-300 group-hover:bg-[#3B241A]/45" />
                    <span className="absolute inset-x-0 bottom-0 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out bg-gradient-to-t from-[#3B241A]/85 to-transparent p-3 flex items-center justify-center gap-1.5 text-white text-xs font-semibold">
                      <Eye className="w-4 h-4" /> Quick view
                    </span>

                    {out && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#3B241A]/90 text-[#F5EBDD] text-[11px] font-bold">
                        Out of stock
                      </span>
                    )}
                    {!out && compare > price && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#3B241A] text-[#F5EBDD] text-[11px] font-bold">
                        -{Math.round(((compare - price) / compare) * 100)}%
                      </span>
                    )}
                  </button>

                  {/* Body */}
                  <div className="p-4">
                    <div className="flex items-center gap-1.5 text-xs text-[#3B241A]/70 mb-2">
                      <Star className="w-3.5 h-3.5 text-[#A8794E] fill-[#A8794E]" />
                      <strong className="text-[#3B241A]">{p.rating.toFixed(1)}</strong>
                      <span>({p.reviews})</span>
                    </div>

                    <Link
                      href={`/marketplace/${p.slug}`}
                      className="block text-[15px] font-semibold text-[#3B241A] leading-snug line-clamp-2 min-h-[42px] hover:text-[#A8794E] transition-colors"
                    >
                      {p.name}
                    </Link>

                    <div className="mt-2.5 flex items-baseline gap-2">
                      <span className="font-black text-lg text-[#3B241A] tabular-nums">{ghs(price)}</span>
                      {compare > price && (
                        <span className="text-sm text-[#3B241A]/50 line-through tabular-nums">{ghs(compare)}</span>
                      )}
                    </div>

                    <button
                      onClick={() => quickAdd(p)}
                      disabled={out}
                      className={`mt-3.5 w-full h-10 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed ${
                        added ? "bg-emerald-600 text-white" : "bg-[#3B241A] text-[#F5EBDD] hover:bg-[#A8794E]"
                      }`}
                    >
                      {added ? (
                        <>
                          <Check className="w-4 h-4" /> Added
                        </>
                      ) : (
                        <>
                          <ShoppingCart className="w-4 h-4" /> Add to cart
                        </>
                      )}
                    </button>
                  </div>
                </article>
              </Reveal>
            );
          })}

          {list.length === 0 && (
            <div className="w-full py-16 text-center text-[#3B241A]/70">
              No products in this category yet.
            </div>
          )}
        </div>

        <Reveal variant="fade-up" delay={0.1} className="mt-9 text-center">
          <Link
            href="/marketplace"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-[#3B241A] text-[#F5EBDD] font-bold hover:bg-[#A8794E] transition-all hover:-translate-y-0.5 shadow-lg"
          >
            Browse full marketplace <ArrowRightIcon />
          </Link>
        </Reveal>
      </div>

      <ProductQuickView product={quick} open={quick !== null} onClose={() => setQuick(null)} />
    </section>
  );
}

function ArrowRightIcon() {
  return <ChevronRight className="w-4 h-4" />;
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap border transition-all duration-200 active:scale-95 ${
        active
          ? "bg-[#3B241A] text-[#F5EBDD] border-[#3B241A] shadow-md"
          : "bg-white text-[#3B241A]/75 border-[#DCCBB5] hover:border-[#A8794E] hover:text-[#3B241A]"
      }`}
    >
      {children}
    </button>
  );
}
