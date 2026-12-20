"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Heart, Trash2, ShoppingBag, ArrowRight, ArrowLeft } from "lucide-react";
import MarketplaceCard from "@/components/MarketplaceCard";
import { products } from "@/lib/products";
import { getWishlist, clearWishlist, WISHLIST_EVENT } from "@/lib/cartStorage";

export default function FavoritesPage() {
  // No loading gate: the wishlist is read synchronously on mount, so there is
  // nothing to wait for. Gating on a flag left the server-rendered
  // "Loading your saved items…" visible forever if hydration hiccuped.
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  // Load wishlist IDs on mount AND react to changes from MarketplaceCard toggles
  useEffect(() => {
    const sync = () => setFavoriteIds(getWishlist());
    sync();
    // Listen for wishlist changes (heart toggles on cards)
    window.addEventListener(WISHLIST_EVENT, sync);
    return () => window.removeEventListener(WISHLIST_EVENT, sync);
  }, []);

  const removeAll = () => {
    clearWishlist();
    setFavoriteIds([]);
  };

  const favoriteProducts = products.filter((p) => favoriteIds.includes(p.id));

  return (
    <div className="min-h-screen bg-slate-50">
      <section className="bg-white border-b border-slate-200">
        <div className="container mx-auto px-4 py-12 max-w-5xl">
          <Link href="/" className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-900 mb-4 text-sm">
            <ArrowLeft className="w-4 h-4" /> Back to home
          </Link>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[0.28em] text-red-500 font-semibold mb-2">Saved items</p>
              <h1 className="font-display text-4xl text-slate-900">Your Favorites</h1>
            </div>
            {favoriteIds.length > 0 && (
              <button
                onClick={removeAll}
                className="px-4 py-2 rounded-full border border-slate-200 text-sm text-slate-600 hover:bg-slate-100 flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" /> Clear all
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-12 max-w-5xl">
        {favoriteIds.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-slate-300 py-20 text-center">
            <Heart className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h2 className="font-display text-2xl text-slate-900 mb-2">No favorites saved yet</h2>
            <p className="text-slate-500 max-w-sm mx-auto mb-6">
              Click the heart icon on any product to save it here for later.
            </p>
            <Link href="/marketplace" className="btn-primary px-6 py-3 inline-flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" /> Browse Marketplace <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : favoriteProducts.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-slate-300 py-20 text-center">
            <Heart className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h2 className="font-display text-2xl text-slate-900 mb-2">Saved items are no longer available</h2>
            <p className="text-slate-500 max-w-sm mx-auto mb-6">
              The products you saved may have been removed from the catalog. Browse the marketplace to find new favorites.
            </p>
            <button onClick={removeAll} className="text-sm text-slate-500 hover:text-red-500 mb-4">Clear saved list</button>
            <br />
            <Link href="/marketplace" className="btn-primary px-6 py-3 inline-flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" /> Browse Marketplace <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div>
            <p className="text-sm text-slate-500 mb-6">{favoriteProducts.length} saved product{favoriteProducts.length !== 1 ? "s" : ""}</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {favoriteProducts.map((p) => (
                <MarketplaceCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
