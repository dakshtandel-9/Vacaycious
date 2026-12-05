// Types, labels and formatters shared by the admin's server code and its client components.
// Keep server-only imports out of this file.

export const TIME_ZONE = "Asia/Kolkata";
// India has no daylight saving, so IST is always UTC+5:30.
const IST_OFFSET_MS = 330 * 60_000;

export type CoachingStatus = "to-schedule" | "scheduled" | "completed" | "cancelled";
export const COACHING_STATUSES: CoachingStatus[] = ["to-schedule", "scheduled", "completed", "cancelled"];
export const COACHING_LABELS: Record<CoachingStatus, string> = { "to-schedule": "To schedule", scheduled: "Scheduled", completed: "Completed", cancelled: "Cancelled" };
export const COACHING_TONES: Record<CoachingStatus, string> = { "to-schedule": "warn", scheduled: "info", completed: "good", cancelled: "neutral" };

/** Where a contact is in the sales conversation, set by the admin. */
export type LeadStatus = "new" | "contacted" | "proposal" | "won" | "lost";
export const LEAD_STATUSES: LeadStatus[] = ["new", "contacted", "proposal", "won", "lost"];
export const LEAD_LABELS: Record<LeadStatus, string> = { new: "New", contacted: "Contacted", proposal: "Proposal sent", won: "Won", lost: "Lost" };
export const LEAD_TONES: Record<LeadStatus, string> = { new: "accent", contacted: "info", proposal: "warn", won: "good", lost: "neutral" };

export const LEAD_SOURCES = ["Website", "Instagram", "WhatsApp", "Referral", "Event", "Other"];

/** What a contact has bought so far, derived from their orders. */
export type Segment = "lead" | "customer" | "repeat" | "coaching";
export const SEGMENT_LABELS: Record<Segment, string> = { lead: "Lead", customer: "Customer", repeat: "Repeat buyer", coaching: "Coaching client" };

export const METHOD_LABELS: Record<string, string> = { upi: "UPI", card: "Card", netbanking: "Net banking" };

export type OrderItem = { id: string; title: string; pricePaise: number };
export type Coaching = { status: CoachingStatus; scheduledAt: number | null; meetingLink: string };
export type AdminOrder = { orderId: string; email: string; name: string; customerKey: string; method: string; test: boolean; items: OrderItem[]; totalPaise: number; createdAt: number | null; coaching: Coaching | null };
export type Note = { id: string; text: string; at: number; by: string };
export type Customer = {
  key: string; email: string; name: string; phone: string; homeCity: string; travelStyle: string; travellingWith: string; source: string;
  hasAccount: boolean; accountCreatedAt: number | null; addedAt: number | null;
  orderCount: number; spentPaise: number; firstOrderAt: number | null; lastOrderAt: number | null; lastActiveAt: number | null;
  products: string[]; segment: Segment; status: LeadStatus; tags: string[]; followUpOn: string; notes: Note[];
};

export function rupees(paise: number) {
  return `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;
}

/** Axis-friendly amounts in Indian units: ₹950, ₹1.5K, ₹2.4L, ₹1.1Cr. */
export function compactRupees(paise: number) {
  const value = paise / 100;
  const short = (n: number) => n.toFixed(1).replace(/\.0$/, "");
  if (value >= 1e7) return `₹${short(value / 1e7)}Cr`;
  if (value >= 1e5) return `₹${short(value / 1e5)}L`;
  if (value >= 1e3) return `₹${short(value / 1e3)}K`;
  return `₹${Math.round(value)}`;
}

const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: TIME_ZONE });
const dateTimeFormat = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: TIME_ZONE });

export function formatDate(ms: number | null) {
  return ms === null ? "—" : dateFormat.format(ms);
}

export function formatDateTime(ms: number | null) {
  return ms === null ? "—" : dateTimeFormat.format(ms);
}

/** "YYYY-MM-DD" for the IST calendar day containing `ms`. */
export function istDay(ms: number) {
  return new Date(ms + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/** A datetime-local value ("YYYY-MM-DDTHH:mm") in IST, whatever the browser's time zone. */
export function toIstInput(ms: number | null) {
  return ms === null ? "" : new Date(ms + IST_OFFSET_MS).toISOString().slice(0, 16);
}

export function fromIstInput(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const ms = Date.parse(`${value}:00+05:30`);
  return Number.isNaN(ms) ? null : ms;
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || "";
}

export function initials(name: string, email: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0]?.slice(0, 2)) || email.slice(0, 2)).toUpperCase();
}

/** wa.me link for an Indian or international number; 10-digit numbers are assumed to be +91. */
export function whatsappLink(phone: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 10) digits = `91${digits}`;
  return digits.length >= 11 && digits.length <= 15 ? `https://wa.me/${digits}` : null;
}

const dayFormat = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: TIME_ZONE });
const timeFormat = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: TIME_ZONE });

export function formatDay(ms: number) {
  return dayFormat.format(ms);
}

export function formatTime(ms: number) {
  return timeFormat.format(ms);
}
