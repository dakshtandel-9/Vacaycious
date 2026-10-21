import { env } from "cloudflare:workers";
import { verifyHmacHex } from "./security";

type RazorpayOrder = { id: string; amount: number; currency: string; status: string };
export type RazorpayPayment = { id: string; order_id: string; amount: number; currency: string; status: string };

function credentials() {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) return null;
  return `Basic ${btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`)}`;
}

export function paymentConfigured() {
  return Boolean(credentials() && env.DOWNLOAD_SECRET);
}

export async function createRazorpayOrder(localOrderId: string, amountPaise: number): Promise<RazorpayOrder> {
  const authorization = credentials();
  if (!authorization) throw new Error("Razorpay keys are not configured");
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: authorization, "Content-Type": "application/json" },
    body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt: localOrderId, partial_payment: false, notes: { local_order_id: localOrderId } }),
  });
  if (!response.ok) throw new Error(`Razorpay order creation failed (${response.status})`);
  const order = await response.json() as RazorpayOrder;
  if (!order.id || order.amount !== amountPaise || order.currency !== "INR") throw new Error("Razorpay returned an unexpected order");
  return order;
}

export async function fetchRazorpayPayment(paymentId: string): Promise<RazorpayPayment> {
  const authorization = credentials();
  if (!authorization) throw new Error("Razorpay keys are not configured");
  if (!/^pay_[A-Za-z0-9]+$/.test(paymentId)) throw new Error("Invalid payment ID");
  const response = await fetch(`https://api.razorpay.com/v1/payments/${paymentId}`, { headers: { Authorization: authorization } });
  if (!response.ok) throw new Error(`Could not verify payment (${response.status})`);
  return await response.json() as RazorpayPayment;
}

export async function validCheckoutSignature(razorpayOrderId: string, paymentId: string, signature: string) {
  if (!env.RAZORPAY_KEY_SECRET) return false;
  return verifyHmacHex(env.RAZORPAY_KEY_SECRET, `${razorpayOrderId}|${paymentId}`, signature);
}

export async function validWebhookSignature(body: string, signature: string) {
  if (!env.RAZORPAY_WEBHOOK_SECRET) return false;
  return verifyHmacHex(env.RAZORPAY_WEBHOOK_SECRET, body, signature);
}
