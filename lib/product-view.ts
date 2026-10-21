import type { ProductView } from "../components/storefront/types";
import { PRICE_PAISE, productImage, type Product } from "./catalog";

export function toView(product: Product): ProductView {
  return {
    id: product.id, slug: product.slug, title: product.title,
    subtitle: product.subtitle, description: product.description,
    region: product.region, image: productImage(product),
    sample: Boolean(product.sample), pricePaise: PRICE_PAISE,
  };
}
