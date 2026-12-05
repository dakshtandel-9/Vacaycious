"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { CalendarClock, CircleCheck, ExternalLink, Mail, MessageCircle, RotateCcw, Video } from "lucide-react";
import { updateCoaching } from "../../app/admin/actions";
import { COACHING_LABELS, COACHING_STATUSES, COACHING_TONES, type CoachingStatus } from "../../lib/admin-shared";
import { Badge, EmptyState, TestBadge } from "./ui";
import { useSave } from "./use-save";

export type SessionRow = { orderId: string; customerKey: string; name: string; email: string; phone: string; whatsapp: string | null; boughtLabel: string; waitingLabel: string; status: CoachingStatus; dayLabel: string; timeLabel: string; scheduledInput: string; meetingLink: string; test: boolean; mailto: string; sortAt: number };

const EMPTY: Record<CoachingStatus, string> = {
  "to-schedule": "Nothing waiting. New coaching bookings land here.",
  scheduled: "No calls on the calendar.",
  completed: "Completed calls will collect here.",
  cancelled: "No cancelled sessions.",
};

function SessionCard({ session, onMoved }: { session: SessionRow; onMoved: (status: CoachingStatus) => void }) {
  const save = useSave();
  const [editing, setEditing] = useState(false);
  const [when, setWhen] = useState(session.scheduledInput);
  const [link, setLink] = useState(session.meetingLink);
  const scheduled = Boolean(session.scheduledInput);

  function move(status: CoachingStatus, scheduledAt = session.scheduledInput, meetingLink = session.meetingLink) {
    save.run(() => updateCoaching(session.orderId, { status, scheduledAt, meetingLink }), "", () => { setEditing(false); onMoved(status); });
  }

  function schedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    move("scheduled", when, link.trim());
  }

  const who = session.name || session.email;
  return <article className={`adm-pass ${session.status}`}>
    <div className="adm-pass-stub">
      <small>{scheduled ? "Video call" : "Not scheduled"}</small>
      <strong>{scheduled ? session.dayLabel : "Pick a time"}</strong>
      <span>{scheduled ? `${session.timeLabel} IST` : session.waitingLabel}</span>
    </div>
    <div className="adm-pass-body">
      <header>
        <div><Link href={`/admin/customers/${session.customerKey}`} className="adm-link"><strong>{who}</strong></Link><small>{session.email}{session.phone ? ` · ${session.phone}` : ""}</small></div>
        <Badge tone={COACHING_TONES[session.status]}>{COACHING_LABELS[session.status]}</Badge>
      </header>
      <p className="adm-pass-meta"><span>Booked {session.boughtLabel}</span><span className="adm-mono">#{session.orderId}</span>{session.test && <TestBadge />}</p>

      {editing ? <form className="adm-pass-form" onSubmit={schedule}>
        <label className="adm-field">Date and time (IST)<input type="datetime-local" required value={when} onChange={(event) => setWhen(event.target.value)} /></label>
        <label className="adm-field">Meeting link<input type="url" value={link} onChange={(event) => setLink(event.target.value)} placeholder="https://meet.google.com/…" /></label>
        <div className="adm-form-actions"><button type="submit" className="adm-btn" disabled={save.pending}>{save.pending ? "Saving…" : scheduled ? "Save new time" : "Schedule call"}</button><button type="button" className="adm-btn ghost" onClick={() => setEditing(false)}>Cancel</button></div>
        <small className="adm-muted">The time and link show in the customer’s account straight away.</small>
      </form> : <div className="adm-pass-actions">
        {session.status === "to-schedule" && <>
          <button type="button" className="adm-btn" onClick={() => setEditing(true)}><CalendarClock size={15} aria-hidden="true" /> Schedule call</button>
          <a href={session.mailto} className="adm-btn ghost"><Mail size={15} aria-hidden="true" /> Email to pick a time</a>
        </>}
        {session.status === "scheduled" && <>
          {session.meetingLink && <a href={session.meetingLink} target="_blank" rel="noopener noreferrer" className="adm-btn"><Video size={15} aria-hidden="true" /> Join call</a>}
          <button type="button" className="adm-btn ghost" onClick={() => move("completed")} disabled={save.pending}><CircleCheck size={15} aria-hidden="true" /> Mark completed</button>
          <button type="button" className="adm-btn ghost" onClick={() => setEditing(true)}><CalendarClock size={15} aria-hidden="true" /> Reschedule</button>
          <a href={session.mailto} className="adm-btn ghost"><Mail size={15} aria-hidden="true" /> Email details</a>
        </>}
        {(session.status === "completed" || session.status === "cancelled") && <button type="button" className="adm-btn ghost" onClick={() => move(scheduled ? "scheduled" : "to-schedule")} disabled={save.pending}><RotateCcw size={15} aria-hidden="true" /> Reopen</button>}
        {session.whatsapp && <a href={session.whatsapp} target="_blank" rel="noopener noreferrer" className="adm-btn ghost"><MessageCircle size={15} aria-hidden="true" /> WhatsApp</a>}
        {(session.status === "to-schedule" || session.status === "scheduled") && <button type="button" className="adm-text-btn" onClick={() => { if (window.confirm(`Cancel ${who}’s coaching session? You can reopen it later.`)) move("cancelled"); }} disabled={save.pending}>Cancel session</button>}
        {session.meetingLink && session.status !== "scheduled" && <a href={session.meetingLink} target="_blank" rel="noopener noreferrer" className="adm-text-btn"><ExternalLink size={13} aria-hidden="true" /> Meeting link</a>}
      </div>}
      {save.message && <p className={`adm-message ${save.message.tone}`} role="status">{save.message.text}</p>}
    </div>
  </article>;
}

export function CoachingBoard({ sessions }: { sessions: SessionRow[] }) {
  const counts = Object.fromEntries(COACHING_STATUSES.map((status) => [status, sessions.filter((session) => session.status === status).length])) as Record<CoachingStatus, number>;
  const [tab, setTab] = useState<CoachingStatus>(counts["to-schedule"] || !counts.scheduled ? "to-schedule" : "scheduled");
  // Waiting and upcoming: soonest first. Finished: most recent first.
  const visible = sessions.filter((session) => session.status === tab).sort((a, b) => (tab === "completed" || tab === "cancelled" ? b.sortAt - a.sortAt : a.sortAt - b.sortAt));

  return <>
    <div className="adm-filters">
      <div className="adm-chips" role="group" aria-label="Session status">{COACHING_STATUSES.map((status) => <button key={status} type="button" className={tab === status ? "adm-chip active" : "adm-chip"} aria-pressed={tab === status} onClick={() => setTab(status)}>{COACHING_LABELS[status]} <small>{counts[status]}</small></button>)}</div>
    </div>
    {visible.length ? <div className="adm-passes">{visible.map((session) => <SessionCard key={session.orderId} session={session} onMoved={setTab} />)}</div>
      : <section className="adm-card"><EmptyState icon={<Video size={28} />} title={COACHING_LABELS[tab]}>{EMPTY[tab]}</EmptyState></section>}
  </>;
}
