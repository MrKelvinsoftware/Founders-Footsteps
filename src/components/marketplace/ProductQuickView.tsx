"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { X, Star, Heart, ShoppingCart, Minus, Plus, Check, Truck, ShieldCheck, ChevronLeft, ChevronRight } from "lucide-react";
import { addToCart, toggleWishlist, isWishlisted, CART_EVENT, WISHLIST_EVENT } from "@/lib/cartStorage";
import { prefersReducedMotion } from "@/components/anim/motion";
import type { Product } from "@/lib/products";

type Props = {
  product: Product | null;
  open: boolean;
  onClose: () => void;
};

const ghs = (n: number) => `GH₵${n.toLocaleString()}`;

/**
 * Animated product quick-view.
 *
 * Opens as a floating side panel (bottom sheet on mobile) and is wired to the
 * REAL cart: `addToCart` writes to localStorage and fires CART_EVENT, which the
 * header already listens to, so the cart badge updates immediately.
 *
 * The variant list comes from the product's own `specs` field — nothing is
 * invented. Stock comes from the product record's `inStock`.
 */
export default function ProductQuickView({ product, open, onClose }: Props) {
  const [mounted, setMounted] = useState(false);
  const [idx, setIdx] = useState(0);
  const [spec, setSpec] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [wish, setWish] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Reset selection whenever a different product is opened.
  useEffect(() => {
    if (product) {
      setIdx(0);
      setQty(1);
      setAdded(false);
      setSpec(product.specs?.[0]?.value ?? null);
      setWish(isWishlisted(product.id));
    }
  }, [product]);

  useEffect(() => setMounted(true), []);

  // Lock page scroll + close on Escape while open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!product) return null;

  const images = product.images?.length ? product.images : [""];
  const price = parseFloat(product.price) || 0;
  const compare = product.comparePrice ? parseFloat(product.comparePrice) : 0;
  const stock = product.inStock ?? 0;
  const inStock = stock > 0;
  const reduced = prefersReducedMotion();

  const handleAdd = () => {
    addToCart({
      id: product.id,
      name: product.name,
      slug: product.slug,
      price,
      quantity: qty,
      image: images[idx] ?? "",
    });
    setAdded(true);
    window.dispatchEvent(new CustomEvent(CART_EVENT));
    window.setTimeout(() => setAdded(false), 1800);
  };

  const handleWish = () => {
    toggleWishlist(product.id);
    setWish(isWishlisted(product.id));
    window.dispatchEvent(new CustomEvent(WISHLIST_EVENT));
  };

  return (
    <div
      className={`fixed inset-0 z-[90] ${mounted && open ? "" : "pointer-events-none"}`}
      aria-hidden={!open}
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view: ${product.name}`}
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-slate-950/70 backdrop-blur-[3px] transition-opacity duration-500 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Panel — slides from the right on desktop, up from the bottom on mobile */}
      <div
        className={`absolute inset-x-0 bottom-0 sm:inset-y-0 sm:left-auto sm:right-0 sm:w-[min(560px,94vw)]
          max-h-[92vh] sm:max-h-none overflow-y-auto bg-white shadow-[0_-24px_60px_rgba(15,23,42,0.35)]
          transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)]
          ${open ? "translate-y-0 sm:translate-x-0" : "translate-y-full sm:translate-y-0 sm:translate-x-full"}`}
        style={reduced ? { transitionDuration: "1ms" } : undefined}
      >
        {/* Gallery */}
        <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
          {images[idx] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={images[idx]}
              alt={product.name}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full grid place-items-center text-slate-400 text-sm">
              Image unavailable
            </div>
          )}

          <button
            ref={closeRef}
            onClick={onClose}
            aria-label="Close quick view"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/90 backdrop-blur grid place-items-center text-slate-700 hover:bg-white hover:scale-105 active:scale-95 transition shadow-lg"
          >
            <X className="w-5 h-5" />
          </button>

          {images.length > 1 && (
            <>
              <button
                onClick={() => setIdx((i) => (i - 1 + images.length) % images.length)}
                aria-label="Previous image"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 grid place-items-center hover:bg-white transition shadow"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => setIdx((i) => (i + 1) % images.length)}
                aria-label="Next image"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 grid place-items-center hover:bg-white transition shadow"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          {!inStock && (
            <div className="absolute inset-0 bg-white/70 grid place-items-center">
              <span className="px-4 py-2 rounded-full bg-slate-900 text-white text-sm font-semibold">
                Out of stock
              </span>
            </div>
          )}
        </div>

        <div className="p-5 sm:p-7 space-y-5">
          {/* Title */}
          <div>
            {product.brand && (
              <p className="text-[11px] uppercase tracking-[0.2em] text-blue-600 font-semibold mb-1.5">
                {product.brand}
              </p>
            )}
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
              {product.name}
            </h2>
            <div className="flex items-center gap-3 mt-2 text-sm text-slate-500">
              <span className="flex items-center gap-1">
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                <strong className="text-slate-800">{product.rating.toFixed(1)}</strong>
                <span>({product.reviews})</span>
              </span>
              <span>·</span>
              <span>{product.sold.toLocaleString()} sold</span>
            </div>
          </div>

          {/* Price */}
          <div className="flex items-baseline gap-3">
            <span className="font-display text-3xl font-extrabold text-slate-900">{ghs(price)}</span>
            {compare > price && (
              <>
                <span className="text-lg text-slate-400 line-through">{ghs(compare)}</span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 text-xs font-bold">
                  -{Math.round(((compare - price) / compare) * 100)}%
                </span>
              </>
            )}
          </div>

          {/* Variants — straight from the product record */}
          {product.specs && product.specs.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
                {product.specs[0].label}
              </p>
              <div className="flex flex-wrap gap-2">
                {product.specs.map((s) => (
                  <button
                    key={s.value}
                    onClick={() => setSpec(s.value)}
                    className={`px-3.5 py-2 rounded-lg text-sm font-medium border transition-all ${
                      spec === s.value
                        ? "border-slate-900 bg-slate-900 text-white shadow-md"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"
                    }`}
                  >
                    {s.value}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Stock status — real inventory value */}
          <p className={`text-sm font-medium ${inStock ? "text-emerald-600" : "text-red-600"}`}>
            {inStock
              ? `✓ In stock — ${stock} available`
              : "Currently unavailable"}
          </p>

          {product.description && (
            <p className="text-sm text-slate-600 leading-relaxed">{product.description}</p>
          )}

          {/* Quantity + Add to cart */}
          <div className="flex items-stretch gap-3 pt-1">
            <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                disabled={!inStock}
                className="w-11 h-12 grid place-items-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center font-semibold tabular-nums">{qty}</span>
              <button
                onClick={() => setQty((q) => Math.min(stock || 99, q + 1))}
                aria-label="Increase quantity"
                disabled={!inStock}
                className="w-11 h-12 grid place-items-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={handleAdd}
              disabled={!inStock}
              className={`flex-1 h-12 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all
                ${added ? "bg-emerald-600 text-white" : "bg-slate-900 text-white hover:bg-blue-600"}
                disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98]`}
            >
              {added ? (
                <>
                  <Check className="w-5 h-5" /> Added to cart
                </>
              ) : (
                <>
                  <ShoppingCart className="w-5 h-5" /> Add to cart
                </>
              )}
            </button>

            <button
              onClick={handleWish}
              aria-label={wish ? "Remove from wishlist" : "Add to wishlist"}
              className={`w-12 h-12 rounded-xl border grid place-items-center transition-all active:scale-95 ${
                wish ? "border-pink-400 bg-pink-50 text-pink-600" : "border-slate-200 text-slate-500 hover:border-slate-400"
              }`}
            >
              <Heart className={`w-5 h-5 ${wish ? "fill-pink-500" : ""}`} />
            </button>
          </div>

          {/* Trust row */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2.5">
              <Truck className="w-4 h-4 text-blue-600 shrink-0" /> Delivery across Ghana
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" /> Buyer protection
            </div>
          </div>

          <Link
            href={`/marketplace/${product.slug}`}
            onClick={onClose}
            className="block text-center text-sm font-semibold text-blue-600 hover:text-blue-700 hover:underline pt-1"
          >
            View full details →
          </Link>
        </div>
      </div>
    </div>
  );
}
