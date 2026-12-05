"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAdmin } from "../../lib/admin-auth";
import { customerKey, emailFromKey, HIDE_TEST_COOKIE, isCoachingOrder } from "../../lib/admin-data";
import { COACHING_STATUSES, fromIstInput, LEAD_SOURCES, LEAD_STATUSES } from "../../lib/admin-shared";
import { adminDb } from "../../lib/firebase-admin";

// Server Actions are public POST endpoints, so each one checks the admin session and validates its input.

export type ActionResult = { ok: true; key?: string } | { ok: false; error: string };

const EXPIRED: ActionResult = { ok: false, error: "Your admin session has expired. Refresh the page to sign in again." };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function isWebLink(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function refreshAdmin() {
  revalidatePath("/admin", "layout");
}

export async function setHideTestOrders(hide: boolean): Promise<ActionResult> {
  if (!(await getAdmin())) return EXPIRED;
  (await cookies()).set(HIDE_TEST_COOKIE, hide ? "1" : "0", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  refreshAdmin();
  return { ok: true };
}

/** Status, time and link are shown to the customer in their account, so only safe values are stored. */
export async function updateCoaching(orderId: unknown, input: { status: unknown; scheduledAt: unknown; meetingLink: unknown }): Promise<ActionResult> {
  if (!(await getAdmin())) return EXPIRED;
  if (typeof orderId !== "string" || !/^[A-Za-z0-9-]{1,60}$/.test(orderId)) return { ok: false, error: "Unknown order." };
  const status = COACHING_STATUSES.find((option) => option === input.status);
  if (!status) return { ok: false, error: "Choose a status." };
  const scheduledInput = clean(input.scheduledAt, 16);
  const scheduledAt = scheduledInput ? fromIstInput(scheduledInput) : null;
  if (scheduledInput && scheduledAt === null) return { ok: false, error: "Enter a valid date and time." };
  if (status === "scheduled" && scheduledAt === null) return { ok: false, error: "Pick a date and time for the call." };
  const meetingLink = clean(input.meetingLink, 500);
  if (meetingLink && !isWebLink(meetingLink)) return { ok: false, error: "The meeting link must start with https://" };

  const ref = adminDb().collection("orders").doc(orderId);
  const snapshot = await ref.get();
  const items = snapshot.data()?.items;
  if (!snapshot.exists || !Array.isArray(items) || !isCoachingOrder({ items })) return { ok: false, error: "This isn’t a coaching order." };
  await ref.update({ coaching: { status, scheduledAt: scheduledAt === null ? null : Timestamp.fromMillis(scheduledAt), meetingLink, updatedAt: FieldValue.serverTimestamp() } });
  refreshAdmin();
  return { ok: true };
}

/** Adds a contact (key null, email required) or edits one. Blank name or phone falls back to their profile or orders. */
export async function saveContact(key: string | null, input: { email?: unknown; name: unknown; phone: unknown; source: unknown }): Promise<ActionResult> {
  if (!(await getAdmin())) return EXPIRED;
  let email: string | null;
  if (key === null) {
    const typed = clean(input.email, 254).toLowerCase();
    email = EMAIL.test(typed) ? typed : null;
    if (!email) return { ok: false, error: "Enter a valid email address." };
  } else email = typeof key === "string" ? emailFromKey(key) : null;
  if (!email) return { ok: false, error: "Unknown contact." };

  const name = clean(input.name, 100);
  const phone = clean(input.phone, 20);
  if (phone && !/^\+?[\d\s()-]{6,20}$/.test(phone)) return { ok: false, error: "Enter a valid phone number." };
  const source = LEAD_SOURCES.find((option) => option === input.source) ?? "";

  const id = customerKey(email);
  const ref = adminDb().collection("customers").doc(id);
  const existing = await ref.get();
  await ref.set({ email, name, phone, source, updatedAt: FieldValue.serverTimestamp(), ...(existing.exists ? {} : { createdAt: FieldValue.serverTimestamp(), status: "new", tags: [], followUpOn: "", notes: [] }) }, { merge: true });
  refreshAdmin();
  return { ok: true, key: id };
}

export async function updateLead(key: unknown, input: { status: unknown; tags: unknown; followUpOn: unknown }): Promise<ActionResult> {
  if (!(await getAdmin())) return EXPIRED;
  const email = typeof key === "string" ? emailFromKey(key) : null;
  if (!email) return { ok: false, error: "Unknown contact." };
  const status = LEAD_STATUSES.find((option) => option === input.status);
  if (!status) return { ok: false, error: "Choose a status." };
  const followUpOn = clean(input.followUpOn, 10);
  if (followUpOn && (!/^\d{4}-\d{2}-\d{2}$/.test(followUpOn) || Number.isNaN(Date.parse(followUpOn)))) return { ok: false, error: "Enter a valid follow-up date." };
  const tags: string[] = [];
  for (const raw of Array.isArray(input.tags) ? input.tags : []) {
    const tag = clean(raw, 24);
    if (tag && !tags.some((existing) => existing.toLowerCase() === tag.toLowerCase())) tags.push(tag);
  }
  if (tags.length > 10) return { ok: false, error: "Use up to 10 tags." };

  await adminDb().collection("customers").doc(customerKey(email)).set({ email, status, tags, followUpOn, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  refreshAdmin();
  return { ok: true };
}

export async function addNote(key: unknown, text: unknown): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return EXPIRED;
  const email = typeof key === "string" ? emailFromKey(key) : null;
  if (!email) return { ok: false, error: "Unknown contact." };
  const body = clean(text, 2000);
  if (!body) return { ok: false, error: "Write a note first." };
  await adminDb().collection("customers").doc(customerKey(email)).set({ email, notes: FieldValue.arrayUnion({ id: randomUUID(), text: body, at: Date.now(), by: admin.email }), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  refreshAdmin();
  return { ok: true };
}

export async function deleteNote(key: unknown, noteId: unknown): Promise<ActionResult> {
  if (!(await getAdmin())) return EXPIRED;
  const email = typeof key === "string" ? emailFromKey(key) : null;
  if (!email || typeof noteId !== "string") return { ok: false, error: "Unknown note." };
  const db = adminDb();
  const ref = db.collection("customers").doc(customerKey(email));
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    const notes = snapshot.data()?.notes;
    if (Array.isArray(notes)) transaction.update(ref, { notes: notes.filter((note) => note?.id !== noteId), updatedAt: FieldValue.serverTimestamp() });
  });
  refreshAdmin();
  return { ok: true };
}
