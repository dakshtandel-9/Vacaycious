import { cookies } from "next/headers";
import { isAdminEmail, SESSION_COOKIE, SESSION_DAYS } from "../../../../lib/admin-auth";
import { adminAuth, adminReady } from "../../../../lib/firebase-admin";

// Swaps a fresh Firebase ID token for an httpOnly session cookie that admin pages verify on the server.
export async function POST(request: Request) {
  if (!adminReady) return Response.json({ error: "not-configured" }, { status: 503 });
  let idToken = "";
  try {
    const body = await request.json();
    if (typeof body?.idToken === "string") idToken = body.idToken;
  } catch { /* Rejected below. */ }
  if (!idToken) return Response.json({ error: "invalid" }, { status: 400 });

  let decoded;
  try { decoded = await adminAuth().verifyIdToken(idToken, true); } catch { return Response.json({ error: "invalid" }, { status: 401 }); }
  if (!isAdminEmail(decoded.email)) return Response.json({ error: "not-admin" }, { status: 403 });
  if (decoded.email_verified !== true) return Response.json({ error: "unverified" }, { status: 403 });
  // Only a sign-in from the last few minutes can open an admin session, so an old or leaked token can't.
  if (Date.now() / 1000 - decoded.auth_time > 5 * 60) return Response.json({ error: "recent-login" }, { status: 401 });

  const expiresIn = SESSION_DAYS * 24 * 60 * 60 * 1000;
  const session = await adminAuth().createSessionCookie(idToken, { expiresIn });
  (await cookies()).set(SESSION_COOKIE, session, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: expiresIn / 1000 });
  return Response.json({ ok: true });
}

export async function DELETE() {
  (await cookies()).delete(SESSION_COOKIE);
  return Response.json({ ok: true });
}
