"use client";

import { useEffect } from "react";

/**
 * Preloads the Paystack inline.js script as soon as the app mounts.
 * This eliminates the loading delay when the user clicks "Pay" —
 * the script is already in memory before checkout starts.
 */
export default function PaystackPreloader() {
  useEffect(() => {
    const KEY = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;
    if (!KEY) return;

    // Already in the document — nothing to do
    if (document.querySelector('script[src*="paystack.co"]')) return;

    const s = document.createElement("script");
    s.src = "https://js.paystack.co/v1/inline.js";
    s.async = true;
    // Add a link preload hint to the document head for even faster loading
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "script";
    link.href = "https://js.paystack.co/v1/inline.js";
    document.head.appendChild(link);
    document.head.appendChild(s);
  }, []);

  return null;
}
