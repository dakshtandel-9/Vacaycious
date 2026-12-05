import { cache } from "react";
import { cookies } from "next/headers";
import type { DocumentData } from "firebase-admin/firestore";
import { adminEmails, getAdmin } from "./admin-auth";
import { COACHING, type Product } from "./catalog";
import { adminDb } from "./firebase-admin";
import { COACHING_STATUSES, istDay, LEAD_STATUSES, type AdminOrder, type Coaching, type CoachingStatus, type Customer, type LeadStatus, type Note, type OrderItem } from "./admin-shared";

// Server only. Reads with the Admin SDK, which bypasses firestore.rules, so loadAdminData() checks the
// admin session first. Collections: orders (app/api/orders), users (profiles), customers (CRM records).

export const HIDE_TEST_COOKIE = "vacaycious_admin_hide_test";
const DAY_MS = 86_400_000;

function text(value: unknown, max: number) {
  return typeof value === "string" ? value.slice(0, max) : "";
}

function millis(value: unknown): number | null {
  if (typeof value === "number") return value;
  const timestamp = value as { toMillis?: () => number } | null;
  return timestamp && typeof timestamp.toMillis === "function" ? timestamp.toMillis() : null;
}

/** URL- and document-id-safe key for a contact, from their email. */
export function customerKey(email: string) {
  return Buffer.from(email.trim().toLowerCase()).toString("base64url");
}

export function emailFromKey(key: string): string | null {
  if (!/^[A-Za-z0-9_-]{4,400}$/.test(key)) return null;
  const email = Buffer.from(key, "base64url").toString("utf8");
  return email.includes("@") && customerKey(email) === key ? email : null;
}

export function isCoachingOrder(order: { items: { id: string }[] }) {
  return order.items.some((item) => item.id === COACHING.id);
}

function toCoaching(value: unknown): Coaching {
  const data = (value ?? {}) as DocumentData;
  const status = COACHING_STATUSES.find((option) => option === data.status) ?? "to-schedule";
  return { status, scheduledAt: millis(data.scheduledAt), meetingLink: text(data.meetingLink, 500) };
}

async function fetchOrders(): Promise<AdminOrder[]> {
  const snapshot = await adminDb().collection("orders").orderBy("createdAt", "desc").get();
  return snapshot.docs.map((doc) => {
    const data = doc.data();
    const items: OrderItem[] = Array.isArray(data.items) ? data.items.map((item: DocumentData) => ({ id: text(item?.id, 60), title: text(item?.title, 120), pricePaise: Number(item?.pricePaise) || 0 })) : [];
    const email = text(data.email, 254).toLowerCase();
    return { orderId: doc.id, email, name: text(data.name, 100), customerKey: customerKey(email), method: text(data.method, 20), test: data.test === true, items, totalPaise: Number(data.totalPaise) || 0, createdAt: millis(data.createdAt), coaching: isCoachingOrder({ items }) ? toCoaching(data.coaching) : null };
  });
}

type ProfileRow = { email: string; name: string; phone: string; homeCity: string; travelStyle: string; travellingWith: string; createdAt: number | null };

async function fetchProfiles(): Promise<ProfileRow[]> {
  const snapshot = await adminDb().collection("users").get();
  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return { email: text(data.email, 254).toLowerCase(), name: text(data.name, 100), phone: text(data.phone, 20), homeCity: text(data.homeCity, 80), travelStyle: text(data.travelStyle, 40), travellingWith: text(data.travellingWith, 40), createdAt: millis(data.createdAt) };
  });
}

type RecordRow = { email: string; name: string; phone: string; source: string; status: LeadStatus | null; tags: string[]; followUpOn: string; notes: Note[]; createdAt: number | null };

async function fetchRecords(): Promise<RecordRow[]> {
  const snapshot = await adminDb().collection("customers").get();
  return snapshot.docs.map((doc) => {
    const data = doc.data();
    const notes: Note[] = Array.isArray(data.notes) ? data.notes.map((note: DocumentData) => ({ id: text(note?.id, 60), text: text(note?.text, 2000), at: Number(note?.at) || 0, by: text(note?.by, 254) })).filter((note: Note) => note.id && note.text) : [];
    return { email: text(data.email, 254).toLowerCase(), name: text(data.name, 100), phone: text(data.phone, 20), source: text(data.source, 30), status: LEAD_STATUSES.find((status) => status === data.status) ?? null, tags: Array.isArray(data.tags) ? data.tags.filter((tag: unknown) => typeof tag === "string").slice(0, 10) : [], followUpOn: text(data.followUpOn, 10), notes: notes.sort((a, b) => b.at - a.at), createdAt: millis(data.createdAt) };
  });
}

export function blankCustomer(email: string): Customer {
  return { key: customerKey(email), email, name: "", phone: "", homeCity: "", travelStyle: "", travellingWith: "", source: "", hasAccount: false, accountCreatedAt: null, addedAt: null, orderCount: 0, spentPaise: 0, firstOrderAt: null, lastOrderAt: null, lastActiveAt: null, products: [], segment: "lead", status: "new", tags: [], followUpOn: "", notes: [] };
}

