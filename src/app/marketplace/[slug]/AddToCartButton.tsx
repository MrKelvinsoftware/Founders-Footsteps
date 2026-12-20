"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Product } from "@/lib/products";
import { ShoppingCart, Check } from "lucide-react";
import { addToCart } from "@/lib/cartStorage";

export default function AddToCartButton({
  product,
  buyNow = false,
}: {
  product: Product;
  buyNow?: boolean;
}) {
  const router = useRouter();
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    addToCart({
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: parseFloat(product.price),
      quantity: 1,
      image: product.images?.[0] ?? "",
    });

    if (buyNow) {
      // Add to cart then go straight to checkout
      router.push("/cart");
      return;
    }

    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  // Fail closed until the admin has explicitly confirmed a positive stock count.
  const unavailable = typeof product.inStock !== "number" || product.inStock <= 0;
  const unavailableLabel = typeof product.inStock === "number" ? "Out of stock" : "Stock unconfirmed";

  if (buyNow) {
    return (
      <button
        onClick={handleAdd}
        disabled={unavailable}
        className="px-6 py-3.5 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 text-center transition-all disabled:cursor-not-allowed disabled:opacity-40"
      >
        {unavailable ? unavailableLabel : "Buy now"}
      </button>
    );
  }

  return (
    <button
      onClick={handleAdd}
      disabled={unavailable}
      className={`flex-1 px-6 py-3.5 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all disabled:cursor-not-allowed disabled:opacity-40 ${added ? "bg-emerald-600 text-white" : "bg-orange-500 hover:bg-orange-600 text-white"}`}
    >
      {unavailable ? unavailableLabel : added ? (
        <>
          <Check className="w-5 h-5" /> Added to cart
        </>
      ) : (
        <>
          <ShoppingCart className="w-5 h-5" /> Add to cart
        </>
      )}
    </button>
  );
}
