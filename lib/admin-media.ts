import "server-only";
import { readR2Config } from "./r2-config";
import { createR2Storage, r2ErrorStatus } from "./r2-storage";

/** Called only after the route has verified the admin session. */
export async function mediaUploadStorage() {
  const parsed = readR2Config(process.env);
  if (!parsed.ready) return parsed;
  const storage = createR2Storage(parsed.config);
  try { await storage.check(); }
  catch (error) {
    const status = r2ErrorStatus(error);
    const message = status === 404 ? "The configured R2 bucket was not found. Check R2_BUCKET_NAME and the account endpoint." : status === 401 || status === 403 ? "R2 credentials cannot access this bucket. Use an R2 S3 access key with Object Read & Write permission scoped to this bucket." : "Could not reach Cloudflare R2. Check the account endpoint, bucket and credentials, then try again.";
    return { ready: false as const, setupHref: parsed.setupHref, error: message };
  }
  return { ready: true as const, storage, setupHref: parsed.setupHref };
}
