"use client";

import { useId, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Search, Trash2, Upload } from "lucide-react";
import { ContentIcon } from "../storefront/content-icon";
import { iconNames } from "../../lib/guide-content";
import { useMediaUploadStatus } from "./media-upload-status";

type Value = string | number | boolean | null | Value[] | { [key: string]: Value };
const labels: Record<string, string> = { enabled: "Show this section", eyebrow: "Small heading above the title", title: "Heading", text: "Description", image: "Image", alt: "Image description (accessibility)", button: "Button text", previewButton: "Preview button text", notes: "Small details below the button", items: "Cards", icon: "Icon", mode: "Card style", cartButton: "Add to cart button text", addedButton: "Added to cart text", viewCartButton: "View cart button text", secureText: "Payment note", note: "Decorative note", points: "Benefits", priceNote: "Price note", buyButton: "Payment button text", images: "Preview page images", dismissButton: "Dismiss button text", helpIcon: "Contact card icon", helpTitle: "Contact card heading", helpText: "Contact card description", href: "Button link", name: "Name", quote: "Review text", city: "City", topic: "Review topic", initials: "Fallback initials", tone: "Avatar background", avatar: "Profile photo", illustrativeAvatar: "Photo is illustrative", sample: "Mark as a sample review", question: "Question", answer: "Answer", id: "Unique ID" };
const nice = (key: string) => labels[key] || key.replace(/([A-Z])/g, " $1").replace(/^./, (x) => x.toUpperCase());
const isObject = (value: Value): value is Record<string, Value> => value !== null && typeof value === "object" && !Array.isArray(value);

function blank(value: Value, key = ""): Value {
  if (key === "id") return crypto.randomUUID();
  if (key === "icon" || key === "helpIcon") return "Compass";
  if (key === "tone") return "rose";
  if (key === "mode") return "icons";
  if (typeof value === "boolean") return ["sample", "illustrativeAvatar", "enabled"].includes(key);
  if (Array.isArray(value)) return [];
  if (isObject(value)) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, blank(v, k)]));
  return typeof value === "number" ? 0 : "";
}

/** Sends one image or PDF through the same-origin admin route and returns its public URL. */
export async function uploadMedia(file: File) {
  const body = new FormData(); body.append("file", file);
  const response = await fetch("/api/admin/media", { method: "POST", body });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Upload failed.");
  return result.url as string;
}

