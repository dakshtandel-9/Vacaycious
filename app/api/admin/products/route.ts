import { env } from "cloudflare:workers";
import { isAdmin, sameOrigin } from "../../../../lib/security";
import { ensureSeedProducts } from "../../../../lib/catalog";

export const dynamic = "force-dynamic";

function redirectAdmin(request: Request, params: string) {
  return Response.redirect(new URL(`/admin?${params}`, request.url), 303);
}

function isPdf(bytes: Uint8Array) {
  return bytes.length > 8 && new TextDecoder().decode(bytes.slice(0, 5)) === "%PDF-";
}

function imageType(bytes: Uint8Array) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return { mime: "image/png", ext: "png" };
  if (new TextDecoder().decode(bytes.slice(0, 4)) === "RIFF" && new TextDecoder().decode(bytes.slice(8, 12)) === "WEBP") return { mime: "image/webp", ext: "webp" };
  return null;
}

export async function POST(request: Request) {
  if (!sameOrigin(request) || !(await isAdmin(request.headers.get("cookie")))) return new Response("Forbidden", { status: 403 });
  await ensureSeedProducts();
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 26 * 1024 * 1024) return redirectAdmin(request, "error=size");
  let form: FormData;
  try { form = await request.formData(); } catch { return redirectAdmin(request, "error=upload"); }
  const title = String(form.get("title") || "").trim().slice(0, 90);
  const subtitle = String(form.get("subtitle") || "").trim().slice(0, 110);
  const region = String(form.get("region") || "").trim().slice(0, 60);
  const description = String(form.get("description") || "").trim().slice(0, 1000);
  const pdf = form.get("pdf");
  const cover = form.get("cover");
  if (title.length < 3 || !subtitle || !region || description.length < 10 || !(pdf instanceof File) || !(cover instanceof File)) return redirectAdmin(request, "error=fields");
  if (pdf.size > 20 * 1024 * 1024 || pdf.size < 100 || cover.size > 5 * 1024 * 1024 || cover.size < 100) return redirectAdmin(request, "error=size");
  const [pdfBytes, coverBytes] = await Promise.all([pdf.arrayBuffer(), cover.arrayBuffer()]);
  const coverKind = imageType(new Uint8Array(coverBytes));
  if (!isPdf(new Uint8Array(pdfBytes)) || !coverKind) return redirectAdmin(request, "error=type");
  const id = crypto.randomUUID();
  const slug = `${title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 55) || "guide"}-${id.slice(0, 8)}`;
  const pdfKey = `pdf/${id}.pdf`;
  const coverKey = `covers/${id}.${coverKind.ext}`;
  try {
    await Promise.all([
      env.BUCKET.put(pdfKey, pdfBytes, { httpMetadata: { contentType: "application/pdf" } }),
      env.BUCKET.put(coverKey, coverBytes, { httpMetadata: { contentType: coverKind.mime } }),
    ]);
    await env.DB.prepare("INSERT INTO products (id, slug, title, subtitle, description, region, image_key, pdf_key, sample, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?)")
      .bind(id, slug, title, subtitle, description, region, `r2:${coverKey}`, pdfKey, Date.now()).run();
    return redirectAdmin(request, "created=1");
  } catch {
    await Promise.allSettled([env.BUCKET.delete(pdfKey), env.BUCKET.delete(coverKey)]);
    return redirectAdmin(request, "error=upload");
  }
}
