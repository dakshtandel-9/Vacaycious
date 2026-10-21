import { env } from "cloudflare:workers";
import { isAdmin, sameOrigin } from "../../../../../../lib/security";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request) || !(await isAdmin(request.headers.get("cookie")))) return new Response("Forbidden", { status: 403 });
  const { id } = await context.params;
  const exists = await env.DB.prepare("SELECT id FROM products WHERE id = ?").bind(id).first();
  if (!exists) return new Response("Product not found", { status: 404 });
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 21 * 1024 * 1024) return Response.redirect(new URL("/admin?error=size", request.url), 303);
  let pdf: FormDataEntryValue | null;
  try { pdf = (await request.formData()).get("pdf"); } catch { return Response.redirect(new URL("/admin?error=upload", request.url), 303); }
  if (!(pdf instanceof File) || pdf.size < 100 || pdf.size > 20 * 1024 * 1024) return Response.redirect(new URL("/admin?error=size", request.url), 303);
  const bytes = await pdf.arrayBuffer();
  if (new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") return Response.redirect(new URL("/admin?error=type", request.url), 303);
  const key = `pdf/${id}-${crypto.randomUUID()}.pdf`;
  try {
    await env.BUCKET.put(key, bytes, { httpMetadata: { contentType: "application/pdf" } });
    await env.DB.prepare("UPDATE products SET pdf_key = ?, sample = 0 WHERE id = ?").bind(key, id).run();
    return Response.redirect(new URL("/admin?replaced=1", request.url), 303);
  } catch {
    await env.BUCKET.delete(key).catch(() => undefined);
    return Response.redirect(new URL("/admin?error=upload", request.url), 303);
  }
}
