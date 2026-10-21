import type { ProductView } from "../components/storefront/types";
import { PRICE_PAISE, type Product } from "./catalog";

export function toView(product: Product): ProductView {
  return { ...product, pricePaise: PRICE_PAISE };
}
