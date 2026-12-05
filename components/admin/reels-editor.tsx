"use client";

import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Camera, Check, Clapperboard, Copy, ExternalLink, ImageUp, Link2, Play, Trash2, TriangleAlert, Upload, X } from "lucide-react";
import type { SharedGuideContent } from "../../lib/guide-content";
import { R2_VIDEO_LIMIT, R2_VIDEO_TYPES } from "../../lib/r2-config";
import { uploadMedia } from "./content-fields";
import { useMediaUploadStatus } from "./media-upload-status";

type Videos = SharedGuideContent["videos"];
type Reel = Videos["items"][number];
type Change = Partial<Reel> | ((reel: Reel) => Partial<Reel>);
/** Upload progress and local previews sit beside the saved content, keyed by reel ID, and are never saved. */
type Work = { progress?: number; size?: number; local?: { url: string; src: string }; cover?: boolean; error?: string; blocked?: boolean };
type Info = { src: string; width: number; height: number; duration?: number } | { src: string; failed: true };

const MAX_REELS = 30;
const COVER_WIDTH = 1080;
const PORTRAIT = 9 / 16;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const IMAGE_LIMIT = 4 * 1024 * 1024;
const RATIOS = [[9, 16], [3, 4], [4, 5], [2, 3], [1, 1], [3, 2], [4, 3], [16, 9]];
const NO_UPLOADS = "Connect Cloudflare R2 to upload files. Hosted links still work.";

class Blocked extends Error {}
const errorText = (cause: unknown) => cause instanceof Error ? cause.message : "Upload failed. Please try again.";
const megabytes = (bytes: number) => `${(bytes / 1048576).toFixed(bytes < 10485760 ? 1 : 0)} MB`;
const clock = (seconds: number) => { const total = Math.round(seconds); return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`; };
const shape = (width: number, height: number) => RATIOS.find(([w, h]) => Math.abs(width / height - w / h) <= 0.02 * (w / h))?.join(":");
// Safari shows a blank box for a paused video until it is asked for a frame after 0 s.
const firstFrame = (src: string) => src.includes("#") ? src : `${src}#t=0.1`;
const reelName = (file: string) => { const name = file.replace(/\.[^.]+$/, "").replace(/[-_\s]+/g, " ").trim().slice(0, 120); return name.charAt(0).toUpperCase() + name.slice(1); };

function videoType(file: File) {
  // Some systems leave the type blank or report .m4v; both are MP4 files.
  const type = file.type === "video/x-m4v" || !file.type && /\.(mp4|m4v)$/i.test(file.name) ? "video/mp4" : !file.type && /\.webm$/i.test(file.name) ? "video/webm" : file.type;
  return Object.hasOwn(R2_VIDEO_TYPES, type) ? type : null;
}
function videoProblem(file: File) {
  if (!videoType(file)) return /\.mov$/i.test(file.name) || file.type === "video/quicktime" ? `${file.name} is a MOV file, which some browsers can't play. Export it as MP4 first (on a Mac: QuickTime › File › Export As).` : `${file.name} isn't an MP4 or WebM video.`;
  if (file.size > R2_VIDEO_LIMIT) return `${file.name} is ${megabytes(file.size)}. Use a video under 100 MB.`;
  return "";
}

async function videoRequest(method: "POST" | "PATCH", body: object) {
  const response = await fetch("/api/admin/media/video", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Upload failed. Please try again.");
  return result;
}

/** XHR rather than fetch, because only XHR reports upload progress. */
function putFile(url: string, file: File, type: string, signal: AbortSignal, onProgress: (fraction: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", type);
    xhr.upload.onprogress = (event) => { if (event.lengthComputable) onProgress(event.loaded / event.total); };
    xhr.onload = () => xhr.status < 300 ? resolve() : reject(new Error(`Cloudflare R2 refused the upload (${xhr.status}). Please try again.`));
    // A missing CORS rule and a dropped connection look the same to the page.
    xhr.onerror = () => reject(new Blocked());
    xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"));
    signal.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(file);
  });
}

function waitFor(video: HTMLVideoElement, event: string) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), 15000);
    video.addEventListener(event, () => { clearTimeout(timer); resolve(); }, { once: true });
    video.addEventListener("error", () => { clearTimeout(timer); reject(new Error("unreadable")); }, { once: true });
  });
}

