import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, Mail, MessageCircle, Phone, ReceiptText } from "lucide-react";
import { CustomerCrm } from "../../../../components/admin/customer-crm";
import { Avatar, Badge, EmptyState, TestBadge } from "../../../../components/admin/ui";
import { getAdmin } from "../../../../lib/admin-auth";
import { blankCustomer, emailFromKey, loadAdminData } from "../../../../lib/admin-data";
import { COACHING_LABELS, COACHING_TONES, formatDate, formatDateTime, LEAD_LABELS, LEAD_TONES, METHOD_LABELS, rupees, SEGMENT_LABELS, whatsappLink } from "../../../../lib/admin-shared";
export const metadata: Metadata = { title: "Customer" };

export default async function AdminCustomer({ params }: { params: Promise<{ key: string }> }) {
  if (!(await getAdmin())) return null;
  const { key } = await params;
  const email = emailFromKey(key);
  if (!email) notFound();
  const data = await loadAdminData();
  const customer = data.customers.find((c) => c.key === key) ?? blankCustomer(email);
  const orders = data.orders.filter((order) => order.email === email);
  const whatsapp = whatsappLink(customer.phone);
  const profile: [string, string][] = [
    ["Travel pace", customer.travelStyle], ["Usually travels with", customer.travellingWith], ["Home city", customer.homeCity], ["Source", customer.source],
    ["Account", customer.hasAccount ? `Since ${formatDate(customer.accountCreatedAt)}` : "No account yet (guest)"], ["Added to CRM", customer.addedAt ? formatDate(customer.addedAt) : ""],
  ];

  return <>
    <Link href="/admin/customers" className="adm-back"><ArrowLeft size={16} aria-hidden="true" /> Customers</Link>
    <section className="adm-profile">
      <Avatar name={customer.name} email={email} size="lg" />
      <div className="adm-profile-main">
        <h1>{customer.name || email}</h1>
        <p>{email}{customer.phone ? ` · ${customer.phone}` : ""}{customer.homeCity ? ` · ${customer.homeCity}` : ""}</p>
        <div className="adm-badges"><Badge dot={false}>{SEGMENT_LABELS[customer.segment]}</Badge><Badge tone={LEAD_TONES[customer.status]}>{LEAD_LABELS[customer.status]}</Badge>{customer.tags.map((tag) => <span key={tag} className="adm-tag static">{tag}</span>)}</div>
      </div>
      <div className="adm-profile-actions">
        <a href={`mailto:${email}`} className="adm-btn ghost"><Mail size={15} aria-hidden="true" /> Email</a>
        {whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="adm-btn ghost"><MessageCircle size={15} aria-hidden="true" /> WhatsApp</a>}
        {customer.phone && <a href={`tel:${customer.phone.replace(/[^\d+]/g, "")}`} className="adm-btn ghost"><Phone size={15} aria-hidden="true" /> Call</a>}
      </div>
    </section>

    <section className="adm-stats" aria-label="Customer totals">
      <div><span>Total spent</span><strong>{rupees(customer.spentPaise)}</strong></div>
      <div><span>Orders</span><strong>{customer.orderCount}</strong></div>
      <div><span>First order</span><strong>{formatDate(customer.firstOrderAt)}</strong></div>
      <div><span>Last active</span><strong>{formatDate(customer.lastActiveAt)}</strong></div>
    </section>

    <div className="adm-detail">
      <div className="adm-stack">
        <CustomerCrm contact={{ key, email, name: customer.name, phone: customer.phone, source: customer.source, status: customer.status, tags: customer.tags, followUpOn: customer.followUpOn, notes: customer.notes.map((note) => ({ id: note.id, text: note.text, atLabel: formatDateTime(note.at), by: note.by })) }} />
      </div>
      <div className="adm-stack">
        <section className="adm-card">
          <header className="adm-card-head"><h2>Orders</h2>{orders.length > 0 && <span className="adm-muted">{rupees(customer.spentPaise)}</span>}</header>
          {orders.length ? <ul className="adm-orders">{orders.map((order) => <li key={order.orderId}>
            <header><div><strong className="adm-mono">#{order.orderId}</strong><small>{formatDateTime(order.createdAt)} · {METHOD_LABELS[order.method] ?? "Online"}</small></div><span className="adm-list-end"><strong>{rupees(order.totalPaise)}</strong>{order.test && <TestBadge />}</span></header>
            {order.items.map((item) => <p key={item.id} className="adm-order-item"><span>{item.title}</span>{order.coaching && item.id.startsWith("coaching") ? <Link href="/admin/coaching"><Badge tone={COACHING_TONES[order.coaching.status]}>{COACHING_LABELS[order.coaching.status]}{order.coaching.status === "scheduled" ? ` · ${formatDateTime(order.coaching.scheduledAt)}` : ""}</Badge></Link> : <a href={`/download/${item.id}`} download className="adm-more">PDF</a>}</p>)}
            <a href={`/invoice?${new URLSearchParams({ order: order.orderId, items: order.items.map((item) => item.id).join(","), method: order.method, name: order.name, email: order.email })}`} download className="adm-more"><FileText size={14} aria-hidden="true" /> Invoice</a>
          </li>)}</ul> : <EmptyState icon={<ReceiptText size={26} />} title="No orders yet.">{data.hideTest && data.testOrderCount ? "Test orders are hidden. Include them from the sidebar." : "Anything they buy with this email shows up here."}</EmptyState>}
        </section>
        <section className="adm-card">
          <h2>Travel profile</h2>
          <dl className="adm-dl">{profile.filter(([label, value]) => value || label !== "Added to CRM").map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || <span className="adm-muted">Not given</span>}</dd></div>)}</dl>
        </section>
      </div>
    </div>
  </>;
}
