import { isR2MediaKey, readR2Config, R2_MEDIA_TYPES } from "../../../../lib/r2-config";
import { createR2Storage, r2ErrorStatus } from "../../../../lib/r2-storage";

export const runtime = "nodejs";
// Only this app's uploaded product media can be read. The rest of the R2 bucket stays private.
// PDFs keep the storefront's existing public-download behaviour; payment gating is separate.
// Byte ranges are passed through because Safari will only play video that supports them.
export async function GET(request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key: parts } = await params;
  const key = parts.join("/");
  if (!isR2MediaKey(key)) return new Response("Media not found.", { status: 404 });
  const config = readR2Config(process.env);
  if (!config.ready) return new Response("Media storage is not configured.", { status: 503 });
  try {
    const range = request.headers.get("range");
    const object = await createR2Storage(config.config).read(key, request.headers.get("if-none-match") || undefined, range && /^bytes=\d*-\d*$/.test(range) ? range : undefined);
    if (!object.Body) return new Response("Media not found.", { status: 404 });
    const extension = key.split(".").pop() as keyof typeof R2_MEDIA_TYPES;
    const headers = new Headers({ "Content-Type": R2_MEDIA_TYPES[extension], "Cache-Control": "public,max-age=31536000,immutable", "X-Content-Type-Options": "nosniff", "Accept-Ranges": "bytes" });
    if (object.ETag) headers.set("ETag", object.ETag);
    if (object.ContentLength !== undefined) headers.set("Content-Length", String(object.ContentLength));
    if (object.ContentRange) headers.set("Content-Range", object.ContentRange);
    if (extension === "pdf") headers.set("Content-Disposition", 'attachment; filename="travel-guide.pdf"');
    return new Response(object.Body.transformToWebStream(), { status: object.ContentRange ? 206 : 200, headers });
  } catch (error) {
    const status = r2ErrorStatus(error);
    if (status === 304) return new Response(null, { status: 304, headers: { "Cache-Control": "public,max-age=31536000,immutable" } });
    if (status === 404) return new Response("Media not found.", { status: 404 });
    if (status === 416) return new Response("Requested range is not available.", { status: 416 });
    console.error("R2 media read failed", status || (error instanceof Error ? error.name : "UnknownError"));
    return new Response("Media is temporarily unavailable.", { status: 503 });
  }
}
