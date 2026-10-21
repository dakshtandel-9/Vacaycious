import { fetchRazorpayPayment, validCheckoutSignature } from "../../../../lib/payments";
import { fulfilPaidOrder, getOrder } from "../../../../lib/fulfilment";
import { sameOrigin } from "../../../../lib/security";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Invalid request origin" }, { status: 403 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid request" }, { status: 400 }); }
  const localOrderId = String(body.localOrderId ?? "");
  const razorpayOrderId = String(body.razorpay_order_id ?? "");
  const paymentId = String(body.razorpay_payment_id ?? "");
  const signature = String(body.razorpay_signature ?? "");
  if (!/^[a-f0-9-]{36}$/i.test(localOrderId) || !/^order_[A-Za-z0-9]+$/.test(razorpayOrderId) || !/^pay_[A-Za-z0-9]+$/.test(paymentId)) {
    return Response.json({ error: "Invalid payment details" }, { status: 400 });
  }
  const order = await getOrder(localOrderId);
  if (!order || order.razorpay_order_id !== razorpayOrderId) return Response.json({ error: "Order not found" }, { status: 404 });
  if (!(await validCheckoutSignature(order.razorpay_order_id, paymentId, signature))) return Response.json({ error: "Payment signature did not verify" }, { status: 400 });
  try {
    const payment = await fetchRazorpayPayment(paymentId);
    if (payment.status !== "captured" || payment.order_id !== order.razorpay_order_id || payment.amount !== order.amount_paise || payment.currency !== "INR") {
      return Response.json({ error: "Payment is not captured yet. Your access will be sent when payment completes." }, { status: 409 });
    }
    const result = await fulfilPaidOrder(order.id, payment.id, new URL(request.url).origin);
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Payment verification is temporarily unavailable. Please check your email shortly." }, { status: 502 });
  }
}
