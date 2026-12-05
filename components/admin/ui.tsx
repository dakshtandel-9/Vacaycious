import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { initials } from "../../lib/admin-shared";

// Small presentational pieces with no hooks, usable from server and client components alike.

/** Status badges always carry a text label; the dot is a second cue, never the only one. */
export function Badge({ tone = "neutral", dot = true, children }: { tone?: string; dot?: boolean; children: ReactNode }) {
  return <span className={`adm-badge ${tone}${dot ? "" : " plain"}`}>{children}</span>;
}

export function TestBadge() {
  return <span className="adm-badge test plain" title="Placed with a dummy payment">Test</span>;
}

export function Avatar({ name, email, size }: { name: string; email: string; size?: "lg" }) {
  return <span className={size === "lg" ? "adm-avatar lg" : "adm-avatar"} aria-hidden="true">{initials(name, email)}</span>;
}

export function PageHead({ eyebrow, title, lead, children }: { eyebrow: string; title: string; lead?: ReactNode; children?: ReactNode }) {
  return <header className="adm-head">
    <div><p className="adm-eyebrow">{eyebrow}</p><h1>{title}</h1>{lead && <p className="adm-lead">{lead}</p>}</div>
    {children && <div className="adm-head-actions">{children}</div>}
  </header>;
}

/** Change vs the previous period of the same length. Up is good for every metric on the dashboard. */
export function Delta({ current, previous, period }: { current: number; previous: number | null; period: string }) {
  if (previous === null) return <span className="adm-delta-row"><span className="adm-delta-note">No earlier data yet</span></span>;
  const percent = previous === 0 ? 0 : Math.round(((current - previous) / previous) * 100);
  const tone = previous === 0 ? (current > 0 ? "up" : "flat") : percent > 0 ? "up" : percent < 0 ? "down" : "flat";
  const change = previous === 0 ? (current > 0 ? "New" : "No change") : percent === 0 ? "No change" : `${percent > 0 ? "+" : "−"}${Math.abs(percent)}%`;
  return <span className="adm-delta-row">
    <span className={`adm-delta ${tone}`}>{tone === "up" && <ArrowUpRight size={14} aria-hidden="true" />}{tone === "down" && <ArrowDownRight size={14} aria-hidden="true" />}{change}</span>
    <span className="adm-delta-note">{previous === 0 && current > 0 ? `none in prev. ${period}` : `vs prev. ${period}`}</span>
  </span>;
}

export function EmptyState({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return <div className="adm-empty">{icon}<strong>{title}</strong>{children && <p>{children}</p>}</div>;
}
