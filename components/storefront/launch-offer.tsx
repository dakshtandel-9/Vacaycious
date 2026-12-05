"use client";

import Link from "next/link";
import { ContentImage as Image } from "./content-image";
import { fillPrice, type GuidePageContent } from "../../lib/guide-content";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, Clock3, X } from "lucide-react";
import { LAUNCH_OFFER, launchOfferActive } from "../../lib/catalog";
import { useCart } from "./cart";
import "./launch-offer.css";

const POPUP_KEY = "vacaycious-launch-popup-v1";
const POPUP_QUIET_MS = 7 * 24 * 60 * 60 * 1000;
const POPUP_DELAY_MS = 15_000;
const POPUP_TOUCH_DELAY_MS = 40_000;

const endsFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" });
export const OFFER_ENDS = endsFormat.format(LAUNCH_OFFER.endsAt).replace(" at ", ", ").replace(/\s?([ap])m/i, (_, x: string) => ` ${x}m`);

/** Whether the launch price applies. Before hydration it trusts the price the server rendered. */
export function useLaunchActive(productId: string, serverActive: boolean, offer?: { pricePaise: number; endsAt: number } | null) {
  return useSyncExternalStore(subscribeSeconds, () => offer === undefined ? launchOfferActive(productId) : Boolean(offer && Date.now() < offer.endsAt), () => serverActive);
}

function subscribeSeconds(callback: () => void) {
  const timer = window.setInterval(callback, 1000);
  return () => window.clearInterval(timer);
}
const currentSecond = () => Math.floor(Date.now() / 1000);

// Null on the server, so the ticking digits only appear once the page is running in the browser.
function useSecondClock() {
  return useSyncExternalStore(subscribeSeconds, currentSecond, () => null);
}

function timeLeft(nowSeconds: number, endsAt: number) {
  const total = Math.max(0, Math.floor(endsAt / 1000) - nowSeconds);
  return { hours: Math.floor(total / 3600), minutes: Math.floor(total % 3600 / 60), seconds: total % 60 };
}
const pad = (value: number) => String(value).padStart(2, "0");

function InlineCountdown({ seconds = true, endsAt = LAUNCH_OFFER.endsAt }: { seconds?: boolean; endsAt?: number }) {
  const now = useSecondClock();
  if (now === null) return null;
  const left = timeLeft(now, endsAt);
  return <span className="launch-timer">{pad(left.hours)}h {pad(left.minutes)}m{seconds && ` ${pad(left.seconds)}s`}</span>;
}

function BoxCountdown({ endsAt = LAUNCH_OFFER.endsAt }: { endsAt?: number }) {
  const now = useSecondClock();
  if (now === null) return null;
  const left = timeLeft(now, endsAt);
  return <div className="launch-countdown" aria-hidden="true">{([["hours", left.hours], ["mins", left.minutes], ["secs", left.seconds]] as const).map(([label, value]) =>
    <span key={label}><strong>{pad(value)}</strong><small>{label}</small></span>)}</div>;
}

export function LaunchBar({ price, regular, checkout, endsAt = LAUNCH_OFFER.endsAt }: { price: string; regular: string; checkout: string; endsAt?: number }) {
  const offerEnds = endsFormat.format(endsAt);
  return <div className="launch-bar" role="region" aria-label="Launch offer"><div className="bali-container launch-bar-inner">
    <p><Clock3 size={16} aria-hidden="true" /><span><strong>Launch price {price}</strong> until {offerEnds}, then {regular}</span></p>
    <p className="launch-bar-ends" aria-hidden="true">Ends in <InlineCountdown endsAt={endsAt} /></p>
    <Link href={checkout}>Get it now <ArrowRight size={15} aria-hidden="true" /></Link>
  </div></div>;
}

