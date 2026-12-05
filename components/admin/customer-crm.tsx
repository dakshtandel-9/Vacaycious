"use client";

import { FormEvent, useState } from "react";
import { Trash2, X } from "lucide-react";
import { addNote, deleteNote, saveContact, updateLead } from "../../app/admin/actions";
import { LEAD_LABELS, LEAD_SOURCES, LEAD_STATUSES, LEAD_TONES, type LeadStatus } from "../../lib/admin-shared";
import { useSave, type SaveMessage } from "./use-save";

export type CrmContact = { key: string; email: string; name: string; phone: string; source: string; status: LeadStatus; tags: string[]; followUpOn: string; notes: { id: string; text: string; atLabel: string; by: string }[] };

function Message({ message }: { message: SaveMessage }) {
  return message ? <span className={`adm-message ${message.tone}`} role="status">{message.text}</span> : null;
}

function Pipeline({ contact }: { contact: CrmContact }) {
  const save = useSave();
  const [status, setStatus] = useState(contact.status);
  const [followUpOn, setFollowUpOn] = useState(contact.followUpOn);
  const [tags, setTags] = useState(contact.tags);
  const [draft, setDraft] = useState("");

  function addTag() {
    const tag = draft.trim().replace(/,+$/, "").slice(0, 24);
    if (tag && tags.length < 10 && !tags.some((existing) => existing.toLowerCase() === tag.toLowerCase())) setTags([...tags, tag]);
    setDraft("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const pending = draft.trim() ? [...tags, draft.trim().slice(0, 24)] : tags;
    setDraft("");
    setTags(pending);
    save.run(() => updateLead(contact.key, { status, tags: pending, followUpOn }), "Saved");
  }

  return <form className="adm-card" onSubmit={submit}>
    <h2>Pipeline</h2>
    <fieldset className="adm-status-picker">
      <legend className="adm-sr">Status</legend>
      {LEAD_STATUSES.map((option) => <label key={option} className={`adm-status ${LEAD_TONES[option]}${status === option ? " active" : ""}`}><input type="radio" name="lead-status" value={option} checked={status === option} onChange={() => setStatus(option)} />{LEAD_LABELS[option]}</label>)}
    </fieldset>
    <div className="adm-form-grid two">
      <label className="adm-field">Next follow-up<input type="date" value={followUpOn} onChange={(event) => setFollowUpOn(event.target.value)} /></label>
      <div className="adm-field"><span id={`tags-${contact.key}`}>Tags</span>
        <div className="adm-tag-input">
          {tags.map((tag) => <span key={tag} className="adm-tag">{tag}<button type="button" onClick={() => setTags(tags.filter((existing) => existing !== tag))} aria-label={`Remove tag ${tag}`}><X size={12} /></button></span>)}
          {tags.length < 10 && <input aria-labelledby={`tags-${contact.key}`} value={draft} maxLength={24} placeholder={tags.length ? "Add tag" : "honeymoon, Bali, family…"}
            onChange={(event) => setDraft(event.target.value)} onBlur={addTag}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === ",") { event.preventDefault(); addTag(); }
              else if (event.key === "Backspace" && !draft && tags.length) setTags(tags.slice(0, -1));
            }} />}
        </div>
      </div>
    </div>
    <div className="adm-form-actions"><button type="submit" className="adm-btn" disabled={save.pending}>{save.pending ? "Saving…" : "Save pipeline"}</button><Message message={save.message} /></div>
  </form>;
}

function Notes({ contact }: { contact: CrmContact }) {
  const save = useSave();
  const [text, setText] = useState("");
  const [removing, setRemoving] = useState<string | null>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.run(() => addNote(contact.key, text), "", () => setText(""));
  }

  function remove(id: string) {
    if (!window.confirm("Delete this note? This can’t be undone.")) return;
    setRemoving(id);
    save.run(() => deleteNote(contact.key, id), "", () => setRemoving(null));
  }

  return <section className="adm-card">
    <h2>Notes <small>{contact.notes.length}</small></h2>
    <form onSubmit={submit} className="adm-note-form">
      <label className="adm-sr" htmlFor={`note-${contact.key}`}>New note</label>
      <textarea id={`note-${contact.key}`} value={text} onChange={(event) => setText(event.target.value)} rows={3} maxLength={2000} placeholder="Call notes, trip dates, budget, who’s travelling…" />
      <div className="adm-form-actions"><button type="submit" className="adm-btn" disabled={save.pending || !text.trim()}>{save.pending && !removing ? "Saving…" : "Add note"}</button><Message message={save.message} /></div>
    </form>
    {contact.notes.length ? <ol className="adm-route">{contact.notes.map((note) => <li key={note.id} className={removing === note.id ? "removing" : undefined}>
      <p>{note.text}</p>
      <small>{note.atLabel} · {note.by}</small>
      <button type="button" className="adm-icon-btn adm-note-delete" onClick={() => remove(note.id)} disabled={save.pending} aria-label="Delete note" title="Delete note"><Trash2 size={14} /></button>
    </li>)}</ol> : <p className="adm-muted">No notes yet. Notes are private to the admin.</p>}
  </section>;
}

function ContactDetails({ contact }: { contact: CrmContact }) {
  const save = useSave();
  const [form, setForm] = useState({ name: contact.name, phone: contact.phone, source: contact.source });
  const set = (field: keyof typeof form) => (event: { target: { value: string } }) => setForm({ ...form, [field]: event.target.value });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.run(() => saveContact(contact.key, form), "Saved");
  }

  return <form className="adm-card" onSubmit={submit}>
    <h2>Contact details</h2>
    <div className="adm-form-grid two">
      <label className="adm-field">Name<input maxLength={100} value={form.name} onChange={set("name")} placeholder="Full name" /></label>
      <label className="adm-field">Phone<input type="tel" maxLength={20} value={form.phone} onChange={set("phone")} placeholder="+91 98765 43210" /></label>
      <label className="adm-field">Source<select value={form.source} onChange={set("source")}><option value="">Not set</option>{LEAD_SOURCES.map((source) => <option key={source}>{source}</option>)}</select></label>
      <label className="adm-field">Email<input value={contact.email} disabled title="Orders are matched by email, so it can’t be changed" /></label>
    </div>
    <div className="adm-form-actions"><button type="submit" className="adm-btn ghost" disabled={save.pending}>{save.pending ? "Saving…" : "Save details"}</button><Message message={save.message} /></div>
  </form>;
}

export function CustomerCrm({ contact }: { contact: CrmContact }) {
  return <>
    <Pipeline contact={contact} />
    <Notes contact={contact} />
    <ContactDetails contact={contact} />
  </>;
}
