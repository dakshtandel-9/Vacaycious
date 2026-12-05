import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductBySlug, listProducts, loadSharedGuideContent } from "../../../lib/catalog-store";
import { toView } from "../../../lib/product-view";
import { ProductDetail } from "../../../components/storefront/product-detail";

// Prices can change when a launch offer ends, so the prebuilt page is refreshed every 5 minutes.
export const revalidate = 300;

export const dynamicParams = true;

export async function generateStaticParams() {
  return (await listProducts()).map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  return { title: product?.title || "Guide", description: product?.description };
}

export default async function GuideDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  return <ProductDetail product={toView(product)} shared={await loadSharedGuideContent()} />;
}