/** Shown once per visitor every 7 days, after some time on the page and either leaving intent or a deep scroll. */
export function LaunchPopup({ productId, title, destination, image, price, regular, checkout, offerActive = false, sample = false, endsAt = LAUNCH_OFFER.endsAt, content }: { productId: string; title: string; destination: string; image: string; price: string; regular: string; checkout: string; offerActive?: boolean; sample?: boolean; endsAt?: number; content?: GuidePageContent["popup"] }) {
  const offerEnds = endsFormat.format(endsAt);
  const cart = useCart();
  const inCart = cart.ids.includes(productId);
  const storageKey = `${POPUP_KEY}:${productId}`;
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!cart.ready || inCart) return;
    try {
      const last = Number(localStorage.getItem(storageKey));
      if (last && Date.now() - last < POPUP_QUIET_MS) return;
    } catch { /* Without storage it can still show once per page view. */ }
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const startedAt = performance.now();
    const settled = () => performance.now() - startedAt > POPUP_DELAY_MS;
    let shown = false;
    const show = () => {
      if (shown || document.querySelector("dialog[open]")) return;
      shown = true;
      try { localStorage.setItem(storageKey, String(Date.now())); } catch { /* Ignore unavailable storage. */ }
      cleanup();
      setOpen(true);
    };
    const onScroll = () => { if (settled() && scrollY + innerHeight > document.documentElement.scrollHeight * 0.6) show(); };
    const onLeave = (event: MouseEvent) => { if (settled() && !event.relatedTarget && event.clientY <= 0) show(); };
    const timer = touch ? window.setTimeout(show, POPUP_TOUCH_DELAY_MS) : 0;
    window.addEventListener("scroll", onScroll, { passive: true });
    if (!touch) document.addEventListener("mouseout", onLeave);
    function cleanup() {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mouseout", onLeave);
    }
    return cleanup;
  }, [cart.ready, inCart, storageKey]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return;
    dialog.querySelector("h2")?.setAttribute("autofocus", "");
    dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return <><dialog ref={dialogRef} className="launch-dialog" aria-labelledby="launch-dialog-title" onCancel={() => setOpen(false)} onClose={() => setOpen(false)} onClick={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
    {open && <>
      <div className="launch-dialog-media"><Image width={900} height={1230} sizes="(max-width: 600px) 100vw, 300px" src={image} alt="" /><span>{title}</span></div>
      <div className="launch-dialog-body">
        <button className="bali-modal-close" type="button" aria-label="Close" onClick={() => setOpen(false)}><X size={21} /></button>
        <span className="bali-kicker">{offerActive ? `LAUNCH PRICE · ENDS ${offerEnds.toUpperCase()}` : sample ? "SAMPLE PLANNING WORKBOOK" : "YOUR NEXT JOURNEY STARTS HERE"}</span>
        <h2 id="launch-dialog-title" tabIndex={-1}>{content?.title ?? (offerActive ? `Get the ${destination} guide before the price goes up.` : `Start planning your ${destination} trip.`)}</h2>
        {offerActive && <BoxCountdown endsAt={endsAt} />}
        <p className="launch-dialog-price"><strong>{price}</strong>{offerActive && <s>{regular}</s>}<span>{content?.text ?? (offerActive ? `Launch price until ${offerEnds}. After that, the guide is ${regular}.` : sample ? "A three-page sample workbook for your plans, budget and practical notes. One payment, PDF to keep." : "A practical digital guide. One payment, PDF to keep.")}</span></p>
        <Link className="bali-buy" href={checkout}>{content ? fillPrice(content.button, price) : `Get the ${destination} guide – ${price}`} <ArrowRight size={18} aria-hidden="true" /></Link>
        <button className="launch-dialog-dismiss" type="button" onClick={() => setOpen(false)}>{content?.dismissButton ?? "Maybe later"}</button>
      </div>
    </>}
  </dialog><LaunchPopupTestButton onOpen={() => { if (!document.querySelector("dialog[open]")) setOpen(true); }} /></>;
}

/** A floating button for trying the pop-up again and again. It is left out of production builds. */
export function LaunchPopupTestButton({ onOpen }: { onOpen: () => void }) {
  if (process.env.NODE_ENV === "production") return null;
  return <button className="launch-test-button" type="button" onClick={onOpen}>Test pop-up</button>;
}
