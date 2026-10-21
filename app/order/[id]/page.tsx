import type { Metadata } from "next";
import Link from "next/link";
import { Download, MailCheck, ShieldCheck } from "lucide-react";
import { getOrder, getOrderItems } from "../../../lib/fulfilment";
import { validAccessToken } from "../../../lib/security";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your downloads" };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ access?: string }> }) {
  const { id } = await params;
  const { access = "" } = await searchParams;
  const valid = /^[a-f0-9-]{36}$/i.test(id) && access && await validAccessToken(id, access);
  const order = valid ? await getOrder(id) : null;
  if (!order || order.status !== "paid") return <main className="wrap utility-page receipt-page"><p className="eyebrow">Your downloads</p><h1>Access link unavailable.</h1><p className="utility-lead">Use the private link from your purchase email to view your PDFs.</p><Link href="/guides" className="pill-button">Explore guides</Link></main>;
  const items = await getOrderItems(id);
  return <main className="wrap utility-page receipt-page"><div className="success-mark"><ShieldCheck size={36} /></div><p className="eyebrow">Payment complete</p><h1>Your journey starts here.</h1><p className="utility-lead">Thank you, {order.customer_name}. Your PDFs are ready to download.</p><div className="receipt-card"><div className="receipt-heading"><h2>Your downloads</h2><span>{items.length} {items.length === 1 ? "PDF" : "PDFs"}</span></div>{items.map((item) => <div className="receipt-item" key={item.product_id}><div><strong>{item.title}</strong><span>Digital PDF</span></div><a href={`/api/download/${encodeURIComponent(id)}/${encodeURIComponent(item.product_id)}?access=${encodeURIComponent(access)}`} className="outline-button" download><Download size={17} /> Download PDF</a></div>)}<p className="receipt-email"><MailCheck size={18} /> {order.email_status === "sent" ? `Download links were emailed to ${order.customer_email}.` : `Keep this page open or bookmark it. Email delivery to ${order.customer_email} is pending setup or retry.`}</p></div><p className="receipt-note">Order #{id.slice(0, 8).toUpperCase()} · Paid ₹{(order.amount_paise / 100).toLocaleString("en-IN")}</p><Link href="/guides" className="under-link">Explore more guides →</Link></main>;
}
