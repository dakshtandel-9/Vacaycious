"use client";

import { ContentImage as Image } from "./content-image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight, Play, X } from "lucide-react";
import "./client-video-testimonials.css";

export type ClientVideoStory = {
  id: string;
  title: string;
  subtitle: string;
  src: string;
  poster: string;
  preview?: boolean;
};

// Layout previews only. Replace these with approved client videos and attribution.
const sampleStories: ClientVideoStory[] = [
  { id: "shared-discoveries", title: "Shared discoveries", subtitle: "A little time for two", src: "/videos/shared-discoveries.mp4", poster: "/assets/shared-discoveries.webp", preview: true },
  { id: "good-company", title: "Good company", subtitle: "The people behind the journey", src: "/videos/good-company.mp4", poster: "/assets/good-company.webp", preview: true },
  { id: "different-perspective", title: "A different perspective", subtitle: "The moments that stay with you", src: "/videos/a-different-perspective.mp4", poster: "/assets/a-different-perspective.webp", preview: true },
];

function subscribeMotion(callback: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
function motionSnapshot() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
function serverMotionSnapshot() { return true; }

export function ClientVideoTestimonials({ stories = sampleStories, heading }: { stories?: ClientVideoStory[]; heading?: { eyebrow: string; title: string; text: string } }) {
  const viewport = useRef<HTMLDivElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const manualUntil = useRef(0);
  const touching = useRef(false);
  const [selected, setSelected] = useState<ClientVideoStory | null>(null);
  const reducedMotion = useSyncExternalStore(subscribeMotion, motionSnapshot, serverMotionSnapshot);
  const hasMultiple = stories.length > 1;
  // Each loop must fill the 1240px rail with the narrower portrait cards.
  const repetitions = hasMultiple && !reducedMotion ? Math.ceil(7 / stories.length) : 1;
  const autoScrollEnabled = hasMultiple && !reducedMotion;

  useEffect(() => {
    const rail = viewport.current;
    const original = group.current;
    if (!rail || !original || !autoScrollEnabled) return;
    let frame = 0;
    let previous = 0;
    let position = rail.scrollLeft;
    let loopWidth = 0;
    const measure = () => {
      loopWidth = original.getBoundingClientRect().width + parseFloat(getComputedStyle(rail).columnGap || "0");
      position = rail.scrollLeft;
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(original);
    const tick = (time: number) => {
      if (touching.current || time < manualUntil.current) {
        position = rail.scrollLeft;
      } else if (previous && !document.hidden && loopWidth > 0) {
        position += Math.min(time - previous, 40) * 0.026;
        if (position >= loopWidth) position %= loopWidth;
        rail.scrollLeft = position;
      }
      previous = time;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); resize.disconnect(); };
  }, [autoScrollEnabled, stories.length]);

  useEffect(() => {
    const element = dialog.current;
    if (!element || !selected) return;
    element.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      element.close();
      document.body.style.overflow = overflow;
      opener.current?.focus({ preventScroll: true });
    };
  }, [selected]);

  function move(direction: number) {
    const rail = viewport.current;
    const original = group.current;
    if (!rail || !original) return;
    manualUntil.current = performance.now() + 700;
    const gap = parseFloat(getComputedStyle(rail).columnGap || "0");
    const step = (original.firstElementChild?.getBoundingClientRect().width || rail.clientWidth) + gap;
    if (direction < 0 && rail.scrollLeft < 1 && !reducedMotion) rail.scrollLeft = original.getBoundingClientRect().width + gap;
    rail.scrollBy({ left: direction * step, behavior: reducedMotion ? "instant" : "smooth" });
  }

  function renderCard(story: ClientVideoStory, duplicate: boolean, copy = 0) {
    return <article className="client-video-card" key={`${story.id}-${copy}`} aria-hidden={duplicate || undefined}>
      <button className="client-video-poster" type="button" tabIndex={duplicate ? -1 : 0} aria-label={`Watch ${story.title}${story.preview ? " — sample clip" : ""}`} onClick={(event) => { opener.current = event.currentTarget; setSelected(story); }}>
        <Image src={story.poster} alt="" width={450} height={800} sizes="(max-width: 600px) 54vw, 220px" />
        <span className="client-video-play"><Play size={20} fill="currentColor" strokeWidth={1.5} aria-hidden="true" /></span>
      </button>
    </article>;
  }

  if (!stories.length) return null;

  return <section className="bali-container client-videos" aria-labelledby="client-videos-heading">
    <div className="client-videos-heading"><div><span className="bali-kicker">{heading?.eyebrow ?? "THE PEOPLE BEHIND THE PLANS"}</span><h2 id="client-videos-heading">{heading?.title ?? "Clients speak about us."}</h2><p>{heading ? heading.text : stories.every((story) => story.preview) ? "Sample clips · Client stories coming soon" : "Good journeys. Shared in their own words."}</p></div><div className="client-video-controls">
      {hasMultiple && <><button type="button" onClick={() => move(-1)} aria-label="Previous client video"><ArrowLeft size={18} /></button><button type="button" onClick={() => move(1)} aria-label="Next client video"><ArrowRight size={18} /></button></>}
    </div></div>
    <div ref={viewport} className="client-video-viewport" role="region" aria-roledescription="carousel" aria-label="Client video stories" tabIndex={0} onTouchStart={() => { touching.current = true; }} onTouchEnd={() => { touching.current = false; manualUntil.current = performance.now() + 700; }} onTouchCancel={() => { touching.current = false; manualUntil.current = performance.now() + 700; }} onWheel={() => { manualUntil.current = performance.now() + 700; }}>
      <div ref={group} className="client-video-group">{Array.from({ length: repetitions }, (_, copy) => stories.map((story) => renderCard(story, copy > 0, copy)))}</div>
      {hasMultiple && !reducedMotion && <div className="client-video-group" aria-hidden="true">{Array.from({ length: repetitions }, (_, copy) => stories.map((story) => renderCard(story, true, copy)))}</div>}
    </div>
    <dialog ref={dialog} className="client-video-dialog" aria-label={selected ? `Video: ${selected.title}` : "Client video"} onCancel={() => setSelected(null)} onClose={() => setSelected(null)} onClick={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
      {selected && <><button className="client-video-close" type="button" aria-label="Close client video" onClick={() => setSelected(null)} autoFocus><X size={22} /></button><video key={selected.id} src={selected.src} poster={selected.poster} controls autoPlay playsInline preload="metadata" aria-label={selected.title} /></>}
    </dialog>
  </section>;
}
