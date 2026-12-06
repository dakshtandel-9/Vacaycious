"use client";

import { useEffect } from "react";

/**
 * Scroll engine for the homepage. Renders nothing.
 * - Each [data-scene] gets --p: 0 when its pinned area reaches the header, 1 when it releases.
 *   CSS turns --p into motion, so every animation is reversible and tied to the scrollbar.
 * - A scene containing [data-track] is sized so vertical scrolling moves the track sideways.
 * - Each [data-card] sticks once its bottom reaches the bottom of the screen (CSS, from --h),
 *   so the next card slides over it. A shade dims it as it is covered, and a covered card is not painted.
 * - An SVG element with [data-along="#path"] rides that path as its scene's --p goes from 0 to 1.
 * - Each [data-reveal] gets .is-in once it enters the viewport.
 * Performance: every position is measured once (on load and resize) as a place in the page flow, so a scroll
 * frame reads only scrollY and writes only values that changed. Nothing forces layout while scrolling.
 * With reduced motion, scenes rest at their data-rest value (default 1) and CSS unpins them.
 */
type Scene = { el: HTMLElement; top: number; range: number; rest: number; end: number; steps: number; p: string; at: number };
type Card = { el: HTMLElement; top: number; shade: HTMLElement; cover: number; buried: boolean };

