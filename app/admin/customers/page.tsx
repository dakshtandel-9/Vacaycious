import type { Metadata } from "next";
import { CustomersTable, type CustomerRow } from "../../../components/admin/customers-table";
import { PageHead } from "../../../components/admin/ui";
import { getAdmin } from "../../../lib/admin-auth";
import { loadAdminData } from "../../../lib/admin-data";
import { formatDate, istDay } from "../../../lib/admin-shared";
export const metadata: Metadata = { title: "Customers" };

export default async function AdminCustomers() {
  if (!(await getAdmin())) return null;
  const data = await loadAdminData();
  const today = istDay(data.now);
  const rows: CustomerRow[] = data.customers.map((c) => ({
    key: c.key, name: c.name, email: c.email, phone: c.phone, segment: c.segment, status: c.status, tags: c.tags, orderCount: c.orderCount, spentPaise: c.spentPaise,
    lastActiveLabel: formatDate(c.lastActiveAt), hasAccount: c.hasAccount,
    followUpDue: Boolean(c.followUpOn) && c.followUpOn <= today && c.status !== "won" && c.status !== "lost",
    followUpLabel: c.followUpOn ? formatDate(Date.parse(`${c.followUpOn}T00:00:00+05:30`)) : "",
  }));
  const buyers = data.customers.filter((c) => c.orderCount > 0).length;
  return <>
    <PageHead eyebrow="CRM" title="Customers" lead={`${data.customers.length} contacts · ${buyers} ${buyers === 1 ? "buyer" : "buyers"}. Everyone who bought, made an account, or was added by you.`} />
    <CustomersTable rows={rows} />
  </>;
}
