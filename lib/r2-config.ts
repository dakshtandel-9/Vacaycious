export type R2Config = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  endpoint: string;
  publicUrl: string;
};

/** Pure configuration parsing; never send the successful result to a browser. */
export function readR2Config(env: Record<string, string | undefined>) {
  const accountId = (env.R2_ACCOUNT_ID || env.CLOUDFLARE_ACCOUNT_ID || "").trim();
  const accessKeyId = (env.R2_ACCESS_KEY_ID || "").trim();
  const secretAccessKey = (env.R2_SECRET_ACCESS_KEY || "").trim();
  const bucket = (env.R2_BUCKET_NAME || "").trim();
  const setupHref = /^[a-f0-9]{32}$/i.test(accountId) ? `https://dash.cloudflare.com/${accountId}/r2/overview` : "https://dash.cloudflare.com/?to=/:account/r2/overview";
  const missing = Object.entries({ R2_ACCOUNT_ID: accountId, R2_ACCESS_KEY_ID: accessKeyId, R2_SECRET_ACCESS_KEY: secretAccessKey, R2_BUCKET_NAME: bucket }).filter(([, value]) => !value).map(([key]) => key);
  if (missing.length) return { ready: false as const, setupHref, error: `Connect Cloudflare R2 by setting ${missing.join(", ")} in the server environment. You can paste hosted image and PDF URLs below while setting it up.` };
  if (!/^[a-f0-9]{32}$/i.test(accountId)) return { ready: false as const, setupHref, error: "R2_ACCOUNT_ID must be your 32-character Cloudflare account ID." };
  if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucket)) return { ready: false as const, setupHref, error: "R2_BUCKET_NAME must be the bucket name shown in Cloudflare, rather than a URL." };
  let endpoint: URL;
  try {
    endpoint = new URL(env.R2_ENDPOINT?.trim() || `https://${accountId}.r2.cloudflarestorage.com`);
    if (endpoint.protocol !== "https:" || endpoint.username || endpoint.password || endpoint.port || endpoint.search || endpoint.hash || endpoint.pathname !== "/" || !new RegExp(`^${accountId}(?:\\.(?:eu|us|fedramp))?\\.r2\\.cloudflarestorage\\.com$`, "i").test(endpoint.hostname)) throw new Error("Invalid endpoint");
  } catch {
    return { ready: false as const, setupHref, error: "R2_ENDPOINT must be the HTTPS S3 API endpoint for your Cloudflare account. Leave it blank for the standard endpoint." };
  }
  let publicUrl = "";
  if (env.R2_PUBLIC_URL?.trim()) {
    try {
      const url = new URL(env.R2_PUBLIC_URL.trim());
      if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || url.hostname.endsWith(".r2.cloudflarestorage.com")) throw new Error("Invalid public URL");
      publicUrl = url.toString().replace(/\/+$/, "");
    } catch {
      return { ready: false as const, setupHref, error: "R2_PUBLIC_URL must be an HTTPS media/CDN URL, not the private S3 endpoint. Leave it blank to serve files through this app." };
    }
  }
  return { ready: true as const, setupHref, config: { accountId, accessKeyId, secretAccessKey, bucket, endpoint: endpoint.origin, publicUrl } satisfies R2Config };
}

export const R2_MEDIA_TYPES = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf", mp4: "video/mp4", webm: "video/webm" } as const;
/** Reels upload straight from the browser to R2, so they skip the 4 MB same-origin route. */
export const R2_VIDEO_TYPES = { "video/mp4": "mp4", "video/webm": "webm" } as const;
export const R2_VIDEO_LIMIT = 100 * 1024 * 1024;
export function isR2MediaKey(key: string) {
  return /^guide-media\/[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\.(?:jpg|png|webp|pdf|mp4|webm)$/.test(key);
}
/** Every R2 media key this app's URLs point at, found anywhere inside a saved record. Other hosts are ignored. */
export function mediaKeysIn(value: unknown, config: Pick<R2Config, "publicUrl">, keys = new Set<string>()) {
  if (typeof value === "string") {
    const prefix = value.startsWith("/api/media/") ? "/api/media/" : config.publicUrl && value.startsWith(`${config.publicUrl}/`) ? `${config.publicUrl}/` : "";
    if (prefix) {
      try {
        const key = decodeURIComponent(value.slice(prefix.length).split(/[?#]/)[0]);
        if (isR2MediaKey(key)) keys.add(key);
      } catch { /* A malformed URL cannot point at a stored file. */ }
    }
  } else if (Array.isArray(value)) for (const item of value) mediaKeysIn(item, config, keys);
  else if (value && typeof value === "object") for (const item of Object.values(value)) mediaKeysIn(item, config, keys);
  return keys;
}

export function r2MediaUrl(config: Pick<R2Config, "publicUrl">, key: string) {
  if (!isR2MediaKey(key)) throw new Error("Invalid media key");
  const path = key.split("/").map(encodeURIComponent).join("/");
  return config.publicUrl ? `${config.publicUrl}/${path}` : `/api/media/${path}`;
}
