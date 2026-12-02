import type { Metadata } from "next";

// Metadata lives here because `page.tsx` is a client component — Next.js
// does not allow `export const metadata` from "use client" modules.
export const metadata: Metadata = {
  title: "Returns & Refunds Policy — Founders & Footsteps",
  description:
    "Our return window, refund timelines and conditions for marketplace purchases in Ghana, plus cancellation terms for service bookings.",
  alternates: { canonical: "/returns" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
