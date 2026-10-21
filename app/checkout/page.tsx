import type { Metadata } from "next";
import { listProducts } from "../../lib/catalog";
import { toView } from "../../lib/product-view";
import { CheckoutClient } from "../../components/storefront/checkout";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Secure checkout" };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ product?: string }> }) {
  const { product } = await searchParams;
  return <CheckoutClient products={(await listProducts()).map(toView)} directId={product || ""} />;
}
