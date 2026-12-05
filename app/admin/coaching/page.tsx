import type { Metadata } from "next";
import { CoachingBoard, type SessionRow } from "../../../components/admin/coaching-board";
import { PageHead } from "../../../components/admin/ui";
import { getAdmin } from "../../../lib/admin-auth";
import { coachingOrders, loadAdminData } from "../../../lib/admin-data";
import { firstName, formatDate, formatDateTime, formatDay, formatTime, toIstInput, whatsappLink, type AdminOrder } from "../../../lib/admin-shared";
export const metadata: Metadata = { title: "Coaching" };

const DAY_MS = 86_400_000;

/** A ready-to-send email: asks for times while unscheduled, confirms the time and link once booked. */
function mailto(order: AdminOrder, name: string) {
  const hello = `Hi ${firstName(name) || "there"},`;
  const at = order.coaching?.status === "scheduled" ? order.coaching.scheduledAt : null;
  const subject = at ? "Your Vacaycious coaching call" : "Let’s schedule your Vacaycious coaching call";
  const body = at
    ? `${hello}\n\nYour 1:1 trip coaching call is booked for ${formatDateTime(at)} IST.${order.coaching?.meetingLink ? `\n\nJoin here: ${order.coaching.meetingLink}` : ""}\n\nYou can also find it in your Vacaycious account.\n\nSee you then,\nVacaycious`
    : `${hello}\n\nThank you for booking 1:1 trip coaching with Vacaycious. Reply with two or three times that suit you, and we’ll send you a calendar invite and the call link.\n\nWarmly,\nVacaycious`;
  return `mailto:${order.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export default async function AdminCoaching() {
  if (!(await getAdmin())) return null;
  const data = await loadAdminData();
  const byEmail = new Map(data.customers.map((c) => [c.email, c]));
  const orders = coachingOrders(data);
  const sessions: SessionRow[] = orders.map((order) => {
    const customer = byEmail.get(order.email);
    const name = customer?.name || order.name;
    const at = order.coaching?.scheduledAt ?? null;
    const waitingDays = order.createdAt === null ? 0 : Math.floor((data.now - order.createdAt) / DAY_MS);
    return {
      orderId: order.orderId, customerKey: order.customerKey, name, email: order.email, phone: customer?.phone ?? "", whatsapp: whatsappLink(customer?.phone ?? ""),
      boughtLabel: formatDate(order.createdAt), waitingLabel: waitingDays < 1 ? "Booked today" : `Waiting ${waitingDays} ${waitingDays === 1 ? "day" : "days"}`,
      status: order.coaching?.status ?? "to-schedule", dayLabel: at === null ? "" : formatDay(at), timeLabel: at === null ? "" : formatTime(at), scheduledInput: toIstInput(at),
      meetingLink: order.coaching?.meetingLink ?? "", test: order.test, mailto: mailto(order, name), sortAt: at ?? order.createdAt ?? 0,
    };
  });
  const waiting = sessions.filter((session) => session.status === "to-schedule").length;
  return <>
    <PageHead eyebrow="1:1 coaching" title="Coaching sessions" lead={waiting ? `${waiting} ${waiting === 1 ? "booking is" : "bookings are"} waiting for a time. Scheduled times and links appear in the customer’s account.` : "Every 1:1 coaching booking, from first email to finished call."} />
    <CoachingBoard sessions={sessions} />
  </>;
}
