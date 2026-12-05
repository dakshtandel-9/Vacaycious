import type { Metadata } from "next";
import { listOrderable } from "../../lib/catalog-store";
import { toView } from "../../lib/product-view";
import { CheckoutClient } from "../../components/storefront/checkout";
export const metadata: Metadata = { title: "Secure checkout" };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ product?: string; name?: string; email?: string }> }) {
  const { product, name, email } = await searchParams;
  return <CheckoutClient products={(await listOrderable()).map(toView)} directId={product || ""} initialName={name?.slice(0, 100)} initialEmail={email?.slice(0, 254)} />;
}