export function MediaField({ label, value, onChange, pdf = false, onBusy }: { label: string; value: string; onChange: (url: string) => void; pdf?: boolean; onBusy?: (busy: boolean) => void }) {
  const id = useId();
  const storage = useMediaUploadStatus();
  const uploadUnavailable = storage === null || storage?.ready === false;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function upload(file?: File) {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) { setError("Choose a file under 4 MB, or paste a hosted URL."); return; }
    setError(""); setBusy(true); onBusy?.(true);
    try { onChange(await uploadMedia(file)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Upload failed. Please try again."); }
    finally { setBusy(false); onBusy?.(false); }
  }
  return <div className="content-media"><label htmlFor={id}>{label}</label>{!pdf && value && <div className="content-media-preview"><img src={value} alt="Current selection" /></div>}<div className="content-media-input"><input id={id} value={value} onChange={(event) => onChange(event.target.value)} placeholder={pdf ? "/files/guide.pdf or https://…" : "/assets/image.webp or https://…"} maxLength={1500} /><label className="adm-btn content-upload" data-disabled={busy || uploadUnavailable} title={uploadUnavailable ? "Connect Cloudflare R2 to upload files. Hosted URLs still work." : undefined}><Upload size={15} />{busy ? "Uploading…" : storage === null ? "Checking uploads…" : "Upload"}<input type="file" accept={pdf ? "application/pdf" : "image/jpeg,image/png,image/webp"} disabled={busy || uploadUnavailable} onChange={(event) => { void upload(event.target.files?.[0]); event.target.value = ""; }} /></label></div><small>{uploadUnavailable ? "Paste a hosted URL here. File upload controls become available when Cloudflare R2 is ready." : `${pdf ? "PDF" : "JPG, PNG or WebP"}, up to 4 MB. You can also paste a hosted URL.`}</small>{error && <p role="alert" className="content-error">{error}</p>}</div>;
}

function IconPicker({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const id = useId();
  return <div className="content-icon-picker"><span>{label}</span><button type="button" className="content-icon-current" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}><ContentIcon name={value as typeof iconNames[number]} size={22} />{value}<span>Change icon</span></button>{open && <div id={id} className="content-icon-options"><label><Search size={15} /><input aria-label="Search Lucide icons" placeholder="Search icons…" value={query} onChange={(event) => setQuery(event.target.value)} /></label><small>Lucide icon library</small><div>{iconNames.filter((name) => name.toLowerCase().includes(query.toLowerCase())).map((name) => <button key={name} type="button" aria-label={`Select ${name} icon`} aria-pressed={name === value} onClick={() => { onChange(name); setOpen(false); }}><ContentIcon name={name} size={23} /><span>{name}</span></button>)}</div></div>}</div>;
}

const arrayTemplates: Record<string, Value> = {
  notes: { icon: "Download", text: "" }, images: { image: "", alt: "" }, points: "", items: { icon: "Compass", title: "", text: "" },
};
export function ContentFields({ value, onChange, path = "", onUploadBusy }: { value: unknown; onChange: (value: unknown) => void; path?: string; onUploadBusy?: (busy: boolean) => void }) {
  const data = value as Record<string, Value>;
  return <div className="content-fields">{Object.entries(data).map(([key, current]) => {
    const label = nice(key);
    const update = (next: Value) => onChange({ ...data, [key]: next });
    if (typeof current === "boolean") return <label className="content-checkbox" key={key}><input type="checkbox" checked={current} onChange={(event) => update(event.target.checked)} />{label}</label>;
    if (key === "icon" || key === "helpIcon") return <IconPicker key={key} label={label} value={String(current)} onChange={update} />;
    if (["image", "avatar"].includes(key)) return <MediaField key={key} label={label} value={String(current)} onChange={update} onBusy={onUploadBusy} />;
    if (key === "mode" || key === "tone") return <label key={key}>{label}<select value={String(current)} onChange={(event) => update(event.target.value)}>{(key === "mode" ? ["images", "icons"] : ["rose", "sand", "lilac"]).map((option) => <option key={option} value={option}>{nice(option)}</option>)}</select></label>;
    if (Array.isArray(current)) {
      const template = current[0] || (path === "reviews" ? { id: "", name: "", city: "", initials: "", tone: "rose", topic: "", quote: "", sample: true, avatar: "", illustrativeAvatar: true } : path === "faq" ? { question: "", answer: "" } : path === "places" ? { title: "", text: "", icon: "MapPin", image: "", alt: "" } : arrayTemplates[key] || "");
      const fixed = path === "ribbon" && key === "items";
      const max = key === "notes" ? 8 : key === "points" || key === "images" || path === "places" ? 12 : path === "reviews" ? 100 : path === "faq" ? 30 : 16;
      const minimum = fixed ? 4 : ["inside", "places", "offer"].includes(path) ? 1 : 0;
      const move = (index: number, delta: number) => { const next = [...current]; [next[index], next[index + delta]] = [next[index + delta], next[index]]; update(next); };
      return <fieldset key={key} className="content-repeater"><legend>{path === "faq" ? "Questions" : path === "reviews" ? "Reviews" : label}<span>{current.length}{fixed ? " / 4" : ""}</span></legend>{current.map((item, index) => <details key={index} className="content-repeater-item" open={current.length < 5 || undefined}><summary><span>{String(index + 1).padStart(2, "0")}</span><strong>{isObject(item) ? String(item.title || item.name || item.question || item.text || `Item ${index + 1}`) : String(item || `Item ${index + 1}`)}</strong></summary><div className="content-repeater-body">{isObject(item) ? <ContentFields path={`${path}.${key}`} value={item} onChange={(next) => update(current.map((v, i) => i === index ? next as Value : v))} onUploadBusy={onUploadBusy} /> : <label>{label}<textarea value={String(item)} onChange={(event) => update(current.map((v, i) => i === index ? event.target.value : v))} rows={2} maxLength={240} /></label>}<div className="content-repeater-actions"><button type="button" className="adm-btn" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move item ${index + 1} up`}><ArrowUp size={14} />Up</button><button type="button" className="adm-btn" disabled={index === current.length - 1} onClick={() => move(index, 1)} aria-label={`Move item ${index + 1} down`}><ArrowDown size={14} />Down</button>{!fixed && <button type="button" className="adm-btn" disabled={current.length <= minimum} onClick={() => update(current.filter((_, i) => i !== index))}><Trash2 size={14} />Remove</button>}</div></div></details>)}{!fixed && <button type="button" className="adm-btn" disabled={current.length >= max} onClick={() => update([...current, blank(template)])}><Plus size={15} />Add {path === "faq" ? "question" : path === "reviews" ? "review" : key === "images" ? "image" : "item"}</button>}</fieldset>;
    }
    const multiline = ["text", "title", "quote", "answer", "helpText", "note"].includes(key);
    return <label key={key}>{label}{multiline ? <textarea value={String(current ?? "")} rows={key === "title" ? 2 : 3} maxLength={key === "title" ? 240 : 3000} onChange={(event) => update(event.target.value)} /> : <input value={String(current ?? "")} maxLength={key === "href" ? 1500 : 240} onChange={(event) => update(event.target.value)} />}</label>;
  })}</div>;
}
