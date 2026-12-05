import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarCheck, Check, CheckCircle2, Download, FileText, MailCheck, Video } from "lucide-react";
import { AccountNote } from "../../components/account/account-note";
import { COACHING, formatRupees, priceOf } from "../../lib/catalog";
import { listOrderable } from "../../lib/catalog-store";
export const metadata: Metadata = { title: "Payment done" };

const METHOD_LABELS: Record<string, string> = { upi: "UPI", card: "Card", netbanking: "Net banking" };

const coachingPoints = [
  "Your route, pace and stay areas, checked against your dates",
  "A budget sense-check before you pay for flights and hotels",
  "Straight answers to the questions the guide raised",
];

// Landing page for the dummy checkout. Replace with the verified order page once Razorpay is connected.
export default async function PaymentSuccessPage({ searchParams }: { searchParams: Promise<{ order?: string; items?: string; method?: string; name?: string; email?: string; saved?: string }> }) {
  const { order = "", items = "", method = "", name = "", email = "", saved = "" } = await searchParams;
  const ids = items.split(",");
  const purchased = (await listOrderable()).filter((product) => ids.includes(product.id));
  if (!order || !purchased.length) return <main className="wrap utility-page receipt-page"><p className="eyebrow">Payment</p><h1>No payment found.</h1><p className="utility-lead">Head back to the guides to start a new checkout.</p><Link href="/guides" className="pill-button">Explore guides <ArrowRight size={18} /></Link></main>;
  const total = purchased.reduce((sum, item) => sum + priceOf(item), 0);
  const guides = purchased.filter((item) => !item.coaching);
  const hasCoaching = guides.length < purchased.length;
  const invoiceUrl = `/invoice?${new URLSearchParams({ order, items, method, name, email })}`;
  const coachingUrl = `/checkout?${new URLSearchParams({ product: COACHING.id, name, email })}`;
  const destination = guides[0]?.title.split(" ")[0];
  const countLabel = hasCoaching ? `${purchased.length} ${purchased.length === 1 ? "item" : "items"}` : `${guides.length} ${guides.length === 1 ? "guide" : "guides"}`;

  return <main className="wrap utility-page receipt-page">
    <div className="success-mark"><CheckCircle2 size={36} /></div>
    <p className="eyebrow">Order confirmed</p>
    <h1>Payment done.</h1>
    <p className="utility-lead">{name ? `Thank you, ${name}. ` : ""}{guides.length ? `Your ${guides.length === 1 ? "guide is" : "guides are"} ready to download below.` : "Your coaching session is booked. We’ll be in touch to pick a time."}</p>

    <div className="receipt-card">
      <div className="receipt-heading"><h2>Your order</h2><span>{countLabel}</span></div>
      {purchased.map((item) => <div className="receipt-item" key={item.id}>
        {item.coaching ? <span className="receipt-thumb coaching-thumb"><Video size={22} /></span> : <img className="receipt-thumb" src={item.image} alt="" />}
        <div className="receipt-info"><strong>{item.title}</strong><span>{item.coaching ? "We’ll email you to schedule your call" : item.sample ? "Digital PDF · Sample edition" : "Digital PDF"}</span></div>
        <strong className="receipt-price">{formatRupees(priceOf(item))}</strong>
        {!item.coaching && <a href={`/download/${item.id}`} download className="pill-button receipt-download"><Download size={16} /> Download PDF</a>}
      </div>)}
      <div className="receipt-total"><span>Total paid</span><strong>{formatRupees(total)}</strong></div>
      <div className="receipt-footer">
        {email ? <p className="receipt-email"><MailCheck size={18} /> We’ll also email your {guides.length ? "download links" : "booking details"} and invoice to {email}.</p> : <span />}
        <a href={invoiceUrl} download className="outline-button receipt-invoice"><FileText size={16} /> Download invoice</a>
      </div>
    </div>
    <p className="receipt-note">Order #{order} · Paid {formatRupees(total)}{METHOD_LABELS[method] ? ` via ${METHOD_LABELS[method]}` : ""} · Test payment</p>
    {saved === "1" && email && <AccountNote email={email} />}

    {!hasCoaching && <section className="coaching-upsell" aria-labelledby="coaching-title">
      <div className="coaching-copy">
        <p className="eyebrow">Add 1:1 trip coaching</p>
        <h2 id="coaching-title">Talk your {destination ? `${destination} ` : ""}trip through, one to one.</h2>
        <p>The guide helps you decide. A coaching call helps you decide for <em>your</em> trip: your dates, your budget and the people you’re travelling with.</p>
        <ul>{coachingPoints.map((point) => <li key={point}><Check size={17} /> {point}</li>)}</ul>
      </div>
      <div className="coaching-offer">
        <span className="coaching-badge"><Video size={15} /> Private video call</span>
        <strong className="coaching-price">{formatRupees(priceOf(COACHING))}</strong>
        <span className="coaching-terms">One session · one-time payment</span>
        <Link href={coachingUrl} className="white-button">Book my session <ArrowRight size={18} /></Link>
        <small><CalendarCheck size={15} /> Pick a time after booking</small>
      </div>
    </section>}

    <div className="receipt-actions"><Link href="/" className="pill-button">Return to Vacaycious <ArrowRight size={18} /></Link><Link href="/guides" className="under-link">Explore more guides →</Link></div>
  </main>;
}
