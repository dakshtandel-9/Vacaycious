import type { Metadata } from "next";
import { listProducts } from "../../lib/catalog";
import { toView } from "../../lib/product-view";
import { CartPageClient } from "../../components/storefront/cart-page";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your cart" };

export default async function CartPage() {
  return <CartPageClient products={(await listProducts()).map(toView)} />;
}
