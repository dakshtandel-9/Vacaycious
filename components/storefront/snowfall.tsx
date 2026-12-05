"use client";

import { useEffect, useRef } from "react";

/** Falling snow on a canvas. Pauses off screen and stays empty with reduced motion. */
export function Snowfall({ className, density = 0.00012 }: { className?: string; density?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    type Flake = { x: number; y: number; r: number; v: number; drift: number; phase: number; a: number };
    let flakes: Flake[] = [];
    let w = 0, h = 0, frame = 0, visible = true, last = performance.now();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const make = (anywhere: boolean): Flake => {
      const r = Math.random() ** 2 * 2.6 + 0.6;
      return { x: Math.random() * w, y: anywhere ? Math.random() * h : -6, r, v: 18 + r * 16, drift: 8 + Math.random() * 16, phase: Math.random() * 6.28, a: 0.45 + Math.random() * 0.5 };
    };
    const resize = () => {
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(260, Math.round(w * h * density));
      flakes = Array.from({ length: count }, () => make(true));
    };
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.v * dt; f.phase += dt * 0.8; f.x += Math.sin(f.phase) * f.drift * dt + 6 * dt;
        if (f.y > h + 6) Object.assign(f, make(false));
        if (f.x > w + 6) f.x = -6;
        ctx.globalAlpha = f.a;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fillStyle = "#fff"; ctx.fill();
      }
      frame = visible ? requestAnimationFrame(draw) : 0;
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) { last = performance.now(); frame = requestAnimationFrame(draw); }
    });
    resize();
    io.observe(canvas);
    window.addEventListener("resize", resize);
    return () => { cancelAnimationFrame(frame); io.disconnect(); window.removeEventListener("resize", resize); };
  }, [density]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
