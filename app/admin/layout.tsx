import type { Metadata } from "next";
import { AdminGate } from "../../components/admin/admin-gate";
import { AdminShell } from "../../components/admin/admin-shell";
import { adminSetupGaps, getAdmin } from "../../lib/admin-auth";
import { coachingOrders, followUpsDue, loadAdminData } from "../../lib/admin-data";
import "./admin.css";

export const metadata: Metadata = { title: { default: "Admin | Vacaycious", template: "%s · Admin | Vacaycious" }, robots: { index: false, follow: false } };

// Layouts don't re-run on client navigation, so each admin page also checks getAdmin() itself.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const gaps = adminSetupGaps();
  const admin = gaps.length ? null : await getAdmin();
  if (!admin) return <AdminGate gaps={gaps} />;
  const data = await loadAdminData();
  return <AdminShell email={admin.email} hideTest={data.hideTest} testOrderCount={data.testOrderCount} counts={{ coaching: coachingOrders(data, "to-schedule").length, followUps: followUpsDue(data).length }}>{children}</AdminShell>;
}
