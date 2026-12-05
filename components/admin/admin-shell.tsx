"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { BookOpenText, ExternalLink, LayoutDashboard, LogOut, Menu, ReceiptText, UsersRound, Video, X, PanelsTopLeft } from "lucide-react";
import { setHideTestOrders } from "../../app/admin/actions";
import { useAuth } from "../account/auth";

type Counts = { coaching: number; followUps: number };

export function AdminShell({ email, hideTest, testOrderCount, counts, children }: { email: string; hideTest: boolean; testOrderCount: number; counts: Counts; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const auth = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const nav = [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/orders", label: "Orders", icon: ReceiptText },
    { href: "/admin/customers", label: "Customers", icon: UsersRound, count: counts.followUps, countLabel: "follow-ups due" },
    { href: "/admin/coaching", label: "Coaching", icon: Video, count: counts.coaching, countLabel: "sessions to schedule" },
    { href: "/admin/guides", label: "Guides", icon: BookOpenText },
    { href: "/admin/content", label: "Shared page content", icon: PanelsTopLeft },
  ];

  async function signOut() {
    await fetch("/api/admin/session", { method: "DELETE" }).catch(() => undefined);
    await auth.signOut().catch(() => undefined);
    router.replace("/");
  }

  return <div className="adm">
    <aside className={menuOpen ? "adm-side open" : "adm-side"} aria-label="Admin">
      <div className="adm-brand">
        <Link href="/admin" onClick={() => setMenuOpen(false)}><img src="/assets/vacaycious-logo-light.svg" alt="Vacaycious" /></Link>
        <span>Admin</span>
        <button type="button" className="adm-side-close" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={20} /></button>
      </div>
      <nav className="adm-nav">
        {nav.map(({ href, label, icon: Icon, count, countLabel }) => {
          const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
          return <Link key={href} href={href} className={active ? "active" : undefined} aria-current={active ? "page" : undefined} onClick={() => setMenuOpen(false)}>
            <Icon size={18} aria-hidden="true" /> {label}
            {count ? <span className="adm-count" title={`${count} ${countLabel}`}>{count}<span className="adm-sr"> {countLabel}</span></span> : null}
          </Link>;
        })}
      </nav>
      <div className="adm-side-foot">
        <label className="adm-switch">
          <input type="checkbox" role="switch" checked={!hideTest} disabled={pending} onChange={(event) => { const show = event.target.checked; startTransition(async () => { await setHideTestOrders(!show); }); }} />
          <span className="adm-switch-track" aria-hidden="true" />
          <span>Include test orders <small>{testOrderCount}</small></span>
        </label>
        <Link href="/" className="adm-side-link"><ExternalLink size={16} aria-hidden="true" /> View store</Link>
        <button type="button" className="adm-side-link" onClick={signOut}><LogOut size={16} aria-hidden="true" /> Sign out</button>
        <p className="adm-side-user"><small>Signed in as</small>{email}</p>
      </div>
    </aside>
    {menuOpen && <button type="button" className="adm-scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}
    <div className="adm-main">
      <header className="adm-topbar">
        <button type="button" onClick={() => setMenuOpen(true)} aria-label="Open menu" aria-expanded={menuOpen}><Menu size={22} /></button>
        <Link href="/admin"><img src="/assets/vacaycious-logo.svg" alt="Vacaycious" /></Link>
        <span>Admin</span>
      </header>
      <main className="adm-content">{children}</main>
    </div>
  </div>;
}
