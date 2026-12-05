"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { BellRing, Download, Search, UserPlus, UsersRound, X } from "lucide-react";
import { saveContact } from "../../app/admin/actions";
import { LEAD_LABELS, LEAD_SOURCES, LEAD_STATUSES, LEAD_TONES, rupees, SEGMENT_LABELS, type LeadStatus, type Segment } from "../../lib/admin-shared";
import { Avatar, Badge, EmptyState } from "./ui";
import { useSave } from "./use-save";

export type CustomerRow = { key: string; name: string; email: string; phone: string; segment: Segment; status: LeadStatus; tags: string[]; orderCount: number; spentPaise: number; lastActiveLabel: string; hasAccount: boolean; followUpDue: boolean; followUpLabel: string };

function AddContact({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const save = useSave();
  const [form, setForm] = useState({ email: "", name: "", phone: "", source: "Instagram" });
  const set = (field: keyof typeof form) => (event: { target: { value: string } }) => setForm({ ...form, [field]: event.target.value });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.run(() => saveContact(null, form), "", (result) => { if (result.ok && result.key) router.push(`/admin/customers/${result.key}`); });
  }

  return <form className="adm-card adm-add" onSubmit={submit}>
    <header><h2>Add a contact</h2><button type="button" className="adm-icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button></header>
    <p className="adm-muted">For leads from Instagram, WhatsApp or referrals. If they buy later with this email, their orders join this record.</p>
    <div className="adm-form-grid">
      <label className="adm-field">Email<input required type="email" maxLength={254} value={form.email} onChange={set("email")} placeholder="name@example.com" /></label>
      <label className="adm-field">Name<input maxLength={100} value={form.name} onChange={set("name")} placeholder="Full name" /></label>
      <label className="adm-field">Phone<input type="tel" maxLength={20} value={form.phone} onChange={set("phone")} placeholder="+91 98765 43210" /></label>
      <label className="adm-field">Source<select value={form.source} onChange={set("source")}>{LEAD_SOURCES.map((source) => <option key={source}>{source}</option>)}</select></label>
    </div>
    {save.message && <p className={`adm-message ${save.message.tone}`} role="status">{save.message.text}</p>}
    <div className="adm-form-actions"><button type="submit" className="adm-btn" disabled={save.pending}>{save.pending ? "Adding…" : "Add contact"}</button><button type="button" className="adm-btn ghost" onClick={onClose}>Cancel</button></div>
  </form>;
}

export function CustomersTable({ rows }: { rows: CustomerRow[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<LeadStatus | "all" | "due">("all");
  const [segment, setSegment] = useState<Segment | "all">("all");
  const [adding, setAdding] = useState(false);

  const counts = useMemo(() => {
    const byStatus = Object.fromEntries(LEAD_STATUSES.map((option) => [option, 0])) as Record<LeadStatus, number>;
    for (const row of rows) byStatus[row.status] += 1;
    return { byStatus, due: rows.filter((row) => row.followUpDue).length };
  }, [rows]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => (status === "all" || (status === "due" ? row.followUpDue : row.status === status))
      && (segment === "all" || row.segment === segment)
      && (!q || `${row.name} ${row.email} ${row.phone} ${row.tags.join(" ")}`.toLowerCase().includes(q)));
  }, [rows, query, status, segment]);

  return <>
    {adding && <AddContact onClose={() => setAdding(false)} />}
    <div className="adm-filters">
      <label className="adm-search"><Search size={16} aria-hidden="true" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email, phone or tag" aria-label="Search customers" /></label>
      <label className="adm-select-inline"><span className="adm-sr">Segment</span><select value={segment} onChange={(event) => setSegment(event.target.value as Segment | "all")}><option value="all">All segments</option>{(Object.keys(SEGMENT_LABELS) as Segment[]).map((option) => <option key={option} value={option}>{SEGMENT_LABELS[option]}</option>)}</select></label>
      <div className="adm-push adm-head-actions">
        <a href="/api/admin/export?type=customers" className="adm-btn ghost"><Download size={15} aria-hidden="true" /> Export CSV</a>
        {!adding && <button type="button" className="adm-btn" onClick={() => setAdding(true)}><UserPlus size={15} aria-hidden="true" /> Add contact</button>}
      </div>
    </div>
    <div className="adm-chips adm-chips-row" role="group" aria-label="Pipeline status">
      <button type="button" className={status === "all" ? "adm-chip active" : "adm-chip"} aria-pressed={status === "all"} onClick={() => setStatus("all")}>Everyone <small>{rows.length}</small></button>
      {LEAD_STATUSES.map((option) => <button key={option} type="button" className={status === option ? "adm-chip active" : "adm-chip"} aria-pressed={status === option} onClick={() => setStatus(option)}>{LEAD_LABELS[option]} <small>{counts.byStatus[option]}</small></button>)}
      {counts.due > 0 && <button type="button" className={status === "due" ? "adm-chip active due" : "adm-chip due"} aria-pressed={status === "due"} onClick={() => setStatus("due")}><BellRing size={13} aria-hidden="true" /> Follow-up due <small>{counts.due}</small></button>}
    </div>
    <section className="adm-card flush">
      {visible.length ? <table className="adm-table rows">
        <thead><tr><th scope="col">Contact</th><th scope="col">Segment</th><th scope="col">Status</th><th scope="col" className="adm-num">Orders</th><th scope="col" className="adm-num">Spent</th><th scope="col">Last active</th></tr></thead>
        <tbody>{visible.map((row) => <tr key={row.key}>
          <td data-label="Contact"><Link href={`/admin/customers/${row.key}`} className="adm-contact"><Avatar name={row.name} email={row.email} /><span><strong>{row.name || row.email}</strong><small>{row.email}</small></span></Link>{row.tags.length > 0 && <span className="adm-tags">{row.tags.map((tag) => <span key={tag}>{tag}</span>)}</span>}</td>
          <td data-label="Segment"><Badge dot={false}>{SEGMENT_LABELS[row.segment]}</Badge>{!row.hasAccount && row.orderCount > 0 && <small>Guest checkout</small>}</td>
          <td data-label="Status"><Badge tone={LEAD_TONES[row.status]}>{LEAD_LABELS[row.status]}</Badge>{row.followUpLabel && <small className={row.followUpDue ? "adm-due" : undefined}>{row.followUpDue ? "Follow up " : "Next: "}{row.followUpLabel}</small>}</td>
          <td data-label="Orders" className="adm-num">{row.orderCount}</td>
          <td data-label="Spent" className="adm-num"><strong>{rupees(row.spentPaise)}</strong></td>
          <td data-label="Last active">{row.lastActiveLabel}</td>
        </tr>)}</tbody>
      </table> : <EmptyState icon={<UsersRound size={28} />} title={rows.length ? "No one matches." : "No contacts yet."}>{rows.length ? "Try a different search or filter." : "Buyers, account sign-ups and contacts you add all appear here."}</EmptyState>}
      {rows.length > 0 && <p className="adm-table-foot">{visible.length} of {rows.length} contacts</p>}
    </section>
  </>;
}
