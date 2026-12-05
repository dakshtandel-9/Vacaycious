import { randomUUID } from "node:crypto";
import { getAdmin } from "../../../../lib/admin-auth";
import { mediaUploadStorage } from "../../../../lib/admin-media";

export const runtime = "nodejs";
const LIMIT = 4 * 1024 * 1024;
const types = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" } as const;

export async function GET() {
  if (!(await getAdmin())) return Response.json({ ready: false, error: "Admin sign-in required." }, { status: 401 });
  try {
    const storage = await mediaUploadStorage();
    return Response.json({ ready: storage.ready, ...(!storage.ready && { error: storage.error }), setupHref: storage.setupHref }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not check media storage", error);
    return Response.json({ ready: false, error: "Could not reach Cloudflare R2. Check its configuration, or use a hosted URL." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!(await getAdmin())) return Response.json({ error: "Admin sign-in required." }, { status: 401 });
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return Response.json({ error: "Invalid upload origin." }, { status: 403 });
  if (Number(request.headers.get("content-length")) > LIMIT + 65536) return Response.json({ error: "Use a file smaller than 4 MB." }, { status: 413 });
  try {
    const data = await request.formData();
    const file = data.get("file");
    if (!(file instanceof File) || !file.size || file.size > LIMIT || !Object.hasOwn(types, file.type)) return Response.json({ error: "Upload a JPG, PNG, WebP image or PDF under 4 MB. For larger files, paste a hosted URL." }, { status: 400 });
    const bytes = Buffer.from(await file.arrayBuffer());
    const valid = file.type === "application/pdf" ? bytes.subarray(0, 5).toString() === "%PDF-" : file.type === "image/png" ? bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) : file.type === "image/webp" ? bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP" : bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    if (!valid) return Response.json({ error: "The file contents do not match its file type." }, { status: 400 });
    const storage = await mediaUploadStorage();
    if (!storage.ready) return Response.json({ error: storage.error }, { status: 503 });
    const path = `guide-media/${randomUUID()}.${types[file.type as keyof typeof types]}`;
    const url = await storage.storage.upload(path, bytes, file.type);
    return Response.json({ url });
  } catch (error) {
    console.error("Admin R2 upload failed", error instanceof Error ? error.name : "UnknownError");
    return Response.json({ error: "Could not upload the file to Cloudflare R2. Check the bucket credentials and Object Read & Write permission, or paste a hosted URL." }, { status: 500 });
  }
}
