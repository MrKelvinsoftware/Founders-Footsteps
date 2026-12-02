"use client";

import { useEffect } from "react";
import { recordProductView } from "@/lib/recentlyViewed";

type Props = {
  product: {
    id: string;
    name: string;
    slug: string;
    price: string;
    images?: string[];
    category?: string;
  };
};

/**
 * Records that the customer actually opened this product, so the account
 * page's "Recently viewed" list reflects real browsing history rather than
 * an invented list. Runs once per mount; writes locally and silently.
 */
export default function ProductViewTracker({ product }: Props) {
  useEffect(() => {
    if (!product?.id) return;
    recordProductView({
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      image: product.images?.[0],
      category: product.category,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  return null;
}
