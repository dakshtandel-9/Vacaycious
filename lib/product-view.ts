import type { ProductView } from "../components/storefront/types";
import { offerOf, priceOf, regularPriceOf, type Product } from "./catalog";

export function toView(product: Product): ProductView {
  return { ...product, offer: offerOf(product), pricePaise: priceOf(product), regularPaise: regularPriceOf(product) };
}
