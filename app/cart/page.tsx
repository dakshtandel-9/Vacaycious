import type { Metadata } from "next";
import { listProducts } from "../../lib/catalog-store";
import { toView } from "../../lib/product-view";
import { CartPageClient } from "../../components/storefront/cart-page";

// Prices can change when a launch offer ends, so the prebuilt page is refreshed every 5 minutes.
export const revalidate = 300;
export const metadata: Metadata = { title: "Your cart" };

export default async function CartPage() {
  return <CartPageClient products={(await listProducts()).map(toView)} />;
}
