import { randomUUID } from "node:crypto";
import { getAdmin } from "../../../../../lib/admin-auth";
import { mediaUploadStorage } from "../../../../../lib/admin-media";
import { isR2MediaKey, R2_VIDEO_LIMIT, R2_VIDEO_TYPES } from "../../../../../lib/r2-config";
import { r2ErrorStatus } from "../../../../../lib/r2-storage";

export const runtime = "nodejs";
// Reels are too large for a function request body, so the browser uploads them straight to R2 in two steps.
// POST signs a single PUT for a new key; PATCH then checks what actually arrived before the editor uses it.
const isoBoxes = /^(?:ftyp|moov|mdat|free|skip|wide)$/;

async function refuse(request: Request) {
  if (!(await getAdmin())) return Response.json({ error: "Admin sign-in required." }, { status: 401 });
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return Response.json({ error: "Invalid upload origin." }, { status: 403 });
  return null;
}

export async function POST(request: Request) {
  const refused = await refuse(request);
  if (refused) return refused;
  const { type, size } = await request.json().catch(() => ({}));
  if (typeof type !== "string" || !Object.hasOwn(R2_VIDEO_TYPES, type)) return Response.json({ error: "Upload an MP4 or WebM video." }, { status: 400 });
  if (!Number.isSafeInteger(size) || size <= 0 || size > R2_VIDEO_LIMIT) return Response.json({ error: "Use a video under 100 MB." }, { status: 400 });
  try {
    const storage = await mediaUploadStorage();
    if (!storage.ready) return Response.json({ error: storage.error }, { status: 503 });
    const key = `guide-media/${randomUUID()}.${R2_VIDEO_TYPES[type as keyof typeof R2_VIDEO_TYPES]}`;
    return Response.json({ key, uploadUrl: await storage.storage.uploadUrl(key, type, size) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not sign a video upload", error instanceof Error ? error.name : "UnknownError");
    return Response.json({ error: "Could not start the upload. Check the R2 configuration and try again." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const refused = await refuse(request);
  if (refused) return refused;
  const { key } = await request.json().catch(() => ({}));
  if (typeof key !== "string" || !isR2MediaKey(key) || !/\.(?:mp4|webm)$/.test(key)) return Response.json({ error: "Unknown upload." }, { status: 400 });
  try {
    const storage = await mediaUploadStorage();
    if (!storage.ready) return Response.json({ error: storage.error }, { status: 503 });
    const object = await storage.storage.read(key, undefined, "bytes=0-15");
    const head = Buffer.from(await object.Body!.transformToByteArray());
    const size = Number(object.ContentRange?.split("/")[1]);
    const valid = key.endsWith(".mp4") ? isoBoxes.test(head.subarray(4, 8).toString("latin1")) : head.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
    if (!valid || !(size <= R2_VIDEO_LIMIT)) {
      await storage.storage.remove(key).catch(() => undefined);
      return Response.json({ error: "That file is not a playable MP4 or WebM video." }, { status: 400 });
    }
    return Response.json({ url: storage.storage.url(key) });
  } catch (error) {
    if (r2ErrorStatus(error) === 404) return Response.json({ error: "The video did not reach R2. Please upload it again." }, { status: 404 });
    console.error("Could not verify a video upload", error instanceof Error ? error.name : "UnknownError");
    return Response.json({ error: "Could not check the uploaded video. Please try again." }, { status: 500 });
  }
}
