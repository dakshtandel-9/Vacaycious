import { env } from "cloudflare:workers";
import { getOrder, type OrderItem } from "../../../../../lib/fulfilment";
import { validAccessToken } from "../../../../../lib/security";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ orderId: string; productId: string }> }) {
  const { orderId, productId } = await context.params;
  const token = new URL(request.url).searchParams.get("access") || "";
  if (!/^[a-f0-9-]{36}$/i.test(orderId) || !token || !(await validAccessToken(orderId, token))) return new Response("Access denied", { status: 403 });
  const order = await getOrder(orderId);
  if (!order || order.status !== "paid") return new Response("Access denied", { status: 403 });
  const item = await env.DB.prepare("SELECT * FROM order_items WHERE order_id = ? AND product_id = ?")
    .bind(orderId, productId).first<OrderItem>();
  if (!item) return new Response("Not found", { status: 404 });
  const file = await env.BUCKET.get(item.pdf_key);
  if (!file) return new Response("File unavailable. Please contact support.", { status: 404 });
  const filename = `${item.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "vacaycious-guide"}.pdf`;
  return new Response(file.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
