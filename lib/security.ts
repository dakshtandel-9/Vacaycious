import { env } from "cloudflare:workers";

const encoder = new TextEncoder();

function toHex(bytes: ArrayBuffer | Uint8Array) {
  return [...new Uint8Array(bytes)].map((part) => part.toString(16).padStart(2, "0")).join("");
}

function fromHex(value: string) {
  if (!/^[a-f0-9]+$/i.test(value) || value.length % 2) return null;
  const bytes = new Uint8Array(value.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(value.slice(i * 2, i * 2 + 2), 16);
  return bytes;
}

export async function sha256(value: string) {
  return toHex(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
}

export async function hmacHex(secret: string, value: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toHex(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
}

export async function verifyHmacHex(secret: string, value: string, signature: string) {
  const bytes = fromHex(signature);
  if (!bytes || bytes.length !== 32) return false;
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  return crypto.subtle.verify("HMAC", key, bytes, encoder.encode(value));
}

export async function verifyAdminPassword(password: string) {
  if (!env.ADMIN_PASSWORD || !env.ADMIN_SESSION_SECRET) return false;
  const [actual, expected] = await Promise.all([sha256(password), sha256(env.ADMIN_PASSWORD)]);
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

export async function adminCookie(secure = true) {
  if (!env.ADMIN_SESSION_SECRET) throw new Error("Admin session secret is not configured");
  const expires = Date.now() + 24 * 60 * 60 * 1000;
  const signature = await hmacHex(env.ADMIN_SESSION_SECRET, `admin:${expires}`);
  return `vacay_admin=${expires}.${signature}; HttpOnly; ${secure ? "Secure; " : ""}SameSite=Strict; Path=/; Max-Age=86400`;
}

export async function isAdmin(cookieHeader: string | null) {
  if (!env.ADMIN_SESSION_SECRET) return false;
  const match = cookieHeader?.match(/(?:^|;\s*)vacay_admin=([^;]+)/);
  const parts = match?.[1].split(".");
  if (!parts || parts.length !== 2) return false;
  const expires = Number(parts[0]);
  if (!Number.isSafeInteger(expires) || expires <= Date.now() || expires > Date.now() + 24 * 60 * 60 * 1000) return false;
  return verifyHmacHex(env.ADMIN_SESSION_SECRET, `admin:${expires}`, parts[1]);
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try { return new URL(origin).origin === new URL(request.url).origin; } catch { return false; }
}

export async function accessToken(orderId: string) {
  if (!env.DOWNLOAD_SECRET) throw new Error("Download signing secret is not configured");
  return hmacHex(env.DOWNLOAD_SECRET, `download:${orderId}`);
}

export async function validAccessToken(orderId: string, token: string) {
  if (!env.DOWNLOAD_SECRET) return false;
  return verifyHmacHex(env.DOWNLOAD_SECRET, `download:${orderId}`, token);
}
