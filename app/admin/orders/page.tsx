import type { Metadata } from "next";
import { OrdersTable, type OrderRow } from "../../../components/admin/orders-table";
import { PageHead } from "../../../components/admin/ui";
import { getAdmin } from "../../../lib/admin-auth";
import { loadAdminData } from "../../../lib/admin-data";
import { formatDateTime, METHOD_LABELS, rupees } from "../../../lib/admin-shared";
export const metadata: Metadata = { title: "Orders" };

export default async function AdminOrders() {
  if (!(await getAdmin())) return null;
  const data = await loadAdminData();
  const rows: OrderRow[] = data.orders.map((order) => ({
    orderId: order.orderId, createdLabel: formatDateTime(order.createdAt), name: order.name, email: order.email, customerKey: order.customerKey,
    items: order.items.map((item) => ({ id: item.id, title: item.title })), totalPaise: order.totalPaise, methodLabel: METHOD_LABELS[order.method] ?? "Online", test: order.test, coaching: order.coaching?.status ?? null,
    invoiceUrl: `/invoice?${new URLSearchParams({ order: order.orderId, items: order.items.map((item) => item.id).join(","), method: order.method, name: order.name, email: order.email })}`,
  }));
  const total = data.orders.reduce((sum, order) => sum + order.totalPaise, 0);
  return <>
    <PageHead eyebrow="Sales" title="Orders" lead={`${data.orders.length} ${data.orders.length === 1 ? "order" : "orders"} · ${rupees(total)} all time`} />
    <OrdersTable rows={rows} />
  </>;
}
