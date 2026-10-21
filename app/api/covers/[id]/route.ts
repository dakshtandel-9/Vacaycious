import { env } from "cloudflare:workers";
import type { Product } from "../../../../lib/catalog";
import { isAdmin } from "../../../../lib/security";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const product = await env.DB.prepare("SELECT * FROM products WHERE id = ?").bind(id).first<Product>();
  if (!product?.image_key.startsWith("r2:") || (!product.active && !(await isAdmin(request.headers.get("cookie"))))) return new Response("Not found", { status: 404 });
  const image = await env.BUCKET.get(product.image_key.slice(3));
  if (!image) return new Response("Not found", { status: 404 });
  return new Response(image.body, { headers: { "Content-Type": image.httpMetadata?.contentType || "image/jpeg", "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff" } });
}