export function OpenWayMotion({ root: selector = ".ow" }: { root?: string }) {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(selector);
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarse = window.matchMedia("(pointer: coarse)");
    const scenes: Scene[] = Array.from(root.querySelectorAll<HTMLElement>("[data-scene]")).map((el) => ({
      el, top: 0, range: 0, rest: Number(el.dataset.rest ?? 1), end: Number(el.dataset.end ?? 0.78), steps: Number(el.dataset.steps || 0), p: "", at: -1,
    }));
    const cards: Card[] = Array.from(root.querySelectorAll<HTMLElement>("[data-card]")).map((el) => {
      const shade = document.createElement("i");
      shade.className = "ow-shade";
      shade.setAttribute("aria-hidden", "true");
      el.append(shade);
      return { el, top: 0, shade, cover: -1, buried: false };
    });
    const riders = Array.from(root.querySelectorAll<SVGGraphicsElement>("[data-along]")).map((el) => {
      const path = el.ownerSVGElement?.querySelector<SVGPathElement>(el.dataset.along || "") ?? null;
      return { el, path, scene: scenes.find((s) => s.el.contains(el)), length: path?.getTotalLength() ?? 0, p: "" };
    });
    // Pinned content that is taller than a short screen (small phones, landscape) is scaled down to fit, never clipped.
    const fits = Array.from(root.querySelectorAll<HTMLElement>("[data-fit]"));
    // A probe gives the stable (small) viewport height the CSS uses (100svh), so the mobile URL bar does not shift anything.
    const probe = document.createElement("div");
    probe.style.cssText = "position:absolute;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none";
    root.append(probe);
    let head = 0, vh = window.innerHeight, frame = 0, measureFrame = 0, lastW = window.innerWidth, lastH = window.innerHeight;

    /** Where an element sits in the page when nothing is stuck. Stuck cards report their stuck position instead. */
    const flowTop = (target: HTMLElement) => {
      const card = target.closest<HTMLElement>("[data-card]");
      let y = root.getBoundingClientRect().top + window.scrollY;
      for (let n = root.firstElementChild as HTMLElement | null; n; n = n.nextElementSibling as HTMLElement | null) {
        if (n === probe) continue;
        y += parseFloat(getComputedStyle(n).marginTop) || 0;
        if (n === card || n.contains(target)) break;
        y += n.offsetHeight;
      }
      for (let n: HTMLElement | null = target; n && n !== card && n !== root; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
      return y;
    };

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      for (const s of scenes) {
        let p = s.rest;
        if (!reduce.matches) p = s.range > 0 ? Math.min(1, Math.max(0, (y + head - s.top) / s.range)) : y + vh > s.top ? 1 : 0;
        const value = p.toFixed(4);
        if (value === s.p) continue;
        s.p = value;
        s.at = p;
        s.el.style.setProperty("--p", value);
        s.el.classList.toggle("is-start", p < 0.2);
        s.el.classList.toggle("is-end", p > s.end);
        // Stepped scenes: only the current [data-i] item can be clicked or focused.
        if (s.steps) {
          const step = String(Math.min(s.steps - 1, Math.floor(p * s.steps)));
          if (s.el.dataset.step !== step) {
            s.el.dataset.step = step;
            s.el.querySelectorAll<HTMLElement>("[data-i]").forEach((el) => { const on = el.dataset.i === step; el.inert = !on; el.toggleAttribute("data-current", on); });
          }
        }
      }
      // The last card is never covered; the footer simply follows it.
      for (let i = 0; i < cards.length - 1; i++) {
        const card = cards[i];
        const nextTop = cards[i + 1].top - y;
        const cover = reduce.matches ? 0 : Math.round(Math.min(1, Math.max(0, (vh - nextTop) / vh)) * 100) / 100;
        if (cover !== card.cover) {
          card.cover = cover;
          card.shade.style.opacity = String(cover * 0.6);
          card.shade.classList.toggle("is-on", cover > 0 && cover < 1);
        }
        const buried = !reduce.matches && nextTop <= 0;
        if (buried !== card.buried) { card.buried = buried; card.el.toggleAttribute("data-buried", buried); }
      }
      for (const r of riders) {
        if (!r.path || !r.length || !r.scene || r.scene.p === r.p) continue;
        r.p = r.scene.p;
        const at = Math.min(1, r.scene.at * 1.05) * r.length;
        const a = r.path.getPointAtLength(Math.max(0, at - 1)), b = r.path.getPointAtLength(Math.min(r.length, at + 1));
        const pt = r.path.getPointAtLength(at);
        r.el.setAttribute("transform", `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) rotate(${(Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI).toFixed(1)})`);
      }
    };
    const request = () => { if (!frame) frame = requestAnimationFrame(update); };

    const measure = () => {
      measureFrame = 0;
      // A fixed (floating) header overlays the scenes, so they pin to the very top.
      const header = document.querySelector<HTMLElement>(".site-header");
      head = header && getComputedStyle(header).position !== "fixed" ? header.offsetHeight : 0;
      vh = probe.offsetHeight || window.innerHeight;
      root.style.setProperty("--ow-head", `${head}px`);
      for (const s of scenes) {
        const track = s.el.querySelector<HTMLElement>("[data-track]");
        if (!track) continue;
        if (reduce.matches) { s.el.style.height = ""; continue; }
        const overflow = Math.max(0, track.scrollWidth - (track.parentElement?.clientWidth ?? window.innerWidth));
        s.el.style.setProperty("--track", `${overflow}px`);
        s.el.style.height = `${vh - head + overflow}px`;
      }
      for (const el of fits) {
        const box = el.parentElement;
        if (!box || !el.offsetHeight) continue;
        const cs = getComputedStyle(box);
        const room = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
        el.style.setProperty("--fit", reduce.matches ? "1" : Math.min(1, room / el.offsetHeight).toFixed(3));
      }
      for (const c of cards) c.el.style.setProperty("--h", `${c.el.offsetHeight}px`);
      for (const c of cards) { c.top = flowTop(c.el); c.cover = -1; }
      for (const s of scenes) { s.top = flowTop(s.el); s.range = s.el.offsetHeight - (vh - head); s.p = ""; }
      for (const r of riders) r.p = "";
      update();
    };
    const requestMeasure = () => { if (!measureFrame) measureFrame = requestAnimationFrame(measure); };
    // On phones the URL bar resizes the window while scrolling; only a real change (rotation, width) re-measures.
    const onResize = () => {
      const w = window.innerWidth, h = window.innerHeight;
      if (coarse.matches && w === lastW && Math.abs(h - lastH) < 160) return;
      lastW = w; lastH = h;
      requestMeasure();
    };

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href*='#']");
      if (!link) return;
      const url = new URL(link.href, location.href);
      const target = url.pathname === location.pathname && url.hash ? document.getElementById(decodeURIComponent(url.hash.slice(1))) : null;
      if (!target || !root.contains(target)) return;
      event.preventDefault();
      window.scrollTo({ top: flowTop(target), behavior: reduce.matches ? "auto" : "smooth" });
      history.pushState(null, "", url.hash);
    };

    const reveals = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.add("is-in"); reveals.unobserve(entry.target); }
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.12 });
    root.querySelectorAll("[data-reveal]").forEach((el) => reveals.observe(el));
    // Card heights change when fonts, images, the review rails or an open FAQ answer change.
    const heights = new Map<Element, number>();
    const resized = new ResizeObserver((entries) => {
      let changed = false;
      for (const entry of entries) {
        const h = Math.round(entry.contentRect.height);
        if (heights.get(entry.target) !== h) { heights.set(entry.target, h); changed = true; }
      }
      if (changed) requestMeasure();
    });
    cards.forEach((card) => resized.observe(card.el));
    fits.forEach((el) => resized.observe(el));

    measure();
    root.classList.add("is-ready");
    document.addEventListener("click", onClick, true);
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("load", requestMeasure);
    reduce.addEventListener("change", requestMeasure);
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(measureFrame);
      reveals.disconnect();
      resized.disconnect();
      cards.forEach((card) => { card.shade.remove(); card.el.removeAttribute("data-buried"); });
      probe.remove();
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", requestMeasure);
      reduce.removeEventListener("change", requestMeasure);
    };
  }, [selector]);
  return null;
}