/** One contact per email, merged from orders (newest first), account profiles and CRM records. */
function buildCustomers(orders: AdminOrder[], profiles: ProfileRow[], records: RecordRow[], staff: Set<string>): Customer[] {
  const contacts = new Map<string, Customer>();
  const contact = (email: string) => {
    let found = contacts.get(email);
    if (!found) { found = blankCustomer(email); contacts.set(email, found); }
    return found;
  };
  const coachingClients = new Set<string>();

  for (const order of orders) {
    if (!order.email) continue;
    const c = contact(order.email);
    c.orderCount += 1;
    c.spentPaise += order.totalPaise;
    if (!c.name) c.name = order.name;
    c.lastOrderAt ??= order.createdAt;
    c.firstOrderAt = order.createdAt ?? c.firstOrderAt;
    for (const item of order.items) if (!c.products.includes(item.title)) c.products.push(item.title);
    if (order.coaching) coachingClients.add(order.email);
  }
  for (const profile of profiles) {
    if (!profile.email) continue;
    const c = contact(profile.email);
    Object.assign(c, { hasAccount: true, accountCreatedAt: profile.createdAt, name: profile.name || c.name, phone: profile.phone, homeCity: profile.homeCity, travelStyle: profile.travelStyle, travellingWith: profile.travellingWith });
  }
  // CRM records last: what the admin typed wins over what was collected automatically.
  for (const record of records) {
    if (!record.email) continue;
    const c = contact(record.email);
    if (record.name) c.name = record.name;
    if (record.phone) c.phone = record.phone;
    Object.assign(c, { source: record.source, status: record.status ?? c.status, tags: record.tags, followUpOn: record.followUpOn, notes: record.notes, addedAt: record.createdAt });
  }

  for (const c of contacts.values()) {
    c.segment = coachingClients.has(c.email) ? "coaching" : c.orderCount >= 2 ? "repeat" : c.orderCount === 1 ? "customer" : "lead";
    c.lastActiveAt = Math.max(c.lastOrderAt ?? 0, c.accountCreatedAt ?? 0, c.addedAt ?? 0, c.notes[0]?.at ?? 0) || null;
    if (!c.source && (c.orderCount || c.hasAccount)) c.source = "Website";
  }
  // Admins get a profile when they sign in; they only count as contacts once they've bought something.
  return [...contacts.values()].filter((c) => c.orderCount > 0 || !staff.has(c.email)).sort((a, b) => (b.lastActiveAt ?? 0) - (a.lastActiveAt ?? 0));
}

export type AdminData = { orders: AdminOrder[]; customers: Customer[]; hideTest: boolean; testOrderCount: number; now: number };

/**
 * Everything the admin pages show, loaded once per request. Reading whole collections is fine for a
 * young store; move the totals into aggregate documents once orders run into the thousands.
 */
export const loadAdminData = cache(async (): Promise<AdminData> => {
  if (!(await getAdmin())) throw new Error("Admin sign-in required.");
  const [allOrders, profiles, records, cookieStore] = await Promise.all([fetchOrders(), fetchProfiles(), fetchRecords(), cookies()]);
  const hideTest = cookieStore.get(HIDE_TEST_COOKIE)?.value === "1";
  const orders = hideTest ? allOrders.filter((order) => !order.test) : allOrders;
  return { orders, customers: buildCustomers(orders, profiles, records, new Set(adminEmails())), hideTest, testOrderCount: allOrders.filter((order) => order.test).length, now: Date.now() };
});

export function followUpsDue(data: AdminData) {
  const today = istDay(data.now);
  return data.customers.filter((c) => c.followUpOn && c.followUpOn <= today && c.status !== "won" && c.status !== "lost").sort((a, b) => a.followUpOn.localeCompare(b.followUpOn));
}

export function coachingOrders(data: AdminData, status?: CoachingStatus) {
  return data.orders.filter((order) => order.coaching && (!status || order.coaching.status === status));
}

export const RANGES = { "7d": { days: 7, label: "7 days", short: "7d" }, "30d": { days: 30, label: "30 days", short: "30d" }, "90d": { days: 90, label: "90 days", short: "90d" }, "12m": { days: 365, label: "12 months", short: "12m" } } as const;
export type RangeKey = keyof typeof RANGES;

export function isRange(value: string): value is RangeKey {
  return Object.hasOwn(RANGES, value);
}

export type SeriesPoint = { key: string; label: string; revenuePaise: number; orders: number };
export type Kpi = { current: number; previous: number | null };

const dayLabel = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const monthLabel = new Intl.DateTimeFormat("en-IN", { month: "short", year: "2-digit", timeZone: "UTC" });

