import { isAdmin, sameOrigin } from "../../../../lib/security";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sameOrigin(request) || !(await isAdmin(request.headers.get("cookie")))) return new Response("Forbidden", { status: 403 });
  return new Response(null, { status: 303, headers: {
    Location: new URL("/admin", request.url).toString(),
    "Set-Cookie": "vacay_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0",
    "Cache-Control": "no-store",
  } });
}
