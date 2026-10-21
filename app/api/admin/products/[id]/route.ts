import { env } from "cloudflare:workers";
import { isAdmin, sameOrigin } from "../../../../../lib/security";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request) || !(await isAdmin(request.headers.get("cookie")))) return new Response("Forbidden", { status: 403 });
  const { id } = await context.params;
  let active = "";
  try { active = String((await request.formData()).get("active") || ""); } catch { /* handled below */ }
  if (active !== "0" && active !== "1") return new Response("Invalid state", { status: 400 });
  await env.DB.prepare("UPDATE products SET active = ? WHERE id = ?").bind(Number(active), id).run();
  return Response.redirect(new URL("/admin?updated=1", request.url), 303);
}
