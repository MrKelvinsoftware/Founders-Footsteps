import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { categories } from "@/lib/products";
import { getCatalogue } from "@/lib/catalogue";
import ProductViewTracker from "@/components/marketplace/ProductViewTracker";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import AddToCartButton from "./AddToCartButton";

export const dynamic = "force-dynamic";

/** Unique title + canonical per product (they previously all inherited the
 *  homepage's metadata, so every product shared one generic title). */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const all = await getCatalogue();
  const product = all.find((p) => p.slug === slug);
  if (!product) return { title: "Product not found" };

  const price = parseFloat(product.price) || 0;
  return {
    title: `${product.name} — GH₵${price.toLocaleString()} | Founders & Footsteps`,
    description:
      (product.description ??
        `Buy ${product.name} from the Founders & Footsteps marketplace in Ghana.`).slice(0, 155),
    alternates: { canonical: `/marketplace/${slug}` },
    openGraph: {
      title: product.name,
      description: `View ${product.name} in the Founders & Footsteps Marketplace. Confirm availability and delivery details before ordering.`,
      images: product.images?.[0] ? [{ url: product.images[0], width: 800, height: 800 }] : [],
    },
  };
}

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const allProducts = await getCatalogue();
  
  const product = allProducts.find((p) => p.slug === slug);
  if (!product) notFound();

  const cat = categories.find((c) => c.id === product.category);
  const related = allProducts.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-white border-b border-slate-200">
        <div className="container mx-auto px-4 py-3 flex items-center gap-2 text-sm text-slate-500">
          <Link href="/" className="hover:text-slate-900">Home</Link><ChevronRight className="w-3 h-3" />
          <Link href="/marketplace" className="hover:text-slate-900">Marketplace</Link><ChevronRight className="w-3 h-3" />
          <span className="text-slate-900 truncate">{product.name}</span>
        </div>
      </div>
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 bg-white rounded-2xl p-6 lg:p-10 border border-slate-200/70">
          <div className="relative">
            <div className="aspect-square rounded-xl overflow-hidden bg-slate-100"><img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" /></div>
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-slate-500 mb-2"><span>{cat?.icon}</span><span>{cat?.name}</span>{product.brand && <><span className="text-slate-300">·</span><span className="text-slate-700 font-semibold">{product.brand}</span></>}</div>
            <h1 className="font-display text-3xl md:text-4xl text-slate-900 leading-tight mb-3">{product.name}</h1>

            <div className="flex items-baseline gap-3 mb-6">
              <span className="font-display text-4xl text-orange-600">GH₵{parseFloat(product.price).toLocaleString()}</span>
              {product.comparePrice && <span className="text-lg text-slate-400 line-through">GH₵{parseFloat(product.comparePrice).toLocaleString()}</span>}
            </div>
            <p className="text-slate-600 leading-relaxed mb-6">{product.description}</p>
            {product.specs && product.specs.length > 0 && (
              <div className="mb-6 grid grid-cols-2 gap-3">
                {product.specs.map((s) => <div key={s.label} className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-100"><p className="text-[10px] uppercase tracking-widest text-slate-500">{s.label}</p><p className="text-sm font-semibold text-slate-900">{s.value}</p></div>)}
              </div>
            )}
            <p className={`mb-6 text-sm font-medium ${product.inStock === 0 ? "text-red-600" : "text-slate-600"}`}>{product.inStock === undefined ? "Availability will be confirmed before dispatch" : product.inStock > 0 ? "In stock" : "Currently unavailable"}</p>
            <div className="flex flex-col sm:flex-row gap-3 mb-8">
              <AddToCartButton product={product} />
              <AddToCartButton product={product} buyNow />
            </div>

          </div>
        </div>
        {related.length > 0 && (
          <section className="mt-12">
            <h2 className="font-display text-2xl text-slate-900 mb-6">You might also like</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {related.map((p) => (
                <Link key={p.id} href={`/marketplace/${p.slug}`} className="group bg-white rounded-xl overflow-hidden border border-slate-200 hover:shadow-lg hover:-translate-y-0.5 transition-all">
                  <div className="aspect-square overflow-hidden bg-slate-100"><img src={p.images[0]} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" /></div>
                  <div className="p-3"><p className="text-sm font-semibold text-slate-900 line-clamp-1">{p.name}</p><p className="text-orange-600 font-bold mt-1">GH₵{parseFloat(p.price).toLocaleString()}</p></div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
