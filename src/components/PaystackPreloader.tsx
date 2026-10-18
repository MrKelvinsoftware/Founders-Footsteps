"use client";

import { useEffect } from "react";

// Preloads the Paystack script as soon as the app mounts so checkout opens
// instantly when the user clicks Pay — no visible delay.
export default function PaystackPreloader() {
  useEffect(() => {
    const KEY = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;
    // Only preload if a real key is configured
    if (!KEY || KEY === "pk_test_replace_me") return;

    // Already loaded
    if (document.querySelector('script[src*="paystack"]')) return;

    const s = document.createElement("script");
    s.src = "https://js.paystack.co/v1/inline.js";
    s.async = true;
    s.defer = true;
    // Silent preload — no error handling needed here, pay() handles fallback
    document.head.appendChild(s);
  }, []);

  return null; // renders nothing
}
