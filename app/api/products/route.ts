import { listProducts, PRICE_PAISE, productImage } from "../../../lib/catalog";

export const dynamic = "force-dynamic";

export async function GET() {
  const products = await listProducts();
  return Response.json(products.map((product) => ({
    id: product.id, slug: product.slug, title: product.title, subtitle: product.subtitle,
    description: product.description, region: product.region, image: productImage(product),
    sample: Boolean(product.sample), pricePaise: PRICE_PAISE,
  })), { headers: { "Cache-Control": "no-store" } });
}
