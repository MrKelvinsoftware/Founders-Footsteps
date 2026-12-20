import { categories } from "@/lib/products";
import { getCatalogue } from "@/lib/catalogue";
import MarketplaceClient from "@/components/MarketplaceClient";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Marketplace — Shop Phones, Laptops, Appliances & More",
  description: "Shop the Founders & Footsteps marketplace. Phones, laptops, TVs, appliances, machinery, and more. Fast delivery in Accra, Ghana. Add to cart and pay securely.",
};

export const dynamic = "force-dynamic";

export default async function MarketplacePage() {
  const products = await getCatalogue();
  return <MarketplaceClient products={products} categories={categories} />;
}
