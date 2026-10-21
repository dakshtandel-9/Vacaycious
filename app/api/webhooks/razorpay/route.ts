import { env } from "cloudflare:workers";
import { fetchRazorpayPayment, validWebhookSignature } from "../../../../lib/payments";
import { fulfilPaidOrder, type Order } from "../../../../lib/fulfilment";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!env.RAZORPAY_WEBHOOK_SECRET) return new Response("Webhook not configured", { status: 503 });
  const body = await request.text();
  if (body.length > 300_000) return new Response("Too large", { status: 413 });
  const signature = request.headers.get("x-razorpay-signature") || "";
  if (!(await validWebhookSignature(body, signature))) return new Response("Invalid signature", { status: 401 });
  let payload: { event?: string; payload?: { payment?: { entity?: { id?: string; order_id?: string } } } };
  try { payload = JSON.parse(body); } catch { return new Response("Invalid JSON", { status: 400 }); }
  if (payload.event !== "payment.captured" && payload.event !== "order.paid") return new Response("Ignored", { status: 200 });
  const paymentId = payload.payload?.payment?.entity?.id;
  const razorpayOrderId = payload.payload?.payment?.entity?.order_id;
  if (!paymentId || !razorpayOrderId) return new Response("Ignored", { status: 200 });
  const order = await env.DB.prepare("SELECT * FROM orders WHERE razorpay_order_id = ?").bind(razorpayOrderId).first<Order>();
  if (!order) return new Response("Order not found", { status: 404 });
  try {
    const payment = await fetchRazorpayPayment(paymentId);
    if (payment.status !== "captured" || payment.order_id !== order.razorpay_order_id || payment.amount !== order.amount_paise || payment.currency !== "INR") return new Response("Payment not captured", { status: 409 });
    const result = await fulfilPaidOrder(order.id, payment.id, new URL(request.url).origin);
    if (env.RESEND_API_KEY && env.EMAIL_FROM && !result.emailSent) return new Response("Email delivery pending", { status: 503 });
    return new Response("OK", { status: 200 });
  } catch {
    return new Response("Retry later", { status: 503 });
  }
}
