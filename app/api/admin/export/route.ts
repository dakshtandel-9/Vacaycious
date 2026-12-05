import { getAdmin } from "../../../../lib/admin-auth";
import { loadAdminData } from "../../../../lib/admin-data";
import { COACHING_LABELS, istDay, LEAD_LABELS, METHOD_LABELS, SEGMENT_LABELS, toIstInput } from "../../../../lib/admin-shared";

// Spreadsheet-safe CSV: values that start like a formula are prefixed with ' so Excel and Sheets
// don't execute them (names and notes come from customers).
function cell(value: string | number) {
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const when = (ms: number | null) => (ms === null ? "" : toIstInput(ms).replace("T", " "));
const amount = (paise: number) => Math.round(paise / 100);

export async function GET(request: Request) {
  if (!(await getAdmin())) return new Response("Admin sign-in required.", { status: 401 });
  const type = new URL(request.url).searchParams.get("type");
  if (type !== "orders" && type !== "customers") return new Response("Unknown export.", { status: 400 });
  const data = await loadAdminData();

  const rows: (string | number)[][] = type === "orders"
    ? [["Order ID", "Date (IST)", "Name", "Email", "Items", "Total (INR)", "Payment", "Test order", "Coaching status", "Coaching call (IST)"],
      ...data.orders.map((order) => [order.orderId, when(order.createdAt), order.name, order.email, order.items.map((item) => item.title).join("; "), amount(order.totalPaise), METHOD_LABELS[order.method] ?? order.method, order.test ? "yes" : "no", order.coaching ? COACHING_LABELS[order.coaching.status] : "", when(order.coaching?.scheduledAt ?? null)])]
    : [["Name", "Email", "Phone", "Home city", "Segment", "Status", "Tags", "Orders", "Spent (INR)", "First order (IST)", "Last order (IST)", "Has account", "Source", "Next follow-up", "Notes"],
      ...data.customers.map((c) => [c.name, c.email, c.phone, c.homeCity, SEGMENT_LABELS[c.segment], LEAD_LABELS[c.status], c.tags.join("; "), c.orderCount, amount(c.spentPaise), when(c.firstOrderAt), when(c.lastOrderAt), c.hasAccount ? "yes" : "no", c.source, c.followUpOn, c.notes.length])];

  const csv = "﻿" + rows.map((row) => row.map(cell).join(",")).join("\r\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="vacaycious-${type}-${istDay(data.now)}.csv"`, "Cache-Control": "no-store" } });
}
