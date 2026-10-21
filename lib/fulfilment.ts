import { env } from "cloudflare:workers";
import { accessToken } from "./security";

export type Order = {
  id: string;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  customer_name: string;
  customer_email: string;
  amount_paise: number;
  currency: string;
  status: string;
  email_status: string;
  created_at: number;
  paid_at: number | null;
};

export type OrderItem = { order_id: string; product_id: string; title: string; pdf_key: string; price_paise: number };

export async function getOrder(id: string): Promise<Order | null> {
  return (await env.DB.prepare("SELECT * FROM orders WHERE id = ?").bind(id).first<Order>()) ?? null;
}

export async function getOrderItems(orderId: string): Promise<OrderItem[]> {
  const { results } = await env.DB.prepare("SELECT * FROM order_items WHERE order_id = ? ORDER BY title").bind(orderId).all<OrderItem>();
  return results;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] || char);
}

async function emailOrder(order: Order, origin: string) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) return false;
  const token = await accessToken(order.id);
  const items = await getOrderItems(order.id);
  const orderUrl = `${origin}/order/${encodeURIComponent(order.id)}?access=${token}`;
  const links = items.map((item) => ({
    title: item.title,
    url: `${origin}/api/download/${encodeURIComponent(order.id)}/${encodeURIComponent(item.product_id)}?access=${token}`,
  }));
  const text = [
    `Hello ${order.customer_name},`, "", "Thanks for your purchase from Vacaycious.",
    "Your PDFs are ready to download:", "", ...links.map((link) => `${link.title}: ${link.url}`),
    "", `All downloads in one place: ${orderUrl}`, "", "Keep this email for future access.",
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;color:#3f2a44"><h1>Know more. Go well.</h1><p>Hello ${escapeHtml(order.customer_name)},</p><p>Thanks for your purchase. Your PDFs are ready:</p><ul>${links.map((link) => `<li style="margin:12px 0"><a href="${escapeHtml(link.url)}">Download ${escapeHtml(link.title)}</a></li>`).join("")}</ul><p><a href="${escapeHtml(orderUrl)}">View all your downloads</a></p><p>Keep this email for future access.</p><hr><small>Vacaycious · Digital travel guides</small></div>`;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `vacaycious-delivery-${order.id}`,
    },
    body: JSON.stringify({ from: env.EMAIL_FROM, to: [order.customer_email], subject: "Your Vacaycious PDFs are ready", html, text }),
  });
  return response.ok;
}

export async function fulfilPaidOrder(orderId: string, paymentId: string, origin: string) {
  const order = await getOrder(orderId);
  if (!order) throw new Error("Order not found");
  if (order.razorpay_payment_id && order.razorpay_payment_id !== paymentId) throw new Error("Order has a different payment");
  if (order.status !== "paid") {
    await env.DB.prepare("UPDATE orders SET status = 'paid', razorpay_payment_id = ?, paid_at = ? WHERE id = ? AND status != 'paid'")
      .bind(paymentId, Date.now(), orderId).run();
  }
  const paidOrder = await getOrder(orderId);
  if (!paidOrder || paidOrder.status !== "paid" || paidOrder.razorpay_payment_id !== paymentId) throw new Error("Could not complete order");
  if (paidOrder.email_status !== "sent") {
    try {
      const sent = await emailOrder(paidOrder, origin);
      await env.DB.prepare("UPDATE orders SET email_status = ? WHERE id = ? AND email_status != 'sent'")
        .bind(sent ? "sent" : "pending", orderId).run();
    } catch {
      await env.DB.prepare("UPDATE orders SET email_status = 'failed' WHERE id = ? AND email_status != 'sent'").bind(orderId).run();
    }
  }
  return { orderId, access: await accessToken(orderId), emailSent: (await getOrder(orderId))?.email_status === "sent" };
}
