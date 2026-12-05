import type { User } from "firebase/auth";
import { collection, doc, getDoc, getDocs, limit, query, serverTimestamp, setDoc, where, type DocumentData } from "firebase/firestore";
import { firebaseDb } from "./firebase";

// Firestore layout (see firestore.rules):
//   users/{uid}       profile, created on first sign-in
//   orders/{orderId}  every order, keyed by the buyer's email and written by app/api/orders

export type Profile = { name: string; email: string; phone: string; homeCity: string; travelStyle: string; travellingWith: string };
export type OrderItem = { id: string; title: string; pricePaise: number };
export type AccountCoaching = { status: string; scheduledAt: Date | null; meetingLink: string };
export type AccountOrder = { orderId: string; name: string; email: string; items: OrderItem[]; totalPaise: number; method: string; test: boolean; createdAt: Date | null; coaching: AccountCoaching | null };

export const TRAVEL_STYLES = ["Slow and relaxed", "A balanced mix", "Full days, see it all"];
export const TRAVELLING_WITH = ["Solo", "Partner", "Friends", "Family with kids", "Parents"];

function text(value: unknown, max: number) {
  return typeof value === "string" ? value.slice(0, max) : "";
}

function toProfile(data: DocumentData, user: User): Profile {
  return {
    name: text(data.name, 100) || user.displayName || "",
    email: user.email || text(data.email, 254),
    phone: text(data.phone, 20),
    homeCity: text(data.homeCity, 80),
    travelStyle: text(data.travelStyle, 40),
    travellingWith: text(data.travellingWith, 40),
  };
}

/** Reads the profile, creating it on first sign-in (including Google sign-in). */
export async function loadProfile(user: User): Promise<Profile> {
  const ref = doc(firebaseDb(), "users", user.uid);
  const snapshot = await getDoc(ref);
  if (snapshot.exists()) return toProfile(snapshot.data(), user);
  const profile = toProfile({}, user);
  // Email-link sign-ins have no display name, so start from the name used at checkout.
  if (!profile.name && user.emailVerified && user.email) {
    try {
      const latest = await getDocs(query(collection(firebaseDb(), "orders"), where("email", "==", user.email.toLowerCase()), limit(1)));
      profile.name = text(latest.docs[0]?.data().name, 100);
    } catch { /* The profile still works without a name. */ }
  }
  await setDoc(ref, { ...profile, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  return profile;
}

export async function saveProfile(user: User, profile: Profile): Promise<Profile> {
  const clean = toProfile(profile, user);
  await setDoc(doc(firebaseDb(), "users", user.uid), { ...clean, updatedAt: serverTimestamp() }, { merge: true });
  return clean;
}

/** Orders placed with the account's email, signed in or not. Firestore only allows this once the email is verified. */
export async function listOrders(user: User): Promise<AccountOrder[]> {
  if (!user.email) return [];
  const snapshot = await getDocs(query(collection(firebaseDb(), "orders"), where("email", "==", user.email.toLowerCase())));
  const orders = snapshot.docs.map((entry) => {
    const data = entry.data();
    return { orderId: entry.id, name: text(data.name, 100), email: text(data.email, 254), items: Array.isArray(data.items) ? data.items : [], totalPaise: Number(data.totalPaise) || 0, method: text(data.method, 20), test: data.test === true, createdAt: data.createdAt?.toDate?.() ?? null, coaching: data.coaching && typeof data.coaching === "object" ? { status: text(data.coaching.status, 20), scheduledAt: data.coaching.scheduledAt?.toDate?.() ?? null, meetingLink: text(data.coaching.meetingLink, 500) } : null };
  });
  // Sorted here rather than in the query, which would need a composite index.
  return orders.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
}

/** Picks up a verification link opened in another tab, and refreshes the token Firestore rules check. */
export async function refreshVerification(user: User): Promise<boolean> {
  await user.reload();
  if (!user.emailVerified) return false;
  await user.getIdToken(true);
  return true;
}