/** One frame, centre-cropped to 9:16 at up to 1080 px wide, as a JPEG cover. */
async function frameAsCover(src: string, time: number) {
  const video = document.createElement("video");
  // Pixels from a hosted video can only be read with CORS; the R2 rule allows GET for this.
  video.crossOrigin = "anonymous"; video.muted = true; video.playsInline = true; video.preload = "auto";
  try {
    const loaded = waitFor(video, "loadeddata");
    video.src = src;
    await loaded;
    const seeked = waitFor(video, "seeked");
    video.currentTime = Math.min(Math.max(time, 0.1), Number.isFinite(video.duration) ? Math.max(video.duration - 0.1, 0) : time);
    await seeked;
    const { videoWidth: width, videoHeight: height } = video;
    const cropWidth = Math.min(width, height * PORTRAIT), cropHeight = cropWidth / PORTRAIT;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(Math.min(cropWidth, COVER_WIDTH)); canvas.height = Math.round(canvas.width / PORTRAIT);
    canvas.getContext("2d")!.drawImage(video, (width - cropWidth) / 2, (height - cropHeight) / 2, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
    if (!blob) throw new Error("unreadable");
    return new File([blob], "reel-cover.jpg", { type: "image/jpeg" });
  } finally { video.removeAttribute("src"); video.load(); }
}

/** Pixel size (and video length) load without CORS, so this works for any hosted file. */
function useMediaInfo(src: string, kind: "image" | "video") {
  const [info, setInfo] = useState<Info | null>(null);
  useEffect(() => {
    if (!src) return;
    let live = true;
    const fail = () => { if (live) setInfo({ src, failed: true }); };
    if (kind === "image") {
      const image = new Image();
      image.onload = () => { if (live) setInfo({ src, width: image.naturalWidth, height: image.naturalHeight }); };
      image.onerror = fail;
      image.src = src;
      return () => { live = false; };
    }
    const video = document.createElement("video");
    video.preload = "metadata"; video.muted = true;
    video.onloadedmetadata = () => { if (live) setInfo({ src, width: video.videoWidth, height: video.videoHeight, duration: video.duration }); };
    video.onerror = fail;
    video.src = src;
    return () => { live = false; video.removeAttribute("src"); video.load(); };
  }, [src, kind]);
  return info?.src === src ? info : null;
}

function MediaMeta({ src, kind }: { src: string; kind: "image" | "video" }) {
  const info = useMediaInfo(src, kind);
  if (!src) return <span className="reel-meta">{kind === "video" ? "No video yet" : "No cover yet"}</span>;
  if (!info) return <span className="reel-meta">Checking size…</span>;
  if ("failed" in info) return <span className="reel-meta warn"><TriangleAlert size={13} aria-hidden="true" />Can’t load this {kind}. Check the link.</span>;
  const size = `${info.width} × ${info.height} px`;
  const ratio = shape(info.width, info.height);
  const length = info.duration && Number.isFinite(info.duration) ? ` · ${clock(info.duration)}` : "";
  if (ratio !== "9:16") return <span className="reel-meta warn"><TriangleAlert size={13} aria-hidden="true" />{size}{ratio && ` (${ratio})`}{length} · {info.width / info.height > PORTRAIT ? "sides" : "top and bottom"} get cropped</span>;
  if (info.width < 720) return <span className="reel-meta warn"><TriangleAlert size={13} aria-hidden="true" />{size} · 9:16{length} · may look soft</span>;
  return <span className="reel-meta good"><Check size={13} aria-hidden="true" />{size} · 9:16{length}</span>;
}

function FileButton({ label, icon, accept, disabled, onFile }: { label: string; icon: ReactNode; accept: string; disabled: boolean; onFile: (file: File) => void }) {
  return <label className="adm-btn ghost content-upload" data-disabled={disabled}>{icon}{label}<input type="file" accept={accept} disabled={disabled} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) onFile(file); }} /></label>;
}

