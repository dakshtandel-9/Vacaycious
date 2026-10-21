import { env } from "cloudflare:workers";
import { adminCookie, isAdmin, sameOrigin, sha256, verifyAdminPassword } from "../../../../lib/security";

export const dynamic = "force-dynamic";

function go(request: Request, suffix: string, cookie?: string) {
  const headers = new Headers({ Location: new URL(`/admin${suffix}`, request.url).toString(), "Cache-Control": "no-store" });
  if (cookie) headers.set("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response("Invalid origin", { status: 403 });
  if (!env.ADMIN_PASSWORD || !env.ADMIN_SESSION_SECRET) return go(request, "?error=setup");
  const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "local";
  const ipHash = await sha256(`${env.ADMIN_SESSION_SECRET}:${ip}`);
  const now = Date.now();
  const existing = await env.DB.prepare("SELECT attempts, first_attempt_at, locked_until FROM admin_login_attempts WHERE ip_hash = ?")
    .bind(ipHash).first<{ attempts: number; first_attempt_at: number; locked_until: number }>();
  if (existing && existing.locked_until > now) return go(request, "?error=locked");
  let password = "";
  try { password = String((await request.formData()).get("password") || ""); } catch { return go(request, "?error=invalid"); }
  if (await verifyAdminPassword(password)) {
    await env.DB.prepare("DELETE FROM admin_login_attempts WHERE ip_hash = ?").bind(ipHash).run();
    return go(request, "", await adminCookie(new URL(request.url).protocol === "https:"));
  }
  const attempts = existing && now - existing.first_attempt_at < 15 * 60 * 1000 ? existing.attempts + 1 : 1;
  const first = existing && now - existing.first_attempt_at < 15 * 60 * 1000 ? existing.first_attempt_at : now;
  const lockedUntil = attempts >= 5 ? now + 15 * 60 * 1000 : 0;
  await env.DB.prepare("INSERT INTO admin_login_attempts (ip_hash, attempts, first_attempt_at, locked_until) VALUES (?, ?, ?, ?) ON CONFLICT(ip_hash) DO UPDATE SET attempts = excluded.attempts, first_attempt_at = excluded.first_attempt_at, locked_until = excluded.locked_until")
    .bind(ipHash, attempts, first, lockedUntil).run();
  return go(request, lockedUntil ? "?error=locked" : "?error=invalid");
}

export async function GET(request: Request) {
  return Response.json({ authenticated: await isAdmin(request.headers.get("cookie")) }, { headers: { "Cache-Control": "no-store" } });
}
