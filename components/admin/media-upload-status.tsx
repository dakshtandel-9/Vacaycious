"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { ExternalLink, RefreshCw, Upload } from "lucide-react";

type Status = { ready: boolean; error?: string; setupHref?: string };
const MediaStatus = createContext<Status | null | undefined>(undefined);
export function useMediaUploadStatus() { return useContext(MediaStatus); }

export function MediaUploadStatus({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/media", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (typeof result.ready !== "boolean") throw new Error("Invalid storage status");
        if (!controller.signal.aborted) setStatus(result);
      })
      .catch(() => { if (!controller.signal.aborted) setStatus({ ready: false, error: "Could not check image uploads. Retry the check, or paste a hosted image or PDF URL." }); });
    return () => controller.abort();
  }, [attempt]);
  return <MediaStatus.Provider value={status}>
    {status && !status.ready && <aside className="content-storage-status" role="status"><Upload size={21} aria-hidden="true" /><div><strong>Connect Cloudflare R2 for file uploads</strong><p>{status.error}</p><div>{status.setupHref && <a className="adm-btn" href={status.setupHref} target="_blank" rel="noopener noreferrer">Open Cloudflare R2<ExternalLink size={14} /></a>}<button type="button" className="adm-btn" onClick={() => { setStatus(null); setAttempt((n) => n + 1); }}><RefreshCw size={14} />Check again</button></div></div></aside>}
    {children}
  </MediaStatus.Provider>;
}
