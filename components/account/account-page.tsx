"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { sendEmailVerification, type User } from "firebase/auth";
import { ArrowRight, CalendarCheck, Check, Download, FileText, LogOut, MailWarning, PackageOpen, Video } from "lucide-react";
import { listOrders, refreshVerification, saveProfile, TRAVEL_STYLES, TRAVELLING_WITH, type AccountOrder, type Profile } from "../../lib/account";
import { useAuth } from "./auth";
import { SetupNotice } from "./setup-notice";

const METHOD_LABELS: Record<string, string> = { upi: "UPI", card: "Card", netbanking: "Net banking" };
const rupees = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN")}`;

function ProfileForm({ user, profile, onSaved }: { user: User; profile: Profile; onSaved: (profile: Profile) => void }) {
  const [draft, setDraft] = useState(profile);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<"" | "saved" | "error">("");
  const set = (field: keyof Profile) => (event: { target: { value: string } }) => { setDraft({ ...draft, [field]: event.target.value }); setStatus(""); };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try { onSaved(await saveProfile(user, draft)); setStatus("saved"); } catch (error) { console.error("Could not save the profile.", error); setStatus("error"); }
    setBusy(false);
  }

  return <form onSubmit={submit} className="checkout-form account-profile">
    <h2>Your profile</h2>
    <p>We use this to prepare your coaching calls and fill in checkout for you.</p>
    <div className="account-fields">
      <label>Full name<input required minLength={2} maxLength={100} autoComplete="name" value={draft.name} onChange={set("name")} /></label>
      <label>Email address<input type="email" value={draft.email} disabled title="Your sign-in email" /></label>
      <label>Phone (optional)<input type="tel" maxLength={20} autoComplete="tel" value={draft.phone} onChange={set("phone")} placeholder="+91" /></label>
      <label>Home city (optional)<input maxLength={80} autoComplete="address-level2" value={draft.homeCity} onChange={set("homeCity")} placeholder="Mumbai" /></label>
      <label>Travel pace<select value={draft.travelStyle} onChange={set("travelStyle")}><option value="">Choose one</option>{TRAVEL_STYLES.map((style) => <option key={style}>{style}</option>)}</select></label>
      <label>Usually travelling with<select value={draft.travellingWith} onChange={set("travellingWith")}><option value="">Choose one</option>{TRAVELLING_WITH.map((who) => <option key={who}>{who}</option>)}</select></label>
    </div>
    {status === "error" && <p className="form-message" role="alert">Couldn’t save your profile. Please try again.</p>}
    <div className="account-save"><button type="submit" className="pill-button" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button>{status === "saved" && <span role="status"><Check size={17} /> Saved</span>}</div>
  </form>;
}

const callTime = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" });

/** The coaching call as scheduled from the admin: time, join link, or what happens next. */
function CoachingStatus({ coaching }: { coaching: AccountOrder["coaching"] }) {
  if (coaching?.status === "scheduled" && coaching.scheduledAt) {
    const link = /^https?:\/\//.test(coaching.meetingLink) ? coaching.meetingLink : "";
    return <small className="account-call"><CalendarCheck size={14} /> {callTime.format(coaching.scheduledAt)} IST{link && <> · <a href={link} target="_blank" rel="noopener noreferrer">Join call</a></>}</small>;
  }
  if (coaching?.status === "completed") return <small>Session completed</small>;
  if (coaching?.status === "cancelled") return <small>Session cancelled. Reply to our email if this is unexpected.</small>;
  return <small>We’ll email you to schedule</small>;
}

