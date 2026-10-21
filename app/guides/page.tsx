import type { Metadata } from "next";
import { listProducts } from "../../lib/catalog";
import { toView } from "../../lib/product-view";
import { ProductGrid } from "../../components/storefront/product-grid";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Digital travel guides" };

export default async function GuidesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const products = (await listProducts()).map(toView);
  return <main className="wrap catalog-page"><p className="breadcrumb"><a href="/">Home</a> <span>›</span> Guides</p><div className="catalog-heading"><p className="eyebrow">The collection</p><h1>Digital travel guides.</h1><p>Make more of the journey, starting with a little more understanding. Every PDF is ₹299.</p></div><ProductGrid products={products} initialQuery={q} /><p className="sample-disclaimer">The current six guides are sample planning workbooks. Upload your finished PDFs in the admin area before opening the store to customers.</p></main>;
}
