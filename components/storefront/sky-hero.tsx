"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";

/** `sky` is that destination's sunrise plate; without one the hero keeps its default sky. */
export type HeroDestination = { name: string; image: string; blurb: string; href: string; label: string; sky?: string; scene?: HeroScene };
/** A full-screen scene for the "scenes" mode: a still poster and a short looping video of the same frame. */
export type HeroScene = { poster: string; video?: string };

// The layers are plain <img> so the loader can track their real load events.
/* eslint-disable @next/next/no-img-element */
// True once the loader has played in this page load; client-side visits back to "/" skip it.
let booted = false;
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const MIN_LOAD_MS = 1500;
const MAX_LOAD_MS = 7000;
const REVEAL_MS = 2600;
// Scenes mode: the cloud pass lasts 1.3s (CSS) and the scene swaps behind it once the clouds fill the screen.
const WIPE_SWAP_MS = 520;
const WIPE_MS = 1350;

/**
 * Homepage hero: a summit above a sea of clouds at sunrise.
 * 1. Loading: a cloud veil covers the scene while the wordmark fills with light, tracking real image loads.
 * 2. Reveal: the clouds part and the wordmark flies from the loader into place behind the summit.
 * 3. Scroll: the camera pushes into the clouds (--a), then the next section slides over as a card (--c).
 * With `scenes`, each destination replaces the whole background with its own looping video scene (no summit).
 */
