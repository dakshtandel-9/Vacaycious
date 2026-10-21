import { env } from "cloudflare:workers";
import { getProductsByIds, PRICE_PAISE } from "../../../../lib/catalog";
import { createRazorpayOrder, paymentConfigured } from "../../../../lib/payments";
import { sameOrigin } from "../../../../lib/security";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Invalid request origin" }, { status: 403 });
  if (!paymentConfigured()) return Response.json({ error: "Checkout is waiting for Razorpay keys. Please try again after setup." }, { status: 503 });
  let body: { productIds?: unknown; name?: unknown; email?: unknown };
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid request" }, { status: 400 }); }
  const productIds = Array.isArray(body.productIds) ? body.productIds.filter((id): id is string => typeof id === "string") : [];
  const uniqueIds = [...new Set(productIds)];
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!uniqueIds.length || uniqueIds.length > 12 || name.length < 2 || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return Response.json({ error: "Please provide your name, a valid email and at least one guide." }, { status: 400 });
  }
  const products = await getProductsByIds(uniqueIds);
  if (products.length !== uniqueIds.length) return Response.json({ error: "One of the selected guides is no longer available." }, { status: 400 });
  const localOrderId = crypto.randomUUID();
  const amountPaise = products.length * PRICE_PAISE;
  const now = Date.now();
  const statements = [
    env.DB.prepare("INSERT INTO orders (id, customer_name, customer_email, amount_paise, currency, status, email_status, created_at) VALUES (?, ?, ?, ?, 'INR', 'pending', 'pending', ?)")
      .bind(localOrderId, name, email, amountPaise, now),
    ...products.map((product) => env.DB.prepare("INSERT INTO order_items (order_id, product_id, title, pdf_key, price_paise) VALUES (?, ?, ?, ?, ?)")
      .bind(localOrderId, product.id, product.title, product.pdf_key, PRICE_PAISE)),
  ];
  await env.DB.batch(statements);
  try {
    const razorpayOrder = await createRazorpayOrder(localOrderId, amountPaise);
    await env.DB.prepare("UPDATE orders SET razorpay_order_id = ? WHERE id = ?").bind(razorpayOrder.id, localOrderId).run();
    return Response.json({ localOrderId, razorpayOrderId: razorpayOrder.id, keyId: env.RAZORPAY_KEY_ID, amountPaise, currency: "INR", name, email });
  } catch {
    await env.DB.prepare("UPDATE orders SET status = 'create_failed' WHERE id = ?").bind(localOrderId).run();
    return Response.json({ error: "Could not start Razorpay checkout. Please try again." }, { status: 502 });
  }
}
