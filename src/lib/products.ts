export type Category = { id: string; name: string; icon: string; description: string };

export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: string;
  comparePrice?: string;
  category: string;
  images: string[];
  /** Retained for compatibility with legacy stored product records. Do not
   * display these unless genuine, moderated data is added in a future release. */
  rating?: number;
  reviews?: number;
  sold?: number;
  brand?: string;
  specs?: { label: string; value: string }[];
  inStock?: number;
};

export const categories: Category[] = [
  { id: "phones", name: "Phones & Tablets", icon: "📱", description: "Mobile phones, tablets and accessories" },
  { id: "electronics", name: "Laptops & Electronics", icon: "💻", description: "Computers and electronic equipment" },
  { id: "tvs", name: "TVs & Audio", icon: "📺", description: "Televisions and audio equipment" },
  { id: "appliances", name: "Home Appliances", icon: "🍳", description: "Appliances for home and office" },
  { id: "machinery", name: "Machinery", icon: "🚜", description: "Tools, machinery and equipment" },
  { id: "fashion", name: "Fashion & Beauty", icon: "👕", description: "Fashion and personal-care products" },
  { id: "accessories", name: "Accessories", icon: "🎒", description: "Everyday accessories" },
];

// No fabricated products, prices, images, stock quantities, ratings or sales
// figures are published by default. The admin is the single seller and must
// create and verify each listing before it appears in the storefront.
export const products: Product[] = [];
