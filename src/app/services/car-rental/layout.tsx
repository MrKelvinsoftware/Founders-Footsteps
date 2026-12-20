import type { Metadata } from "next";

// Metadata lives here because `page.tsx` is a client component — Next.js does
// not allow `export const metadata` from a "use client" module.
export const metadata: Metadata = {
  title: "Car Rental & Vehicle Sales in Ghana — Founders & Footsteps",
  description:
    "Explore vehicle rental enquiries in Ghana. Availability, rates, deposits and applicable terms are confirmed by the team before a booking is accepted.",
  alternates: { canonical: "/services/car-rental" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
