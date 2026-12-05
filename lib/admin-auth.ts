import { cache } from "react";
import { cookies } from "next/headers";
import { adminAuth, adminReady } from "./firebase-admin";

export const SESSION_COOKIE = "__session";
export const SESSION_DAYS = 5;

/** Emails allowed into /admin, from ADMIN_EMAILS (comma-separated). */
export function adminEmails() {
  return (process.env.ADMIN_EMAILS || "").split(",").map((email) => email.trim().toLowerCase()).filter(Boolean);
}

export function isAdminEmail(email: string | null | undefined) {
  return Boolean(email) && adminEmails().includes(email!.toLowerCase());
}

/** Setup still missing before the admin can open, in the order to fix it. */
export function adminSetupGaps() {
  const gaps: string[] = [];
  if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY || !process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || !process.env.NEXT_PUBLIC_FIREBASE_APP_ID) gaps.push("Firebase web config: NEXT_PUBLIC_FIREBASE_*");
  if (!adminReady) gaps.push("Firebase Admin key: FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY");
  if (!adminEmails().length) gaps.push("Who can sign in: ADMIN_EMAILS");
  return gaps;
}

export type Admin = { uid: string; email: string };

/**
 * The signed-in admin, or null. Layouts don't re-run on navigation, so every admin page, Server
 * Action and route handler calls this itself. Cached per request.
 */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  if (!adminReady) return null;
  const session = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!session) return null;
  try {
    // checkRevoked: signing out everywhere (or disabling the user) ends the admin session too.
    const decoded = await adminAuth().verifySessionCookie(session, true);
    if (decoded.email_verified !== true || !isAdminEmail(decoded.email)) return null;
    return { uid: decoded.uid, email: decoded.email!.toLowerCase() };
  } catch {
    return null;
  }
});
