"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Star, ShoppingCart, Heart, Check } from "lucide-react";
import { addToCart, toggleWishlist, isWishlisted } from "@/lib/cartStorage";

type FeatProduct = {
  id: string;
  name: string;
  slug: string;
  price: string;
  comparePrice?: string;
  images: string[];
  rating: number;
  reviews: number;
  category: string;
  inStock?: number;
};

// Import seed products lazily — just the first 8 featured ones
async function loadFeatured(): Promise<FeatProduct[]> {
  const { products } = await import("@/lib/products");
  // Return products with discounts first, then best sellers, capped at 8
  const discounted = products.filter((p) => p.comparePrice).slice(0, 4);
  const others = products.filter((p) => !p.comparePrice).sort((a, b) => b.sold - a.sold).slice(0, 4);
  return [...discounted, ...others].slice(0, 8);
}

export default function FeaturedProducts() {
  const [products, setProducts] = useState<FeatProduct[]>([]);

  useEffect(() => {
    loadFeatured().then(setProducts);
  }, []);

  if (products.length === 0) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-white rounded-xl border border-slate-200 h-64 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}

function ProductCard({ product: p }: { product: FeatProduct }) {
  const [added, setAdded] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);

  useEffect(() => {
    setWishlisted(isWishlisted(p.id));
  }, [p.id]);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    addToCart({ id: p.id, name: p.name, slug: p.slug, price: parseFloat(p.price), quantity: 1, image: p.images?.[0] ?? "" });
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    setWishlisted(toggleWishlist(p.id));
  };

  const discount = p.comparePrice ? Math.round((1 - parseFloat(p.price) / parseFloat(p.comparePrice)) * 100) : 0;

  return (
    <div className="group bg-white rounded-xl overflow-hidden border border-slate-200 hover:shadow-xl transition-all duration-300 relative">
      <Link href={`/marketplace/${p.slug}`} className="block relative aspect-square overflow-hidden bg-slate-100">
        <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
        {discount > 0 && (
          <span className="absolute top-2 left-2 bg-red-500 text-white px-2 py-0.5 rounded text-xs font-bold">-{discount}%</span>
        )}
      </Link>
      <button onClick={handleWishlist} className={`absolute top-2 right-2 w-8 h-8 rounded-full shadow flex items-center justify-center transition-all z-10 ${wishlisted ? "bg-red-500 text-white" : "bg-white text-slate-600 hover:bg-red-50"}`}>
        <Heart className={`w-4 h-4 ${wishlisted ? "fill-white" : ""}`} />
      </button>
      <div className="p-3">
        <Link href={`/marketplace/${p.slug}`}>
          <h3 className="font-medium text-slate-900 mb-1 line-clamp-2 text-sm h-10 hover:text-orange-600 transition-colors">{p.name}</h3>
        </Link>
        <div className="flex items-center gap-1 mb-2">
          <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
          <span className="text-xs font-semibold text-slate-900">{p.rating}</span>
          <span className="text-xs text-slate-500">({p.reviews})</span>
        </div>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-base font-bold text-orange-600">GH₵{parseFloat(p.price).toLocaleString()}</span>
          {p.comparePrice && <span className="text-slate-400 line-through text-xs">GH₵{parseFloat(p.comparePrice).toLocaleString()}</span>}
        </div>
        <button
          onClick={handleAddToCart}
          className={`w-full py-2 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-all ${added ? "bg-emerald-500 text-white" : "bg-orange-500 hover:bg-orange-600 text-white"}`}
        >
          {added ? <><Check className="w-4 h-4" /> Added!</> : <><ShoppingCart className="w-4 h-4" /> Add to Cart</>}
        </button>
      </div>
    </div>
  );
}
