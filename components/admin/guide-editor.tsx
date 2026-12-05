"use client";

import Link from "next/link";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ArrowLeft, Check, ExternalLink, Eye, Save, X } from "lucide-react";
import { saveCatalogProduct, saveSharedGuideContent } from "../../app/admin/catalog-actions";
import { productSchema, type EditableProduct } from "../../lib/catalog-schema";
import { sharedGuideSchema, type SharedGuideContent } from "../../lib/guide-content";
import { toView } from "../../lib/product-view";
import { GuideLanding } from "../storefront/guide-landing";
import { ContentFields, MediaField } from "./content-fields";
import { MediaUploadStatus } from "./media-upload-status";
import { ReelsEditor } from "./reels-editor";

const sections = [
  ["catalog", "Product details", "Title, page URL, price and PDF"],
  ["hero", "01 · Hero", "Main image, heading and buttons"],
  ["ribbon", "02 · Four highlights", "Icons and text below the hero"],
  ["inside", "03 · Inside the guide", "Topic cards and section heading"],
  ["showcase", "04 · Guide showcase", "Single mockup image and copy"],
  ["places", "05 · Destination highlights", "Image cards or planning icons"],
  ["offer", "06 · Purchase offer", "Mockup, benefits and buttons"],
  ["cta", "07 · Final CTA", "Background image and sales message"],
  ["preview", "Page preview", "Uploaded page images and labels"],
  ["purchaseBar", "Bottom payment bar", "Cart, payment and price labels"],
  ["popup", "Product pop-up", "Image, message and button labels"],
] as const;
type Section = typeof sections[number][0];

function useUnsavedChanges(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    const navigate = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.target === "_blank" || link.hasAttribute("download") || link.closest(".content-preview-dialog")) return;
      const destination = new URL(link.href, window.location.href);
      if (destination.origin === window.location.origin && destination.pathname === window.location.pathname && destination.search === window.location.search) return;
      if (window.confirm("Leave without saving your changes?")) window.removeEventListener("beforeunload", warn);
      else { event.preventDefault(); event.stopImmediatePropagation(); }
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", navigate, true);
    return () => { window.removeEventListener("beforeunload", warn); document.removeEventListener("click", navigate, true); };
  }, [dirty]);
}