function SizeGuide() {
  return <div className="reels-specs">
    <div className="reels-spec"><span className="reels-spec-frame" aria-hidden="true">9:16</span><div><strong>Reel video</strong><b>1080 × 1920 px</b><small>Vertical MP4 (H.264) or WebM, up to 100 MB. Under 30 MB starts fastest.</small></div></div>
    <div className="reels-spec"><span className="reels-spec-frame" aria-hidden="true">9:16</span><div><strong>Cover image</strong><b>1080 × 1920 px</b><small>JPG, PNG or WebP, up to 4 MB. Made from the video if you don’t upload one.</small></div></div>
    <p>On product pages each cover shows as a 220 × 391 px card and the reel opens full height when tapped. Anything that isn’t 9:16 is cropped from the centre, as the previews below show. 720 × 1280 px is the smallest size that still looks sharp.</p>
  </div>;
}

function CorsHelp({ setupHref }: { setupHref?: string }) {
  const [copied, setCopied] = useState(false);
  const rule = JSON.stringify([{ AllowedOrigins: [window.location.origin], AllowedMethods: ["GET", "PUT", "HEAD"], AllowedHeaders: ["content-type"], MaxAgeSeconds: 3600 }], null, 2);
  return <aside className="reels-cors" role="status"><TriangleAlert size={20} aria-hidden="true" /><div>
    <strong>Let this site upload to your R2 bucket</strong>
    <p>Reels go straight from your browser to Cloudflare R2, so the bucket needs a CORS rule for this address. In Cloudflare, open <b>R2 › your bucket › Settings › CORS Policy</b>, paste this rule and save. Add your live site address to <code>AllowedOrigins</code> as well, then upload again.</p>
    <pre>{rule}</pre>
    <div><button type="button" className="adm-btn ghost" onClick={() => { void navigator.clipboard.writeText(rule).then(() => setCopied(true)); }}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? "Copied" : "Copy rule"}</button>{setupHref && <a className="adm-btn ghost" href={setupHref} target="_blank" rel="noopener noreferrer">Open Cloudflare R2<ExternalLink size={14} /></a>}</div>
  </div></aside>;
}

