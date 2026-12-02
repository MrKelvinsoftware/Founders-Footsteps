import type { Metadata } from "next";

// Metadata lives here because `page.tsx` is a client component — Next.js
// does not allow `export const metadata` from "use client" modules.
export const metadata: Metadata = {
  title: "Frequently Asked Questions — Founders & Footsteps",
  description:
    "Quick answers about orders, payments, delivery, cancellations and service bookings at Founders & Footsteps.",
  alternates: { canonical: "/faq" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
