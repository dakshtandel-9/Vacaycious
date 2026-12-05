import { FieldValue } from "firebase-admin/firestore";
import { priceOf } from "../../../lib/catalog";
import { listOrderable } from "../../../lib/catalog-store";
import { adminAuth, adminDb, adminReady } from "../../../lib/firebase-admin";

const METHODS = new Set(["upi", "card", "netbanking"]);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Every buyer gets an account under their email, with no password. It stays unverified until they sign in
// with the emailed link or with Google, which proves the email is theirs and unlocks their orders.
async function ensureAccount(email: string, name: string) {
  try {
    await adminAuth().createUser({ email, displayName: name || undefined });
  } catch (error) {
    if ((error as { code?: string }).code !== "auth/email-already-exists") throw error;
  }
}

// Saves a dummy-checkout order against the buyer's email, so it appears in their account whenever they
// sign in with that email. No login is needed to buy. This trusts the browser, which is only acceptable
// for test payments: once Razorpay is live, save orders after verifying the payment and remove this route.
export async function POST(request: Request) {
  if (!adminReady) return Response.json({ error: "Order storage isn't configured." }, { status: 503 });
  let body: { orderId?: unknown; productIds?: unknown; method?: unknown; name?: unknown; email?: unknown };
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid order." }, { status: 400 }); }

  const orderId = typeof body.orderId === "string" && /^TEST-[A-Z0-9]{4,20}$/.test(body.orderId) ? body.orderId : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 100) : "";
  const method = typeof body.method === "string" && METHODS.has(body.method) ? body.method : "";
  const ids = Array.isArray(body.productIds) ? body.productIds : [];
  // Titles and prices come from the catalog, never from the request.
  const items = (await listOrderable()).filter((product) => ids.includes(product.id));
  if (!orderId || !method || !items.length || email.length > 254 || !EMAIL.test(email)) return Response.json({ error: "Invalid order." }, { status: 400 });

  try {
    await adminDb().collection("orders").doc(orderId).create({
      orderId, email, name, method, test: true,
      items: items.map((item) => ({ id: item.id, title: item.title, pricePaise: priceOf(item) })),
      totalPaise: items.reduce((sum, item) => sum + priceOf(item), 0),
      createdAt: FieldValue.serverTimestamp(),
    });
  } catch (error) {
    if ((error as { code?: number }).code === 6) return Response.json({ error: "Order already exists." }, { status: 409 });
    console.error("Could not save order.", error);
    return Response.json({ error: "Could not save the order." }, { status: 500 });
  }
  // The order is already saved, so a failure here only means the account is created at first sign-in instead.
  try { await ensureAccount(email, name); } catch (error) { console.error("Could not create the account.", error); }
  return Response.json({ ok: true });
}