/** Buckets in IST: daily for 7 and 30 days, weekly for 90 days, monthly for 12 months. */
function buckets(range: RangeKey, now: number): { key: string; label: string; start: string }[] {
  const today = istDay(now);
  const day = (offset: number) => istDay(now - offset * DAY_MS);
  if (range === "12m") {
    const [year, month] = today.split("-").map(Number);
    return Array.from({ length: 12 }, (_, i) => {
      const date = new Date(Date.UTC(year, month - 1 - (11 - i), 1));
      const key = date.toISOString().slice(0, 7);
      return { key, label: monthLabel.format(date), start: `${key}-01` };
    });
  }
  if (range === "90d") {
    return Array.from({ length: 13 }, (_, i) => {
      const start = day(90 - i * 7 - 1);
      return { key: start, label: dayLabel.format(Date.parse(`${start}T00:00:00Z`)), start };
    });
  }
  const days = RANGES[range].days;
  return Array.from({ length: days }, (_, i) => {
    const key = day(days - 1 - i);
    return { key, label: dayLabel.format(Date.parse(`${key}T00:00:00Z`)), start: key };
  });
}

export function dashboardStats(data: AdminData, range: RangeKey) {
  const { now, orders } = data;
  const slots = buckets(range, now);
  // The period starts at IST midnight of the first bucket, so the chart and the totals always agree.
  const start = Date.parse(`${slots[0].start}T00:00:00+05:30`);
  const previousStart = start - (now - start);
  const between = (ms: number | null, from: number, to: number) => ms !== null && ms >= from && ms < to;
  const current = orders.filter((order) => between(order.createdAt, start, now + 1));
  const previous = orders.filter((order) => between(order.createdAt, previousStart, start));
  const revenue = (list: AdminOrder[]) => list.reduce((sum, order) => sum + order.totalPaise, 0);
  const buyers = (list: AdminOrder[]) => new Set(list.map((order) => order.email)).size;
  const accounts = (from: number, to: number) => data.customers.filter((c) => between(c.accountCreatedAt, from, to)).length;
  const coachingSold = (list: AdminOrder[]) => list.filter((order) => order.coaching).length;
  const average = (list: AdminOrder[]) => (list.length ? Math.round(revenue(list) / list.length) : 0);
  // The previous period only counts once the store has data that old, so a new store doesn't show "+100%".
  const hasHistory = orders.some((order) => order.createdAt !== null && order.createdAt < start);
  const kpi = (cur: number, prev: number): Kpi => ({ current: cur, previous: hasHistory ? prev : null });

  let guidesPaise = 0;
  let coachingPaise = 0;
  const products = new Map<string, { id: string; title: string; units: number; revenuePaise: number }>();
  for (const order of current) {
    for (const item of order.items) {
      if (item.id === COACHING.id) coachingPaise += item.pricePaise; else guidesPaise += item.pricePaise;
      const row = products.get(item.id) ?? { id: item.id, title: item.title, units: 0, revenuePaise: 0 };
      row.units += 1;
      row.revenuePaise += item.pricePaise;
      products.set(item.id, row);
    }
  }

  const series: SeriesPoint[] = slots.map((slot) => ({ key: slot.key, label: slot.label, revenuePaise: 0, orders: 0 }));
  for (const order of current) {
    if (order.createdAt === null) continue;
    const day = istDay(order.createdAt);
    const index = range === "12m" ? slots.findIndex((slot) => slot.key === day.slice(0, 7)) : slots.findLastIndex((slot) => slot.start <= day);
    if (index < 0) continue;
    series[index].revenuePaise += order.totalPaise;
    series[index].orders += 1;
  }

  const pipeline = Object.fromEntries(LEAD_STATUSES.map((status) => [status, 0])) as Record<LeadStatus, number>;
  for (const c of data.customers) pipeline[c.status] += 1;

  return {
    revenue: kpi(revenue(current), revenue(previous)),
    orders: kpi(current.length, previous.length),
    average: kpi(average(current), average(previous)),
    buyers: kpi(buyers(current), buyers(previous)),
    accounts: kpi(accounts(start, now + 1), accounts(previousStart, start)),
    coaching: kpi(coachingSold(current), coachingSold(previous)),
    guidesPaise, coachingPaise, series,
    topProducts: [...products.values()].sort((a, b) => b.revenuePaise - a.revenuePaise || b.units - a.units).slice(0, 6),
    toSchedule: coachingOrders(data, "to-schedule").reverse(),
    upcoming: coachingOrders(data, "scheduled").filter((order) => (order.coaching?.scheduledAt ?? 0) >= now - 2 * 60 * 60 * 1000).sort((a, b) => (a.coaching?.scheduledAt ?? 0) - (b.coaching?.scheduledAt ?? 0)).slice(0, 5),
    followUps: followUpsDue(data),
    pipeline,
    recent: orders.slice(0, 6),
  };
}

/** Units, revenue and last sale per catalog item, for the Guides page. */
export function productStats(data: AdminData, products: Product[]) {
  return products.map((product) => {
    let units = 0;
    let revenuePaise = 0;
    let lastSoldAt: number | null = null;
    for (const order of data.orders) {
      for (const item of order.items) {
        if (item.id !== product.id) continue;
        units += 1;
        revenuePaise += item.pricePaise;
        lastSoldAt ??= order.createdAt;
      }
    }
    return { product, units, revenuePaise, lastSoldAt };
  });
}
