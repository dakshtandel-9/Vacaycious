import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductBySlug, listProducts } from "../../../lib/catalog";
import { toView } from "../../../lib/product-view";
import { ProductDetail } from "../../../components/storefront/product-detail";

export const dynamicParams = false;

export function generateStaticParams() {
  return listProducts().map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  return { title: product?.title || "Guide", description: product?.description };
}

export default async function GuideDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) notFound();
  const related = listProducts().filter((item) => item.id !== product.id).slice(0, 4).map(toView);
  return <ProductDetail product={toView(product)} related={related} />;
}
