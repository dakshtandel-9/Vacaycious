import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BellRing, CalendarClock, ReceiptText, Video } from "lucide-react";
import { RevenueChart } from "../../components/admin/revenue-chart";
import { Badge, Delta, EmptyState, PageHead, TestBadge } from "../../components/admin/ui";
import { getAdmin } from "../../lib/admin-auth";
import { dashboardStats, isRange, loadAdminData, RANGES, type RangeKey } from "../../lib/admin-data";
import { formatDate, formatDateTime, LEAD_LABELS, LEAD_STATUSES, LEAD_TONES, rupees, TIME_ZONE } from "../../lib/admin-shared";
export const metadata: Metadata = { title: "Dashboard" };

const todayFormat = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: TIME_ZONE });

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  if (!(await getAdmin())) return null;
  const { range: requested = "" } = await searchParams;
  const range: RangeKey = isRange(requested) ? requested : "30d";
  const data = await loadAdminData();
  const stats = dashboardStats(data, range);
  const period = RANGES[range].label;
  const short = RANGES[range].short;
  const pipelineTotal = LEAD_STATUSES.reduce((sum, status) => sum + stats.pipeline[status], 0);

  return <>
    <PageHead eyebrow={todayFormat.format(data.now)} title="Dashboard" lead={data.hideTest ? "Showing live orders only." : data.testOrderCount ? `Including ${data.testOrderCount} test ${data.testOrderCount === 1 ? "order" : "orders"}. Hide them from the sidebar.` : undefined}>
      <nav className="adm-segmented" aria-label="Date range">{(Object.keys(RANGES) as RangeKey[]).map((key) => <Link key={key} href={key === "30d" ? "/admin" : `/admin?range=${key}`} className={key === range ? "active" : undefined} aria-current={key === range ? "true" : undefined}>{key === "12m" ? "12m" : key}</Link>)}</nav>
    </PageHead>

    <section className="adm-kpis" aria-label={`Totals for the last ${period}`}>
      <div className="adm-kpi hero"><span>Revenue · last {period}</span><strong>{rupees(stats.revenue.current)}</strong><Delta {...stats.revenue} period={short} /></div>
      <div className="adm-kpi"><span>Orders</span><strong>{stats.orders.current.toLocaleString("en-IN")}</strong><Delta {...stats.orders} period={short} /></div>
      <div className="adm-kpi"><span>Average order</span><strong>{rupees(stats.average.current)}</strong><Delta {...stats.average} period={short} /></div>
      <div className="adm-kpi"><span>Buyers</span><strong>{stats.buyers.current.toLocaleString("en-IN")}</strong><Delta {...stats.buyers} period={short} /></div>
      <div className="adm-kpi"><span>New accounts</span><strong>{stats.accounts.current.toLocaleString("en-IN")}</strong><Delta {...stats.accounts} period={short} /></div>
      <div className="adm-kpi"><span>Coaching sold</span><strong>{stats.coaching.current.toLocaleString("en-IN")}</strong><Delta {...stats.coaching} period={short} /></div>
    </section>

    <div className="adm-dash">
      <div className="adm-stack">
        <section className="adm-card">
          <header className="adm-card-head"><div><h2>Revenue</h2><p className="adm-muted">Guides {rupees(stats.guidesPaise)} · Coaching {rupees(stats.coachingPaise)}</p></div></header>
          <RevenueChart points={stats.series} period={short} />
        </section>
        <div className="adm-split">
          <section className="adm-card">
            <header className="adm-card-head"><h2>Top sellers</h2><Link href="/admin/guides" className="adm-more">All guides <ArrowRight size={14} /></Link></header>
            {stats.topProducts.length ? <table className="adm-table compact">
              <thead><tr><th scope="col">Item</th><th scope="col" className="adm-num">Sold</th><th scope="col" className="adm-num">Revenue</th></tr></thead>
              <tbody>{stats.topProducts.map((product) => <tr key={product.id}><td>{product.title}</td><td className="adm-num">{product.units}</td><td className="adm-num">{rupees(product.revenuePaise)}</td></tr>)}</tbody>
            </table> : <p className="adm-muted">No sales in the last {period}.</p>}
          </section>
          <section className="adm-card">
            <header className="adm-card-head"><h2>Recent orders</h2><Link href="/admin/orders" className="adm-more">All orders <ArrowRight size={14} /></Link></header>
            {stats.recent.length ? <ul className="adm-list">{stats.recent.map((order) => <li key={order.orderId}>
              <Link href={`/admin/customers/${order.customerKey}`}><strong>{order.name || order.email}</strong><small>{order.items.map((item) => item.title).join(", ")}</small></Link>
              <span className="adm-list-end"><strong>{rupees(order.totalPaise)}</strong><small>{formatDate(order.createdAt)}{order.test ? " · " : ""}{order.test && <TestBadge />}</small></span>
            </li>)}</ul> : <EmptyState icon={<ReceiptText size={26} />} title="No orders yet." />}
          </section>
        </div>
      </div>

      <div className="adm-stack">
        <section className="adm-card attention">
          <header className="adm-card-head"><h2><Video size={17} aria-hidden="true" /> Coaching</h2><Link href="/admin/coaching" className="adm-more">Open board <ArrowRight size={14} /></Link></header>
          {stats.toSchedule.length > 0 && <p className="adm-callout warn"><CalendarClock size={16} aria-hidden="true" /> {stats.toSchedule.length} {stats.toSchedule.length === 1 ? "session needs" : "sessions need"} a time</p>}
          {stats.toSchedule.length || stats.upcoming.length ? <ul className="adm-list">
            {stats.toSchedule.slice(0, 4).map((order) => <li key={order.orderId}><Link href="/admin/coaching"><strong>{order.name || order.email}</strong><small>Booked {formatDate(order.createdAt)}</small></Link><Badge tone="warn">To schedule</Badge></li>)}
            {stats.upcoming.map((order) => <li key={order.orderId}><Link href="/admin/coaching"><strong>{order.name || order.email}</strong><small>{formatDateTime(order.coaching?.scheduledAt ?? null)} IST</small></Link><Badge tone="info">Scheduled</Badge></li>)}
          </ul> : <p className="adm-muted">No sessions waiting or coming up.</p>}
        </section>

        <section className="adm-card">
          <header className="adm-card-head"><h2><BellRing size={17} aria-hidden="true" /> Follow-ups due</h2><Link href="/admin/customers" className="adm-more">Customers <ArrowRight size={14} /></Link></header>
          {stats.followUps.length ? <ul className="adm-list">{stats.followUps.slice(0, 6).map((c) => <li key={c.key}><Link href={`/admin/customers/${c.key}`}><strong>{c.name || c.email}</strong><small>Due {formatDate(Date.parse(`${c.followUpOn}T00:00:00+05:30`))}</small></Link><Badge tone={LEAD_TONES[c.status]}>{LEAD_LABELS[c.status]}</Badge></li>)}</ul> : <p className="adm-muted">You’re all caught up. Set a follow-up date on any contact to see it here.</p>}
        </section>

        <section className="adm-card">
          <header className="adm-card-head"><h2>Pipeline</h2><span className="adm-muted">{pipelineTotal} contacts</span></header>
          <ul className="adm-pipeline">{LEAD_STATUSES.map((status) => <li key={status}><Link href="/admin/customers"><Badge tone={LEAD_TONES[status]}>{LEAD_LABELS[status]}</Badge><strong>{stats.pipeline[status]}</strong></Link></li>)}</ul>
        </section>
      </div>
    </div>
  </>;
}