function OrderList({ user }: { user: User }) {
  const [verified, setVerified] = useState(user.emailVerified);
  const [orders, setOrders] = useState<AccountOrder[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState("");
  const [checking, setChecking] = useState(false);

  // A verification link opened in another tab doesn't reach this session until the user is reloaded.
  useEffect(() => {
    if (verified) return;
    let cancelled = false;
    refreshVerification(user).then((ok) => { if (!cancelled && ok) setVerified(true); }, () => {});
    return () => { cancelled = true; };
  }, [user, verified]);

  useEffect(() => {
    if (!verified) return;
    let cancelled = false;
    listOrders(user).then((result) => { if (!cancelled) setOrders(result); }).catch((error) => { console.error("Could not load orders.", error); if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [user, verified]);

  async function checkAgain() {
    setChecking(true); setNotice("");
    try { if (await refreshVerification(user)) setVerified(true); else setNotice("Not verified yet. Open the link in the email we sent, then try again."); } catch { setNotice("Couldn’t check right now. Please try again."); }
    setChecking(false);
  }

  async function resend() {
    setChecking(true); setNotice("");
    try { await sendEmailVerification(user, { url: `${window.location.origin}/account` }); setNotice(`Sent. Check ${user.email} (and spam).`); } catch { setNotice("Couldn’t send just now. Wait a minute and try again."); }
    setChecking(false);
  }

  return <section className="receipt-card account-orders">
    <div className="receipt-heading"><h2>Your orders</h2>{orders && <span>{orders.length} {orders.length === 1 ? "order" : "orders"}</span>}</div>
    {!verified ? <div className="account-verify">
      <MailWarning size={24} />
      <div><strong>Confirm {user.email} to see your orders</strong><p>Orders are saved to the email used at checkout, so we need to check this email is yours. Open the link we emailed you.</p>
        <div className="account-verify-actions"><button type="button" className="outline-button" onClick={checkAgain} disabled={checking}>I’ve confirmed it</button><button type="button" className="text-button" onClick={resend} disabled={checking}>Resend email</button></div>
        {notice && <small role="status">{notice}</small>}</div>
    </div> : failed ? <p className="form-message" role="alert">Couldn’t load your orders right now.</p> : !orders ? <p className="empty-state">Loading your orders…</p> : !orders.length ? <div className="account-empty"><PackageOpen size={30} /><p>Guides bought with {user.email} will appear here, ready to download again, whether or not you were signed in.</p><Link href="/guides" className="under-link">Browse guides <ArrowRight size={16} /></Link></div> : orders.map((order) => {
      const invoiceUrl = `/invoice?${new URLSearchParams({ order: order.orderId, items: order.items.map((item) => item.id).join(","), method: order.method, name: order.name, email: order.email })}`;
      return <article className="account-order" key={order.orderId}>
        <header><div><strong>Order #{order.orderId}</strong><span>{order.createdAt ? order.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "Just now"} · {rupees(order.totalPaise)}{METHOD_LABELS[order.method] ? ` · ${METHOD_LABELS[order.method]}` : ""}{order.test ? " · Test payment" : ""}</span></div><a href={invoiceUrl} download className="outline-button receipt-invoice"><FileText size={16} /> Invoice</a></header>
        {order.items.map((item) => <div className="account-order-item" key={item.id}><span>{item.id.startsWith("coaching") ? <Video size={16} /> : <FileText size={16} />} {item.title}</span>{item.id.startsWith("coaching") ? <CoachingStatus coaching={order.coaching} /> : <a href={`/download/${item.id}`} download className="under-link"><Download size={15} /> Download PDF</a>}</div>)}
      </article>;
    })}
  </section>;
}

export function AccountClient() {
  const auth = useAuth();
  const router = useRouter();
  useEffect(() => { if (auth.configured && auth.ready && !auth.user) router.replace("/login?next=/account"); }, [auth.configured, auth.ready, auth.user, router]);

  if (!auth.configured) return <main className="wrap utility-page auth-page"><SetupNotice /></main>;
  if (!auth.ready || !auth.user) return <main className="wrap utility-page"><p className="empty-state">Loading your account…</p></main>;
  if (!auth.profile) return <main className="wrap utility-page"><p className="form-message" role="alert">Couldn’t load your profile. Check the Firestore setup, then refresh.</p></main>;

  const { user, profile } = auth;
  return <main className="wrap utility-page account-page">
    <div className="account-head"><div><p className="eyebrow">Your account</p><h1>Hi{profile.name ? `, ${profile.name.split(" ")[0]}` : ""}.</h1><p className="utility-lead">Everything bought with {user.email}, plus your travel details, in one place.</p></div><button type="button" className="outline-button" onClick={() => void auth.signOut()}><LogOut size={17} /> Sign out</button></div>
    <div className="account-layout">
      <OrderList user={user} />
      <ProfileForm key={user.uid} user={user} profile={profile} onSaved={auth.setProfile} />
    </div>
  </main>;
}
