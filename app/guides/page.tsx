import type { Metadata } from "next";
import Link from "next/link";
import { listProducts } from "../../lib/catalog";
import { toView } from "../../lib/product-view";
import { ProductGrid } from "../../components/storefront/product-grid";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Digital travel guides" };

export default async function GuidesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const products = (await listProducts()).map(toView);
  const samples = products.filter((product) => product.sample).length;
  return <main className="wrap catalog-page"><p className="breadcrumb"><Link href="/">Home</Link> <span>›</span> Guides</p><div className="catalog-heading"><p className="eyebrow">The collection</p><h1>Digital travel guides.</h1><p>Make more of the journey, starting with a little more understanding. Every PDF is ₹299.</p></div><ProductGrid products={products} initialQuery={q} />{samples > 0 && <p className="sample-disclaimer">{samples} {samples === 1 ? "guide is a sample planning workbook" : "guides are sample planning workbooks"}. Finished destination guides are marked separately. Sample PDFs can be replaced in the admin area.</p>}</main>;
}
