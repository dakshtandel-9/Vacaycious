"use client";

import { ContentImage as Image } from "./content-image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Quote } from "lucide-react";
import { productDetailReviews, type TravellerReview } from "../../lib/testimonials";
import { splitReviewRows } from "../../lib/review-layout";
import "./traveller-review-rail.css";

function subscribeMotion(callback: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
function motionSnapshot() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
function serverMotionSnapshot() { return true; }

function ReviewCard({ review, duplicate }: { review: TravellerReview; duplicate: boolean }) {
  return <article className="written-review-card" aria-hidden={duplicate || undefined}>
    <div className="written-review-author"><span className={`written-review-avatar ${review.tone}`} aria-hidden="true">{review.avatar ? <Image src={review.avatar} alt="" width={40} height={40} sizes="40px" /> : review.initials}</span><div><h3>{review.name}</h3><span>{review.city.split(",")[0]}</span></div></div>
    <blockquote>“{review.quote}”</blockquote>
    <div className="written-review-footer"><div><span>{review.topic}</span>{review.sample && <small>Sample review</small>}</div><Quote size={19} strokeWidth={1.4} aria-hidden="true" /></div>
  </article>;
}

function ReviewRow({ reviews, row }: { reviews: readonly TravellerReview[]; row: number }) {
  const viewport = useRef<HTMLDivElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const loopWidth = useRef(0);
  const touching = useRef(false);
  const manualUntil = useRef(0);
  const [overflowing, setOverflowing] = useState(false);
  const reducedMotion = useSyncExternalStore(subscribeMotion, motionSnapshot, serverMotionSnapshot);
  const autoScrollEnabled = reviews.length > 1 && !reducedMotion;
  const repetitions = autoScrollEnabled ? Math.ceil(5 / reviews.length) : 1;

  useEffect(() => {
    const rail = viewport.current;
    const original = group.current;
    if (!rail || !original) return;
    const measure = () => {
      const width = original.getBoundingClientRect().width;
      loopWidth.current = width + parseFloat(getComputedStyle(rail).columnGap || "0");
      const hasOverflow = width > rail.clientWidth + 1;
      setOverflowing(hasOverflow);
      if (!hasOverflow && !autoScrollEnabled) rail.scrollLeft = 0;
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(rail);
    resize.observe(original);
    return () => resize.disconnect();
  }, [reviews.length, autoScrollEnabled]);

  useEffect(() => {
    const rail = viewport.current;
    if (!rail || !autoScrollEnabled) return;
    let frame = 0;
    let previous = 0;
    // Decreasing scrollLeft moves the visible cards to the right.
    const direction = row % 2 === 0 ? -1 : 1;
    let position = direction < 0 ? loopWidth.current : rail.scrollLeft;
    rail.scrollLeft = position;
    const tick = (time: number) => {
      if (touching.current || time < manualUntil.current) {
        position = rail.scrollLeft;
      } else if (previous && !document.hidden && loopWidth.current > 0) {
        position += direction * Math.min(time - previous, 40) * 0.02;
        position = ((position % loopWidth.current) + loopWidth.current) % loopWidth.current;
        rail.scrollLeft = position;
      }
      previous = time;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [autoScrollEnabled, row]);

  return <div ref={viewport} className="written-review-row" data-overflowing={overflowing} data-direction={row % 2 === 0 ? "right" : "left"} role="region" aria-roledescription={autoScrollEnabled || overflowing ? "carousel" : undefined} aria-label={`Traveller reviews, row ${row + 1}`} tabIndex={autoScrollEnabled || overflowing ? 0 : undefined} onTouchStart={() => { touching.current = true; }} onTouchEnd={() => { touching.current = false; manualUntil.current = performance.now() + 700; }} onTouchCancel={() => { touching.current = false; manualUntil.current = performance.now() + 700; }} onWheel={() => { manualUntil.current = performance.now() + 700; }}>
    <div ref={group} className="written-review-group">{Array.from({ length: repetitions }, (_, copy) => reviews.map((review) => <ReviewCard key={`${review.id}-${copy}`} review={review} duplicate={copy > 0} />))}</div>
    {autoScrollEnabled && <div className="written-review-group" aria-hidden="true">{Array.from({ length: repetitions }, (_, copy) => reviews.map((review) => <ReviewCard key={`${review.id}-${copy}`} review={review} duplicate />))}</div>}
  </div>;
}

export function TravellerReviewRail({ reviews = productDetailReviews, heading }: { reviews?: readonly TravellerReview[]; heading?: { eyebrow: string; title: string; text: string } }) {
  const rows = splitReviewRows(reviews);
  if (!rows.length) return null;
  return <section className="bali-container written-reviews" aria-labelledby="written-reviews-heading">
    <div className="bali-section-heading"><span className="bali-kicker">{heading?.eyebrow ?? "A LITTLE REASSURANCE"}</span><h2 id="written-reviews-heading">{heading?.title ?? "What travellers are saying"}</h2><p>{heading?.text ?? "A few words from our guides, consultations and journeys."}</p></div>
    <div className="written-review-rows">{rows.map((items, row) => <ReviewRow key={row} reviews={items} row={row} />)}</div>
    {reviews.some((review) => review.illustrativeAvatar) && <p className="written-review-photo-note">Profile photos are illustrative.</p>}
  </section>;
}
