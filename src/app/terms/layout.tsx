import type { Metadata } from "next";

// Metadata lives here because `page.tsx` is a client component — Next.js
// does not allow `export const metadata` from "use client" modules.
export const metadata: Metadata = {
  title: "Terms & Conditions — Founders & Footsteps",
  description:
    "The terms governing use of the Founders & Footsteps website, marketplace, bookings and payments.",
  alternates: { canonical: "/terms" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
