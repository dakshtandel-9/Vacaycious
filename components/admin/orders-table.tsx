"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Download, FileText, ReceiptText, Search } from "lucide-react";
import { COACHING_LABELS, COACHING_TONES, rupees, type CoachingStatus } from "../../lib/admin-shared";
import { Badge, EmptyState, TestBadge } from "./ui";

export type OrderRow = { orderId: string; createdLabel: string; name: string; email: string; customerKey: string; items: { id: string; title: string }[]; totalPaise: number; methodLabel: string; test: boolean; coaching: CoachingStatus | null; invoiceUrl: string };

type Kind = "all" | "guides" | "coaching";
const KIND_LABELS: Record<Kind, string> = { all: "All", guides: "Guides", coaching: "Coaching" };

export function OrdersTable({ rows }: { rows: OrderRow[] }) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<Kind>("all");
  const counts: Record<Kind, number> = { all: rows.length, guides: rows.filter((row) => !row.coaching).length, coaching: rows.filter((row) => row.coaching).length };
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => (kind === "all" || (kind === "coaching") === Boolean(row.coaching))
      && (!q || `${row.orderId} ${row.name} ${row.email} ${row.items.map((item) => item.title).join(" ")}`.toLowerCase().includes(q)));
  }, [rows, query, kind]);
  const total = visible.reduce((sum, row) => sum + row.totalPaise, 0);

  return <>
    <div className="adm-filters">
      <label className="adm-search"><Search size={16} aria-hidden="true" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email, order or guide" aria-label="Search orders" /></label>
      <div className="adm-chips" role="group" aria-label="Order type">{(Object.keys(KIND_LABELS) as Kind[]).map((option) => <button key={option} type="button" className={kind === option ? "adm-chip active" : "adm-chip"} aria-pressed={kind === option} onClick={() => setKind(option)}>{KIND_LABELS[option]} <small>{counts[option]}</small></button>)}</div>
      <a href="/api/admin/export?type=orders" className="adm-btn ghost adm-push"><Download size={15} aria-hidden="true" /> Export CSV</a>
    </div>
    <section className="adm-card flush">
      {visible.length ? <table className="adm-table rows">
        <thead><tr><th scope="col">Order</th><th scope="col">Customer</th><th scope="col">Items</th><th scope="col">Payment</th><th scope="col" className="adm-num">Total</th><th scope="col"><span className="adm-sr">Invoice</span></th></tr></thead>
        <tbody>{visible.map((row) => <tr key={row.orderId}>
          <td data-label="Order"><strong className="adm-mono">#{row.orderId}</strong><small>{row.createdLabel}</small></td>
          <td data-label="Customer"><Link href={`/admin/customers/${row.customerKey}`} className="adm-link">{row.name || row.email}</Link><small>{row.email}</small></td>
          <td data-label="Items">{row.items.map((item) => <span key={item.id} className="adm-item">{item.title}</span>)}{row.coaching && <Badge tone={COACHING_TONES[row.coaching]}>{COACHING_LABELS[row.coaching]}</Badge>}</td>
          <td data-label="Payment"><span>{row.methodLabel}</span>{row.test && <TestBadge />}</td>
          <td data-label="Total" className="adm-num"><strong>{rupees(row.totalPaise)}</strong></td>
          <td className="adm-cell-action"><a href={row.invoiceUrl} download className="adm-icon-btn" aria-label={`Download invoice for order ${row.orderId}`} title="Download invoice"><FileText size={16} /></a></td>
        </tr>)}</tbody>
      </table> : <EmptyState icon={<ReceiptText size={28} />} title={rows.length ? "No orders match." : "No orders yet."}>{rows.length ? "Try a different search or filter." : "Orders appear here as soon as someone checks out."}</EmptyState>}
      {rows.length > 0 && <p className="adm-table-foot">{visible.length} of {rows.length} orders · {rupees(total)}</p>}
    </section>
  </>;
}