type CardProps = { reel: Reel; index: number; count: number; work: Work; canUpload: boolean; onChange: (change: Change) => void; onMove: (delta: number) => void; onRemove: () => void; onVideo: (file: File) => void; onCover: (file: File) => void; onFrame: (src: string, time: number) => void; onCancel: () => void };
function ReelCard({ reel, index, count, work, canUpload, onChange, onMove, onRemove, onVideo, onCover, onFrame, onCancel }: CardProps) {
  const [playing, setPlaying] = useState(false);
  const [linksOpen] = useState(!reel.src && !reel.poster && work.progress === undefined);
  const player = useRef<HTMLVideoElement>(null);
  const uploading = work.progress !== undefined;
  const percent = Math.round((work.progress || 0) * 100);
  // The picked file previews instantly and keeps playing locally once its upload is saved.
  const videoSrc = work.local && (uploading || work.local.src === reel.src) ? work.local.url : reel.src;
  const missing = [!reel.src && "video", !reel.poster && "cover", !reel.title.trim() && "name"].filter(Boolean);
  const label = reel.title.trim() || `reel ${index + 1}`;
  const headingId = `reel-${reel.id}`;
  return <article className="reel-card" aria-labelledby={headingId}>
    <div className="reel-stage">
      <div className="reel-frame">
        {playing && videoSrc ? <video ref={player} src={videoSrc} poster={reel.poster || undefined} controls autoPlay playsInline aria-label={`Preview of ${label}`} /> : <>
          {reel.poster ? <img src={reel.poster} alt="" /> : videoSrc ? <video src={firstFrame(videoSrc)} muted playsInline preload="metadata" aria-hidden="true" tabIndex={-1} /> : <span className="reel-frame-empty"><Clapperboard size={24} aria-hidden="true" />No video yet</span>}
          {videoSrc && <button type="button" className="reel-play" aria-label={`Play ${label}`} onClick={() => setPlaying(true)}><Play size={18} fill="currentColor" strokeWidth={1.5} /></button>}
          {reel.preview && <span className="reel-badge">Sample</span>}
        </>}
        {work.cover && <span className="reel-frame-busy">Saving cover…</span>}
      </div>
      {playing && <div className="reel-stage-actions"><button type="button" className="adm-btn ghost" disabled={!canUpload || work.cover} title={canUpload ? undefined : NO_UPLOADS} onClick={() => { player.current?.pause(); onFrame(videoSrc, player.current?.currentTime ?? 1); }}><Camera size={14} />Use this frame</button><button type="button" className="adm-btn ghost" onClick={() => setPlaying(false)}><X size={14} />Close</button></div>}
    </div>
    <div className="reel-body">
      <header className="reel-head"><strong id={headingId}>Reel {String(index + 1).padStart(2, "0")}</strong><span className={uploading || missing.length ? "reel-status todo" : "reel-status"}>{uploading ? `Uploading ${percent}%` : missing.length ? `Needs ${missing.join(", ")}` : "Ready"}</span><div className="reel-tools">
        <button type="button" className="reel-icon-btn" disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Move ${label} earlier`} title="Move earlier"><ArrowUp size={15} /></button>
        <button type="button" className="reel-icon-btn" disabled={index === count - 1} onClick={() => onMove(1)} aria-label={`Move ${label} later`} title="Move later"><ArrowDown size={15} /></button>
        <button type="button" className="reel-icon-btn danger" onClick={onRemove} aria-label={`Remove ${label}`} title="Remove reel"><Trash2 size={15} /></button>
      </div></header>
      <label className="reels-field">Reel name<input value={reel.title} maxLength={240} placeholder="e.g. Priya & Arjun in Bali" onChange={(event) => onChange({ title: event.target.value })} /><small>Read out by screen readers. It isn’t shown on the reel.</small></label>
      <div className="reel-asset">
        <div className="reel-asset-head"><strong>Video</strong><MediaMeta src={videoSrc} kind="video" /></div>
        {uploading ? <div className="reel-upload"><div className="reel-bar" role="progressbar" aria-label={`Uploading ${label}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><span style={{ width: `${percent}%` }} /></div><span>{percent}% of {megabytes(work.size || 0)}</span><button type="button" className="adm-btn ghost" onClick={onCancel}><X size={14} />Cancel</button></div>
          : <div className="reel-asset-actions"><FileButton label={reel.src ? "Replace video" : "Upload video"} icon={<Upload size={14} />} accept="video/mp4,video/webm" disabled={!canUpload} onFile={onVideo} /></div>}
      </div>
      <div className="reel-asset">
        <div className="reel-asset-head"><strong>Cover image</strong><MediaMeta src={reel.poster} kind="image" /></div>
        <div className="reel-asset-actions"><FileButton label={work.cover ? "Saving…" : reel.poster ? "Replace cover" : "Upload cover"} icon={<ImageUp size={14} />} accept="image/jpeg,image/png,image/webp" disabled={!canUpload || Boolean(work.cover)} onFile={onCover} />{videoSrc && !playing && <button type="button" className="adm-btn ghost" disabled={!canUpload || work.cover} title={canUpload ? undefined : NO_UPLOADS} onClick={() => setPlaying(true)}><Camera size={14} />Pick a frame</button>}</div>
      </div>
      <label className="content-checkbox"><input type="checkbox" checked={reel.preview} onChange={(event) => onChange({ preview: event.target.checked })} />Sample clip, not a real client</label>
      <details className="reel-links" open={linksOpen || undefined}><summary>Paste links instead</summary>
        <label className="reels-field">Video link (MP4 or WebM)<input value={reel.src} maxLength={1500} placeholder="https://…/reel.mp4" onChange={(event) => onChange({ src: event.target.value })} /></label>
        <label className="reels-field">Cover image link<input value={reel.poster} maxLength={1500} placeholder="https://…/cover.webp" onChange={(event) => onChange({ poster: event.target.value })} /></label>
      </details>
      {work.error && <p role="alert" className="content-error">{work.error}</p>}
    </div>
  </article>;
}