export function GuideEditor({ initial, revision: initialRevision, shared, isNew = false }: { initial: EditableProduct; revision: number; shared: SharedGuideContent; isNew?: boolean }) {
  const router = useRouter();
  const [product, setProduct] = useState(initial);
  const [revision, setRevision] = useState(initialRevision);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [section, setSection] = useState<Section>("catalog");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [pending, startTransition] = useTransition();
  const [preview, setPreview] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const dirty = JSON.stringify(product) !== saved;
  useUnsavedChanges(dirty);
  const busy = pending || uploads > 0;
  const uploadBusy = (value: boolean) => setUploads((count) => count + (value ? 1 : -1));
  const field = <K extends keyof EditableProduct>(key: K, value: EditableProduct[K]) => setProduct((current) => ({ ...current, [key]: value }));
  useEffect(() => { if (preview) dialog.current?.showModal(); else dialog.current?.close(); }, [preview]);

  function save() {
    setMessage("");
    const result = productSchema.safeParse(product);
    if (!result.success) {
      const issue = result.error.issues[0];
      setSection(issue.path[0] === "page" ? issue.path[1] as Section : "catalog");
      setError(true); setMessage(`${issue.path.join(" → ")}: ${issue.message}`); return;
    }
    startTransition(async () => {
      const result = await saveCatalogProduct(product, revision).catch(() => ({ ok: false as const, error: "Connection interrupted. Your edits are still here; try saving again." }));
      if (!result.ok) { setError(true); setMessage(result.error); return; }
      setRevision(result.revision); setSaved(JSON.stringify(product)); setError(false);
      setMessage(product.published ? "Saved. Your product page and prices are updated." : "Draft saved. This product is hidden from the store.");
      if (isNew) router.replace(`/admin/guides/${product.id}`);
      router.refresh();
    });
  }

  return <MediaUploadStatus>
    <header className="content-editor-head"><Link href="/admin/guides" className="content-back"><ArrowLeft size={16} />All products</Link><div><span className="adm-eyebrow">{isNew ? "Create a product" : "Product page editor"}</span><h1>{product.title || "Untitled product"}</h1><p>Change a section, preview it, then save. Use <code>{"{price}"}</code> in button text to show the current selling price.</p></div><div className="content-editor-head-actions"><button className="adm-btn" type="button" disabled={busy} onClick={() => setPreview(true)}><Eye size={16} />Preview draft</button>{!isNew && product.published && <Link className="adm-btn" target="_blank" rel="noopener noreferrer" href={`/guides/${initial.slug}`}>View live page<ExternalLink size={14} /></Link>}</div></header>
    <div className="content-editor-layout"><nav className="content-section-nav" aria-label="Product sections">{sections.map(([id, title, description]) => <button key={id} type="button" aria-current={section === id ? "step" : undefined} onClick={() => setSection(id)}><strong>{title}</strong><small>{description}</small></button>)}<Link href="/admin/content">Shared reels, reviews & FAQ<ExternalLink size={14} /></Link><small className="content-shared-note">Shared sections update every product page.</small></nav>
      <section className="adm-card content-editor-panel" aria-label={sections.find(([id]) => id === section)?.[1]}><header><span className="adm-eyebrow">{section === "catalog" ? "Product settings" : "This product only"}</span><h2>{sections.find(([id]) => id === section)?.[1]}</h2><p>{sections.find(([id]) => id === section)?.[2]}</p></header><fieldset className="content-editable" disabled={busy}>{section === "catalog" ? <div className="content-fields">
        <label>Product title<input value={product.title} maxLength={180} onChange={(event) => field("title", event.target.value)} /></label>
        <label>Page URL slug<div className="content-slug"><span>/guides/</span><input value={product.slug} maxLength={100} onChange={(event) => field("slug", event.target.value)} /></div></label>
        <label>Product type<select value={product.kind} onChange={(event) => field("kind", event.target.value as "guide" | "package")}><option value="guide">Guide</option><option value="package">Package</option></select></label>
        <label>Subtitle<input value={product.subtitle} maxLength={240} onChange={(event) => field("subtitle", event.target.value)} /></label>
        <label>Catalog / search description<textarea rows={4} value={product.description} maxLength={3000} onChange={(event) => field("description", event.target.value)} /></label>
        <label>Region<input value={product.region} maxLength={100} onChange={(event) => field("region", event.target.value)} /></label>
        <MediaField label="Catalog image" value={product.image} onChange={(url) => field("image", url)} onBusy={uploadBusy} />
        <p className="content-hint">The hero, showcase, offer and final CTA each have their own image settings. Upload a complete mockup as one image in the showcase or offer section.</p>
        <div className="content-price-grid"><label>Regular price (₹)<input type="number" min="1" max="1000000" step="0.01" value={product.pricePaise / 100 || ""} onChange={(event) => field("pricePaise", Math.round(Number(event.target.value) * 100))} /></label><label className="content-checkbox"><input type="checkbox" checked={Boolean(product.offer)} onChange={(event) => field("offer", event.target.checked ? { pricePaise: Math.max(100, product.pricePaise - 10000), endsAt: Date.now() + 7 * 86400000 } : null)} />Enable a timed offer</label>{product.offer && <><label>Offer price (₹)<input type="number" min="1" step="0.01" value={product.offer.pricePaise / 100 || ""} onChange={(event) => field("offer", { ...product.offer!, pricePaise: Math.round(Number(event.target.value) * 100) })} /></label><label>Offer ends (your local time)<input type="datetime-local" value={new Date(product.offer.endsAt - new Date(product.offer.endsAt).getTimezoneOffset() * 60000).toISOString().slice(0, 16)} onChange={(event) => { if (event.target.value) field("offer", { ...product.offer!, endsAt: new Date(event.target.value).getTime() }); }} /></label></>}</div>
        <label className="content-checkbox"><input type="checkbox" checked={product.sample} onChange={(event) => field("sample", event.target.checked)} />Sample planning workbook (generated three-page PDF)</label>
        <MediaField label="Downloadable PDF" value={product.pdf || ""} onChange={(url) => field("pdf", url)} pdf onBusy={uploadBusy} />
        <label className="content-checkbox"><input type="checkbox" checked={product.published} onChange={(event) => field("published", event.target.checked)} />Published — visible in the store and available to buy</label>
        <small>Product ID: {product.id}. Payment amounts use these prices throughout the store.</small>
      </div> : <ContentFields key={section} path={section} value={product.page[section]} onChange={(next) => setProduct((current) => ({ ...current, page: { ...current.page, [section]: next } }))} onUploadBusy={uploadBusy} />}</fieldset></section>
    </div>
    <footer className="content-save-bar"><div><strong>{busy ? uploads ? "Uploading media…" : "Saving…" : dirty || isNew && revision === 0 ? "Unsaved changes" : "All changes saved"}</strong>{message && <p role={error ? "alert" : "status"} className={error ? "content-error" : "content-success"}>{!error && <Check size={14} />}{message}</p>}</div><button type="button" className="adm-btn primary" disabled={busy} onClick={save}><Save size={16} />{pending ? "Saving…" : product.published ? "Save changes" : "Save draft"}</button></footer>
    {preview && createPortal(<dialog ref={dialog} className="content-preview-dialog" aria-label="Product draft preview" onCancel={() => setPreview(false)} onClose={() => setPreview(false)}><div className="content-preview-toolbar"><strong>Unsaved draft preview</strong><button type="button" className="adm-btn" onClick={() => setPreview(false)}><X size={16} />Close</button></div><div className="content-preview-page" onClickCapture={(event) => { const target = event.target as Element; if (target.closest("a, .bali-cart-button")) { event.preventDefault(); event.stopPropagation(); } }}><GuideLanding product={toView(product)} shared={shared} previewMode /></div></dialog>, document.body)}
  </MediaUploadStatus>;
}

