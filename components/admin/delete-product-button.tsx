"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2, X } from "lucide-react";
import { deleteCatalogProduct } from "../../app/admin/catalog-actions";

const CONFIRM_WORD = "DELETE";

/** Permanent deletion, confirmed by typing a word so a stray click can't remove a product. */
export function DeleteProductButton({ id, title, sold, files }: { id: string; title: string; sold: number; files: number }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);

  function close() {
    if (pending) return;
    setOpen(false);
    setTyped("");
    setError("");
  }

  function remove() {
    setError("");
    startTransition(async () => {
      try {
        const result = await deleteCatalogProduct(id);
        if (!result.ok) { setError(result.error); return; }
        // This row disappears with the product, so the outcome is reported by the page itself.
        setOpen(false);
        router.replace(`/admin/guides?${new URLSearchParams({ deleted: title, files: String(result.filesRemoved), left: String(result.filesLeft) })}`, { scroll: false });
      } catch {
        setError("Couldn’t reach the server. Nothing was deleted; try again.");
      }
    });
  }

  return <>
    <button type="button" className="adm-icon-btn adm-danger-btn" onClick={() => setOpen(true)} title="Delete product" aria-label={`Delete ${title}`}><Trash2 size={15} /></button>
    <dialog ref={dialog} className="adm-confirm" aria-labelledby={`delete-${id}-title`} onCancel={(event) => { event.preventDefault(); close(); }} onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
      <form method="dialog" onSubmit={(event) => { event.preventDefault(); if (typed === CONFIRM_WORD) remove(); }}>
        <button type="button" className="adm-icon-btn adm-confirm-close" onClick={close} aria-label="Cancel"><X size={16} /></button>
        <h2 id={`delete-${id}-title`}>Delete {title}?</h2>
        <p>This permanently removes:</p>
        <ul>
          <li>The product page, price and settings from the database</li>
          <li>{files ? `Its ${files} uploaded image${files === 1 ? "" : "s"} and PDF files in Cloudflare R2` : "Its uploaded files in Cloudflare R2 (it has none)"}</li>
        </ul>
        {sold > 0 && <p className="adm-confirm-warn">It has sold {sold} time{sold === 1 ? "" : "s"}. Those orders and invoices stay in your records, but buyers will no longer be able to download it from their account.</p>}
        <p className="adm-muted">Files that another product or the shared content still uses are kept. This can’t be undone.</p>
        <label className="adm-field">Type {CONFIRM_WORD} to confirm<input value={typed} onChange={(event) => setTyped(event.target.value.toUpperCase())} autoComplete="off" spellCheck={false} autoFocus /></label>
        {error && <p className="adm-message bad" role="alert">{error}</p>}
        <div className="adm-confirm-actions">
          <button type="button" className="adm-btn ghost" onClick={close} disabled={pending}>Cancel</button>
          <button type="submit" className="adm-btn danger" disabled={typed !== CONFIRM_WORD || pending}>{pending ? "Deleting…" : "Delete permanently"}</button>
        </div>
      </form>
    </dialog>
  </>;
}
