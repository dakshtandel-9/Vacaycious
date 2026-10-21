import { env } from "cloudflare:workers";
import { isAdmin, sameOrigin } from "../../../../../../lib/security";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request) || !(await isAdmin(request.headers.get("cookie")))) return new Response("Forbidden", { status: 403 });
  const { id } = await context.params;
  let form: FormData;
  try { form = await request.formData(); } catch { return Response.redirect(new URL("/admin?error=details", request.url), 303); }
  const title = String(form.get("title") || "").trim().slice(0, 90);
  const subtitle = String(form.get("subtitle") || "").trim().slice(0, 110);
  const region = String(form.get("region") || "").trim().slice(0, 60);
  const description = String(form.get("description") || "").trim().slice(0, 1000);
  if (title.length < 3 || !subtitle || !region || description.length < 10) return Response.redirect(new URL("/admin?error=details", request.url), 303);
  const result = await env.DB.prepare("UPDATE products SET title = ?, subtitle = ?, region = ?, description = ? WHERE id = ?")
    .bind(title, subtitle, region, description, id).run();
  if (!result.meta.changes) return new Response("Product not found", { status: 404 });
  return Response.redirect(new URL("/admin?edited=1", request.url), 303);
}