export function SharedGuideEditor({ initial, revision: initialRevision }: { initial: SharedGuideContent; revision: number }) {
  const [content, setContent] = useState(initial);
  const [revision, setRevision] = useState(initialRevision);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [tab, setTab] = useState<keyof SharedGuideContent>("videos");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();
  const [uploads, setUploads] = useState(0);
  const dirty = saved !== JSON.stringify(content);
  useUnsavedChanges(dirty || uploads > 0);
  const uploadBusy = (busy: boolean) => setUploads((n) => n + (busy ? 1 : -1));
  function save() {
    const parsed = sharedGuideSchema.safeParse(content);
    if (!parsed.success) { const issue = parsed.error.issues[0]; setTab(issue.path[0] as keyof SharedGuideContent); setMessage(`${issue.path[0] === "videos" && issue.path[1] === "items" ? `Reel ${Number(issue.path[2]) + 1}` : issue.path.join(" → ")}: ${issue.message}`); setError(true); return; }
    startTransition(async () => {
      const result = await saveSharedGuideContent(content, revision).catch(() => ({ ok: false as const, error: "Connection interrupted. Your edits are still here; try saving again." }));
      setError(!result.ok);
      if (!result.ok) { setMessage(result.error); return; }
      setRevision(result.revision); setSaved(JSON.stringify(content)); setMessage("Saved across every guide and product page.");
    });
  }
  return <MediaUploadStatus><header className="content-editor-head"><span className="adm-eyebrow">Shared across every product</span><h1>Reels, reviews & FAQ</h1><p>Edit once to update all guide and package pages. Individual product editors keep these sections in sync.</p></header><div className="content-editor-layout"><nav className="content-section-nav" aria-label="Shared sections">{([['videos', 'Client reels', 'Videos and cover images'], ['reviews', 'Traveller reviews', 'Photos, names and review text'], ['faq', 'Frequently asked questions', 'Questions, answers and contact card']] as const).map(([id, title, description]) => <button type="button" key={id} aria-current={tab === id ? "step" : undefined} onClick={() => setTab(id)}><strong>{title}</strong><small>{description}</small></button>)}</nav><section className="adm-card content-editor-panel"><header><span className="adm-eyebrow">Updates every product page</span><h2>{tab === "videos" ? "Client reels" : tab === "reviews" ? "Traveller reviews" : "Frequently asked questions"}</h2><p>{tab === "videos" ? "Upload vertical client videos and choose their covers. Reels appear in this order on every guide and package page." : tab === "reviews" ? "Ten or more reviews use two rows. Sample reviews and illustrative photos remain labelled until you replace them." : "Use answers that apply to every product. Product-specific details belong in the product description."}</p></header>
    {/* Kept mounted while hidden, so reel uploads keep their progress when switching tabs. */}
    <fieldset className="content-editable" disabled={pending} hidden={tab !== "videos"}><ReelsEditor value={content.videos} update={(change) => setContent((current) => ({ ...current, videos: change(current.videos) }))} onUploadBusy={uploadBusy} /></fieldset>
    {tab !== "videos" && <fieldset className="content-editable" disabled={pending || uploads > 0}><ContentFields key={tab} path={tab} value={content[tab]} onChange={(next) => setContent((current) => ({ ...current, [tab]: next }))} onUploadBusy={uploadBusy} /></fieldset>}</section></div><footer className="content-save-bar"><div><strong>{uploads ? "Uploading…" : dirty ? "Unsaved shared changes" : "All shared changes saved"}</strong>{message && <p role={error ? "alert" : "status"} className={error ? "content-error" : "content-success"}>{message}</p>}</div><button className="adm-btn primary" type="button" disabled={pending || uploads > 0} onClick={save}><Save size={16} />{pending ? "Saving…" : "Save for all products"}</button></footer></MediaUploadStatus>;
}