export function SkyHero({ destinations, guidesHref, coachingHref, scenes = false }: { destinations: HeroDestination[]; guidesHref: string; coachingHref: string; scenes?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const [intro, setIntro] = useState<"load" | "reveal" | "done">(() => (booted ? "done" : "load"));
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  // Scenes mode keeps the outgoing scene's video playing while it fades out, and starts loading the incoming one
  // while the clouds rush in. `wipe` counts transitions, so each one remounts the cloud layer and replays it.
  const [previous, setPrevious] = useState(-1);
  const [pending, setPending] = useState(-1);
  const [wipe, setWipe] = useState(0);
  const [wiping, setWiping] = useState(false);
  const activeRef = useRef(0);
  const swap = useRef(0);
  const settle = useRef(0);
  const wipeEnd = useRef(0);
  const scrolled = useRef(false);
  const select = (i: number) => {
    const was = activeRef.current;
    if (i === was) return;
    activeRef.current = i;
    setPrevious(was);
    setActive(i);
    // Once the cross-fade is over, the outgoing scene's video is unmounted so only one video ever decodes.
    window.clearTimeout(settle.current);
    settle.current = window.setTimeout(() => setPrevious(-1), 700);
  };
  /** Go to a destination. In scenes mode clouds rush at the camera first and the scene swaps behind them. */
  const go = (i: number) => {
    window.clearTimeout(swap.current);
    // Desktop doesn't animate the cloud pass: it's too expensive. Scenes just dissolve.
    const isDesktop = typeof window !== "undefined" && window.matchMedia("(min-width: 861px)").matches;
    const noWipe = !scenes || window.matchMedia("(prefers-reduced-motion: reduce)").matches || isDesktop;
    if (noWipe) { select(i); return; }
    if (i === activeRef.current) return;
    setPending(i);
    setWipe((n) => n + 1);
    setWiping(true);
    swap.current = window.setTimeout(() => select(i), WIPE_SWAP_MS);
    window.clearTimeout(wipeEnd.current);
    wipeEnd.current = window.setTimeout(() => setWiping(false), WIPE_MS);
  };
  useEffect(() => () => { window.clearTimeout(swap.current); window.clearTimeout(settle.current); window.clearTimeout(wipeEnd.current); }, []);

  // Loader: progress follows the hero images (and fonts), with a minimum time so it never flashes.
  useIsoLayoutEffect(() => {
    const hero = ref.current;
    if (!hero) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Skip the loader on client-side visits, with reduced motion, or when the page reloads scrolled past the hero.
    if (booted || reduce || window.scrollY > hero.offsetHeight / 2) { booted = true; setIntro("done"); return; }
    const images = Array.from(hero.querySelectorAll<HTMLImageElement>("img[data-preload]"));
    let loaded = 0;
    let fontsReady = false;
    let shown = 0;
    let frame = 0;
    let finished = false;
    const start = performance.now();
    const onDone = () => { loaded += 1; };
    for (const img of images) {
      if (img.complete) loaded += 1;
      else { img.addEventListener("load", onDone, { once: true }); img.addEventListener("error", onDone, { once: true }); }
    }
    if (document.fonts) document.fonts.ready.then(() => { fontsReady = true; });
    else fontsReady = true;
    let reveal = 0;
    let last = start;
    const tick = (now: number) => {
      const elapsed = now - start;
      const dt = Math.min(100, now - last);
      last = now;
      const real = (loaded + (fontsReady ? 1 : 0)) / (images.length + 1);
      // Never run ahead of real progress, and never finish before the minimum time.
      const target = elapsed > MAX_LOAD_MS ? 1 : Math.min(real, elapsed / MIN_LOAD_MS);
      // Ease toward the target at the same speed whatever the frame rate.
      shown += (target - shown) * (1 - Math.pow(0.86, dt / 16.7)) + (target > shown ? dt * 0.00012 : 0);
      shown = Math.min(shown, target);
      if (target === 1 && shown > 0.97) shown = 1;
      hero.style.setProperty("--load", `${(shown * 100).toFixed(2)}%`);
      const counter = hero.querySelector<HTMLElement>("[data-count]");
      if (counter) counter.textContent = String(Math.round(shown * 100)).padStart(3, "0");
      if (shown > 0.995 && !finished) {
        finished = true;
        booted = true; // set only here, so React's dev double-mount still plays the loader
        setIntro("reveal");
        reveal = window.setTimeout(() => setIntro("done"), REVEAL_MS);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(reveal);
      for (const img of images) { img.removeEventListener("load", onDone); img.removeEventListener("error", onDone); }
    };
  }, []);

  // Scroll: --a is the camera push (first 75% of the pinned range), --c the card sliding over (last 100svh).
  // Pointer: --mx/--my give each layer a little depth parallax on desktop.
  useEffect(() => {
    const hero = ref.current;
    if (!hero) return;
    const header = document.querySelector<HTMLElement>(".site-header");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fine = window.matchMedia("(pointer: fine)");
    let frame = 0;
    let mx = 0, my = 0, tx = 0, ty = 0;
    // Measured on resize only, so a scroll frame never forces layout.
    let top = 0, range = 1, vh = window.innerHeight, a0 = "", c0 = "", off = false;
    const measure = () => {
      vh = window.innerHeight;
      top = hero.getBoundingClientRect().top + window.scrollY;
      range = Math.max(1, hero.offsetHeight - vh);
      a0 = c0 = "";
      request();
    };
    const update = () => {
      frame = 0;
      const y = Math.min(range, Math.max(0, window.scrollY - top));
      const p = reduce.matches ? 0 : y / range;
      const a = Math.min(1, p / 0.75);
      const c = Math.min(1, Math.max(0, (y - (range - vh)) / vh));
      const av = (a * a * (3 - 2 * a)).toFixed(4), cv = c.toFixed(4);
      scrolled.current = y > 24;
      if (av !== a0) { a0 = av; hero.style.setProperty("--a", av); }
      if (cv !== c0) { c0 = cv; hero.style.setProperty("--c", cv); }
      header?.toggleAttribute("data-past-hero", c > 0.85 || y >= range);
      // Once the first card covers the hero, stop painting and animating it.
      if ((y >= range) !== off) { off = y >= range; hero.toggleAttribute("data-off", off); }
      if (off) return;
      mx += (tx - mx) * 0.08; my += (ty - my) * 0.08;
      hero.style.setProperty("--mx", mx.toFixed(3));
      hero.style.setProperty("--my", my.toFixed(3));
      if (Math.abs(tx - mx) > 0.002 || Math.abs(ty - my) > 0.002) request();
    };
    const request = () => { if (!frame) frame = requestAnimationFrame(update); };
    const onPointer = (event: PointerEvent) => {
      if (!fine.matches || reduce.matches || off) return;
      tx = (event.clientX / window.innerWidth - 0.5) * 2;
      ty = (event.clientY / window.innerHeight - 0.5) * 2;
      request();
    };
    measure();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", measure);
    window.addEventListener("load", measure);
    window.addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      header?.removeAttribute("data-past-hero");
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", measure);
      window.removeEventListener("load", measure);
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  // The destination ring advances on its own until someone hovers or focuses it.
  useEffect(() => {
    if (intro !== "done" || paused || destinations.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // The ring is hidden on small screens, so the sky stays put there; scenes still change, they are the point.
    if (!scenes && !window.matchMedia("(min-width: 861px)").matches) return;
    // Scenes change every 3s on mobile only; desktop dissolves without animation to save performance.
    const timer = window.setInterval(() => { if (!scenes || !scrolled.current) go((activeRef.current + 1) % destinations.length); }, scenes && window.matchMedia("(max-width: 860px)").matches ? 3000 : 6500);
    return () => window.clearInterval(timer);
    // `go` only touches refs and state setters, so the timer never needs a fresh copy of it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intro, paused, destinations.length, scenes]);

  const current = destinations[active];
  const count = destinations.length;

  return <section ref={ref} className="sx" data-intro={intro} data-mode={scenes ? "scenes" : undefined} aria-labelledby="sx-title">
    <noscript><style>{".sx-veil,.sx-title-front{display:none}.sx .sx-title{transform:none}.sx [data-in]{opacity:1;transform:none}"}</style></noscript>
    <div className="sx-pin">
      <div className="sx-cam">
        {scenes ? <div className="sx-layer sx-sky sx-scenes" aria-hidden="true">
          {destinations.map((d, i) => d.scene && <SceneLayer key={d.name} scene={d.scene} first={i === 0} on={i === active} live={i === active || i === previous || i === pending} booted={intro === "done"} />)}
        </div> : <div className="sx-layer sx-sky" aria-hidden="true" data-dest={(intro === "done" && current?.sky) ? "" : undefined}>
          <img src="/assets/home/sky/sky.webp" alt="" data-preload fetchPriority="high" />
          {/* Each destination brings its own sky. They load after the intro, so the loader only waits for the first. */}
          {intro === "done" && destinations.map((d, i) => d.sky && <img key={d.name} className="sx-plate" src={d.sky} alt="" decoding="async" data-on={i === active || undefined} />)}
          <span className="sx-sun" />
        </div>}

        <h1 id="sx-title" className="sx-title sx-title-back"><span className="sx-sr">Vacaycious. Know more. Go well.</span><span aria-hidden="true">Vacaycious</span></h1>

        {!scenes && <div className="sx-peak" aria-hidden="true"><img src="/assets/home/sky/peak.webp" alt="" data-preload fetchPriority="high" /></div>}

        <div className="sx-layer sx-bank" aria-hidden="true"><img src="/assets/home/sky/bank.webp" alt="" data-preload /></div>
        <div className="sx-puff sx-puff-l" aria-hidden="true"><img src="/assets/home/sky/puff.webp" alt="" data-preload /></div>
        <div className="sx-puff sx-puff-r" aria-hidden="true"><img src="/assets/home/sky/puff.webp" alt="" /></div>
        <span className="sx-haze" aria-hidden="true" />
        {/* Scenes mode: between destinations, clouds rush at the camera and part again on the new place. */}
        {scenes && wiping && <div className="sx-wipe" key={wipe} aria-hidden="true">
          <span className="sx-wipe-glow" />
          <img className="sx-wipe-c" src="/assets/home/sky/bank.webp" alt="" />
          <img className="sx-wipe-a" src="/assets/home/sky/puff.webp" alt="" />
          <img className="sx-wipe-b" src="/assets/home/sky/puff.webp" alt="" />
        </div>}

        <div className="sx-copy" data-in style={{ "--d": "0ms" } as React.CSSProperties}>
          <p className="sx-chip"><span aria-hidden="true" />Travel guides · 1:1 trip coaching · Planned journeys</p>
          <p className="sx-lead">Know more.<br />Go well.</p>
          <p className="sx-body">Read the guide tonight, talk your trip through with a planner, then travel with the whole plan in your pocket.</p>
          <div className="sx-actions">
            <Link href={guidesHref} className="sx-btn sx-btn-solid">Explore the guides <ArrowRight size={17} aria-hidden="true" /></Link>
            <Link href={coachingHref} className="sx-btn sx-btn-glass">Book a 1:1 call</Link>
          </div>
        </div>

        {count > 0 && <div className="sx-ring" data-in style={{ "--d": "180ms" } as React.CSSProperties} onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
          <span className="sx-ring-arc" aria-hidden="true" />
          <ul aria-label="Destinations">
            {destinations.map((d, i) => {
              // Thumbs sit on an arc; the active one comes to the middle of it.
              const offset = ((i - active + count + Math.floor(count / 2)) % count) - Math.floor(count / 2);
              return <li key={d.name} style={{ "--o": offset, "--abs": Math.abs(offset) } as React.CSSProperties} data-on={i === active || undefined}>
                <button type="button" onClick={() => go(i)} aria-pressed={i === active} aria-label={`Show ${d.name}`}>
                  <Image src={d.image} alt="" width={96} height={96} sizes="96px" unoptimized={!d.image.startsWith("/")} />
                </button>
              </li>;
            })}
          </ul>
          {current && <Link href={current.href} className="sx-discover" key={current.name}>
            <small>Discover</small>
            <strong>{current.name}</strong>
            <span>{current.blurb}</span>
            <b>{current.label} <ArrowUpRight size={15} aria-hidden="true" /></b>
          </Link>}
        </div>}

        <p className="sx-cue" data-in style={{ "--d": "420ms" } as React.CSSProperties} aria-hidden="true"><span />Scroll into the clouds</p>
      </div>
      <span className="sx-dim" aria-hidden="true" />

      {/* Loader: the cloud veil and the wordmark that fills as the scene loads. */}
      <div className="sx-veil" aria-hidden="true">
        <span className="sx-veil-base" />
        <div className="sx-veil-cloud sx-veil-l"><img src="/assets/home/sky/puff.webp" alt="" /></div>
        <div className="sx-veil-cloud sx-veil-r"><img src="/assets/home/sky/puff.webp" alt="" /></div>
        <p className="sx-count"><span data-count>000</span><small>Rising above the clouds</small></p>
      </div>
      <p className="sx-title sx-title-front" aria-hidden="true">Vacaycious</p>
      <p className="sx-sr" role="status">{intro === "load" ? "Loading" : ""}</p>
    </div>
  </section>;
}

/**
 * One destination scene. The poster shows at once; the video loads only once the scene is live and fades in when it
 * actually plays, so a slow connection just keeps the still. Videos that are not live are unmounted.
 */
function SceneLayer({ scene, first, on, live, booted }: { scene: HeroScene; first: boolean; on: boolean; live: boolean; booted: boolean }) {
  return <div className="sx-scene" data-on={on || undefined}>
    <img src={scene.poster} alt="" data-preload={first || undefined} fetchPriority={first ? "high" : "low"} loading={first ? "eager" : "lazy"} decoding="async" />
    {scene.video && live && booted && <SceneVideo src={scene.video} on={on} />}
  </div>;
}

/** Mounted only while its scene is live, so "playing" starts fresh each time. */
function SceneVideo({ src, on }: { src: string; on: boolean }) {
  const [playing, setPlaying] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (on) video.current?.play().catch(() => {}); // Autoplay can be refused (data saver); the poster stays.
  }, [on]);
  return <video ref={video} src={src} muted playsInline loop autoPlay preload="auto" data-playing={playing || undefined} onPlaying={() => setPlaying(true)} />;
}