export function ReelsEditor({ value, update, onUploadBusy }: { value: Videos; update: (change: (videos: Videos) => Videos) => void; onUploadBusy: (busy: boolean) => void }) {
  const storage = useMediaUploadStatus();
  const canUpload = Boolean(storage?.ready);
  const [work, setWork] = useState<Record<string, Work>>({});
  const [notice, setNotice] = useState("");
  const aborts = useRef(new Map<string, AbortController>());
  const full = value.items.length >= MAX_REELS;
  const staleText = value.items.length > 0 && value.items.every((reel) => !reel.preview) && /sample|coming soon/i.test(value.text);
  const note = (id: string, next: Partial<Work>) => setWork((all) => ({ ...all, [id]: { ...all[id], ...next } }));
  const field = <K extends "enabled" | "eyebrow" | "title" | "text">(key: K, next: Videos[K]) => update((videos) => ({ ...videos, [key]: next }));
  const change = (id: string, next: Change) => update((videos) => ({ ...videos, items: videos.items.map((reel) => reel.id === id ? { ...reel, ...(typeof next === "function" ? next(reel) : next) } : reel) }));
  const blank = (): Reel => ({ id: crypto.randomUUID(), title: "", subtitle: "", src: "", poster: "", preview: false });

  function move(id: string, delta: number) {
    update((videos) => {
      const items = [...videos.items];
      const from = items.findIndex((reel) => reel.id === id), to = from + delta;
      if (from < 0 || to < 0 || to >= items.length) return videos;
      [items[from], items[to]] = [items[to], items[from]];
      return { ...videos, items };
    });
  }

  function remove(reel: Reel) {
    if ((reel.src || reel.poster) && !window.confirm(`Remove ${reel.title.trim() || "this reel"}? It leaves every product page when you save.`)) return;
    aborts.current.get(reel.id)?.abort();
    if (work[reel.id]?.local) URL.revokeObjectURL(work[reel.id].local!.url);
    update((videos) => ({ ...videos, items: videos.items.filter((item) => item.id !== reel.id) }));
  }

  const cancel = (id: string) => aborts.current.get(id)?.abort();

  async function coverFromFrame(id: string, src: string, time: number, onlyIfEmpty = false) {
    note(id, { cover: true, error: "" }); onUploadBusy(true);
    try {
      const file = await frameAsCover(src, time).catch(() => { throw new Error("Couldn’t read a frame from this video. Upload a cover image instead."); });
      const url = await uploadMedia(file);
      change(id, (reel) => onlyIfEmpty && reel.poster ? {} : { poster: url });
    } catch (cause) { if (!onlyIfEmpty) note(id, { error: errorText(cause) }); }
    finally { note(id, { cover: false }); onUploadBusy(false); }
  }

  async function uploadCover(id: string, file: File) {
    if (!IMAGE_TYPES.includes(file.type)) return note(id, { error: "Choose a JPG, PNG or WebP cover image." });
    if (file.size > IMAGE_LIMIT) return note(id, { error: `This cover is ${megabytes(file.size)}. Use an image under 4 MB.` });
    note(id, { cover: true, error: "" }); onUploadBusy(true);
    try { change(id, { poster: await uploadMedia(file) }); }
    catch (cause) { note(id, { error: errorText(cause) }); }
    finally { note(id, { cover: false }); onUploadBusy(false); }
  }

  async function uploadVideo(id: string, file: File, autoCover: boolean) {
    const problem = videoProblem(file);
    if (problem) return note(id, { error: problem });
    const type = videoType(file)!;
    const local = URL.createObjectURL(file);
    if (work[id]?.local) URL.revokeObjectURL(work[id].local!.url);
    const controller = new AbortController();
    aborts.current.get(id)?.abort();
    aborts.current.set(id, controller);
    note(id, { progress: 0, size: file.size, local: { url: local, src: "" }, error: "", blocked: false });
    onUploadBusy(true);
    try {
      const { key, uploadUrl } = await videoRequest("POST", { type, size: file.size });
      await putFile(uploadUrl, file, type, controller.signal, (progress) => note(id, { progress }));
      const { url } = await videoRequest("PATCH", { key });
      change(id, (reel) => ({ src: url, ...(!reel.title.trim() && { title: reelName(file.name) }) }));
      note(id, { local: { url: local, src: url } });
      // Covered only after the video is kept, so a cancelled upload leaves nothing behind.
      if (autoCover) void coverFromFrame(id, local, 1, true);
    } catch (cause) {
      if (!controller.signal.aborted) note(id, cause instanceof Blocked ? { blocked: true, error: "Your browser couldn’t send the video to Cloudflare R2. Check your connection, then the bucket’s CORS rule below." } : { error: errorText(cause) });
    } finally {
      if (aborts.current.get(id) === controller) { aborts.current.delete(id); note(id, { progress: undefined }); }
      onUploadBusy(false);
    }
  }

  function addVideos(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files || [])];
    event.target.value = "";
    const usable = files.filter((file) => !videoProblem(file));
    const picked = usable.slice(0, MAX_REELS - value.items.length);
    setNotice([...files.map(videoProblem).filter(Boolean), usable.length > picked.length ? `Only ${MAX_REELS} reels fit, so ${usable.length - picked.length} ${usable.length - picked.length === 1 ? "video was" : "videos were"} skipped.` : ""].filter(Boolean).join(" "));
    const reels = picked.map((file) => ({ ...blank(), title: reelName(file.name) }));
    if (!reels.length) return;
    update((videos) => ({ ...videos, items: [...videos.items, ...reels] }));
    reels.forEach((reel, index) => void uploadVideo(reel.id, picked[index], true));
  }

  return <div className="reels-editor">
    <section className="reels-block" aria-labelledby="reels-copy-heading">
      <div className="reels-block-head"><div><h3 id="reels-copy-heading">Section text</h3><p>Shown above the reels on every guide and package page.</p></div></div>
      <label className="content-checkbox"><input type="checkbox" checked={value.enabled} onChange={(event) => field("enabled", event.target.checked)} />Show client reels on product pages</label>
      <div className="reels-copy-grid">
        <label className="reels-field">Small heading above the title<input value={value.eyebrow} maxLength={240} onChange={(event) => field("eyebrow", event.target.value)} /></label>
        <label className="reels-field">Heading<input value={value.title} maxLength={240} onChange={(event) => field("title", event.target.value)} /></label>
        <label className="reels-field wide">Description<textarea rows={2} value={value.text} maxLength={3000} onChange={(event) => field("text", event.target.value)} />{staleText && <small className="reels-hint">Every reel is now a real client video. You may want to update this line.</small>}</label>
      </div>
    </section>
    <section className="reels-block" aria-labelledby="reels-list-heading">
      <div className="reels-block-head"><div><h3 id="reels-list-heading">Reels <span>{value.items.length} / {MAX_REELS}</span></h3><p>They play left to right in this order. Choose several videos at once to add them together.</p></div><div className="reels-head-actions">
        <button type="button" className="adm-btn ghost" disabled={full} onClick={() => update((videos) => ({ ...videos, items: [...videos.items, blank()] }))}><Link2 size={15} />Add by link</button>
        <label className="adm-btn content-upload" data-disabled={!canUpload || full} title={canUpload ? undefined : NO_UPLOADS}><Upload size={15} />Upload reels<input type="file" accept="video/mp4,video/webm" multiple disabled={!canUpload || full} onChange={addVideos} /></label>
      </div></div>
      <SizeGuide />
      {notice && <p role="alert" className="content-error">{notice}</p>}
      {Object.values(work).some((item) => item.blocked) && <CorsHelp setupHref={storage?.setupHref} />}
      {value.items.length ? <div className="reels-grid">{value.items.map((reel, index) => <ReelCard key={reel.id} reel={reel} index={index} count={value.items.length} work={work[reel.id] || {}} canUpload={canUpload} onChange={(next) => change(reel.id, next)} onMove={(delta) => move(reel.id, delta)} onRemove={() => remove(reel)} onVideo={(file) => void uploadVideo(reel.id, file, !reel.poster)} onCover={(file) => void uploadCover(reel.id, file)} onFrame={(src, time) => void coverFromFrame(reel.id, src, time)} onCancel={() => cancel(reel.id)} />)}</div>
        : <div className="reels-empty"><Clapperboard size={26} aria-hidden="true" /><strong>No reels yet</strong><p>Upload vertical client videos. Each one gets a cover from its first second, which you can change.</p></div>}
    </section>
  </div>;
}
