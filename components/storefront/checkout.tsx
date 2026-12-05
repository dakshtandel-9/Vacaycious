"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Building2, CheckCircle2, CreditCard, FlaskConical, LockKeyhole, Mail, ShieldCheck, Smartphone } from "lucide-react";
import { useAuth } from "../account/auth";
import { useCart } from "./cart";
import type { ProductView } from "./types";

type RazorpaySuccess = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type RazorpayOptions = { key: string; amount: number; currency: string; name: string; description: string; order_id: string; prefill: { name: string; email: string }; handler: (result: RazorpaySuccess) => void; modal: { ondismiss: () => void }; theme: { color: string } };
declare global { interface Window { Razorpay?: new (options: RazorpayOptions) => { open: () => void; on: (event: string, handler: (error: { error?: { description?: string } }) => void) => void } } }

// Dummy payments for testing until a Razorpay account is set up. Set to false to use Razorpay.
const DUMMY_PAYMENT = true;
const REDIRECT_SECONDS = 5;
type PayMethod = "upi" | "card" | "netbanking";
const PAY_METHODS: { id: PayMethod; label: string; detail: string; icon: typeof Smartphone }[] = [
  { id: "upi", label: "UPI", detail: "success@testupi", icon: Smartphone },
  { id: "card", label: "Card", detail: "4111 1111 1111 1111 · 12/30 · CVV 123", icon: CreditCard },
  { id: "netbanking", label: "Net banking", detail: "Test Bank of India", icon: Building2 },
];
type DummyOrder = { orderId: string; ids: string[]; method: PayMethod; total: number; saved: boolean };
const rupees = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN")}`;
const newTestOrderId = () => `TEST-${Date.now().toString(36).toUpperCase()}`;

let razorpayLoading: Promise<void> | null = null;
function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  if (!razorpayLoading) razorpayLoading = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => window.Razorpay ? resolve() : reject(new Error("Razorpay did not load"));
    script.onerror = () => reject(new Error("Razorpay could not load"));
    document.head.appendChild(script);
  }).catch((error) => { razorpayLoading = null; throw error; });
  return razorpayLoading;
}

export function CheckoutClient({ products, directId, initialName = "", initialEmail = "" }: { products: ProductView[]; directId: string; initialName?: string; initialEmail?: string }) {
  const router = useRouter();
  const cart = useCart();
  const auth = useAuth();
  // Typed values win; until then fall back to the link (upsell) and then the signed-in profile.
  const [nameInput, setName] = useState<string | null>(initialName || null);
  const name = nameInput ?? auth.profile?.name ?? "";
  const [emailInput, setEmail] = useState<string | null>(initialEmail || null);
  const email = emailInput ?? auth.user?.email ?? "";
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [paying, setPaying] = useState(false);
  const [method, setMethod] = useState<PayMethod>("upi");
  const [paid, setPaid] = useState<DummyOrder | null>(null);
  const [countdown, setCountdown] = useState(REDIRECT_SECONDS);
  const direct = products.find((product) => product.id === directId);
  const selected = direct ? [direct] : products.filter((product) => cart.ids.includes(product.id) && !product.coaching);
  const cartReady = direct || cart.ready;
  const total = selected.reduce((sum, item) => sum + item.pricePaise, 0);
  const coachingOnly = selected.length > 0 && selected.every((item) => item.coaching);
  const successUrl = paid ? `/payment-success?${new URLSearchParams({ order: paid.orderId, items: paid.ids.join(","), method: paid.method, name, email, ...(paid.saved ? { saved: "1" } : {}) })}` : "";

  useEffect(() => {
    if (!paid) return;
    if (countdown <= 0) { router.push(successUrl); return; }
    const timer = setTimeout(() => setCountdown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [paid, countdown, router, successUrl]);

  function submitDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected.length || busy) return;
    if (DUMMY_PAYMENT) { setMessage(""); setPaying(true); return; }
    void startPayment();
  }

  function completeDummyPayment() {
    if (busy) return;
    setBusy(true);
    const orderId = newTestOrderId();
    const ids = selected.map((item) => item.id);
    // Saved against the email, signed in or not, so it shows up in that email's account later.
    const save = fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId, productIds: ids, method, name, email }) }).then((response) => response.ok, () => false);
    void Promise.all([save, new Promise((resolve) => setTimeout(resolve, 1500))]).then(([saved]) => {
      if (!saved) console.error("The order was not saved to the account.");
      setPaid({ orderId, ids, method, total, saved });
      if (!direct) cart.clear();
      window.scrollTo({ top: 0 });
    });
  }

  async function startPayment() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/checkout/order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productIds: selected.map((item) => item.id), name, email }) });
      const order = await response.json().catch(() => ({})) as { error?: string; localOrderId?: string; razorpayOrderId?: string; keyId?: string; amountPaise?: number; currency?: string };
      if (!response.ok || !order.localOrderId || !order.razorpayOrderId || !order.keyId || !order.amountPaise) throw new Error(order.error || "Checkout could not start.");
      await loadRazorpay();
      if (!window.Razorpay) throw new Error("Razorpay could not load.");
      const checkout = new window.Razorpay({
        key: order.keyId, amount: order.amountPaise, currency: "INR", name: "Vacaycious", description: `${selected.length} digital ${selected.length === 1 ? "guide" : "guides"}`,
        order_id: order.razorpayOrderId, prefill: { name, email }, theme: { color: "#3f2a44" },
        modal: { ondismiss: () => { setBusy(false); setMessage("Checkout closed. Your guides are still here when you’re ready."); } },
        handler: async (result) => {
          try {
            const verifiedResponse = await fetch("/api/checkout/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ localOrderId: order.localOrderId, ...result }) });
            const verified = await verifiedResponse.json().catch(() => ({})) as { error?: string; orderId?: string; access?: string; emailSent?: boolean };
            if (!verifiedResponse.ok || !verified.orderId || !verified.access) throw new Error(verified.error || "Payment verification is still processing. Your email will arrive after confirmation.");
            if (!direct) cart.clear();
            router.push(`/order/${encodeURIComponent(verified.orderId)}?access=${encodeURIComponent(verified.access)}`);
          } catch (error) { setMessage(error instanceof Error ? error.message : "Payment verification needs another moment. Please check your email."); setBusy(false); }
        },
      });
      checkout.on("payment.failed", (error) => { setBusy(false); setMessage(error.error?.description || "Payment failed. Please try again."); });
      checkout.open();
    } catch (error) { setBusy(false); setMessage(error instanceof Error ? error.message : "Checkout is unavailable right now."); }
  }

  if (paid) return <main className="wrap utility-page checkout-page"><div className="redirect-card" role="status"><div className="success-mark"><CheckCircle2 size={36} /></div><p className="eyebrow">Payment successful</p><h1>Thank you{name ? `, ${name.split(" ")[0]}` : ""}.</h1><p className="utility-lead">Order #{paid.orderId} · {rupees(paid.total)} paid by {PAY_METHODS.find((option) => option.id === paid.method)?.label}.</p><p className="redirect-count">Redirecting in <strong>{countdown}</strong> {countdown === 1 ? "second" : "seconds"}…</p><div className="redirect-bar"><span style={{ animationDuration: `${REDIRECT_SECONDS}s` }} /></div><Link href={successUrl} className="under-link">Continue now <ArrowRight size={16} /></Link></div></main>;

  const payForm = <div className="checkout-form"><h2>Choose a payment method</h2><p>Paying as {name} · {email} <button type="button" className="text-button" disabled={busy} onClick={() => setPaying(false)}>Edit</button></p><div className="checkout-assurance"><FlaskConical size={19} /><span>Test mode: this is a dummy payment. No money is charged and no payment details are sent anywhere.</span></div><div className="pay-methods" role="radiogroup" aria-label="Payment method">{PAY_METHODS.map(({ id, label, detail, icon: Icon }) => <label key={id} className={`pay-method${method === id ? " selected" : ""}`}><input type="radio" name="pay-method" value={id} checked={method === id} disabled={busy} onChange={() => setMethod(id)} /><Icon size={20} /><span>{label}<small>{detail}</small></span></label>)}</div><button type="button" className="pill-button" disabled={busy} onClick={completeDummyPayment}>{busy ? "Processing payment…" : `Pay ${rupees(total)}`} <ArrowRight size={18} /></button></div>;

  return <main className="wrap utility-page checkout-page"><Link href={direct?.coaching ? "/#consultations" : direct ? `/guides/${direct.slug}` : "/cart"} className="back-link"><ArrowLeft size={17} /> Back to {direct?.coaching ? "home" : direct ? "guide" : "cart"}</Link><p className="eyebrow">Secure checkout</p><h1>Make it yours.</h1><p className="utility-lead">{coachingOnly ? "We’ll email you to schedule your call after verified payment." : "Your PDF download will be ready after verified payment."}</p>
    {!cartReady ? <p className="empty-state">Loading your selection…</p> : selected.length ? <div className="checkout-layout">{paying ? payForm : <form onSubmit={submitDetails} className="checkout-form"><h2>Your details</h2><p>{coachingOnly ? "We’ll send your booking details to this email address." : "We’ll send your download links to this email address."}</p><label>Full name<input required minLength={2} maxLength={100} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" /></label><label>Email address<input required type="email" maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label><div className="checkout-assurance"><ShieldCheck size={19} /><span>{DUMMY_PAYMENT ? "Test mode: you’ll pick a dummy payment method next. No money is charged." : "Payment is handled securely by Razorpay. Download links are released only after we verify the payment."}</span></div>{message && <p className="form-message" role="alert">{message}</p>}<button type="submit" className="pill-button" disabled={busy}>{busy ? "Opening secure checkout…" : DUMMY_PAYMENT ? "Continue to payment" : `Pay ${rupees(total)}`} <ArrowRight size={18} /></button></form>}<aside className="order-summary"><h2>{coachingOnly ? "Your session" : "Your guides"}</h2>{selected.map((item) => <div className="checkout-item" key={item.id}><img src={item.image} alt="" /><span>{item.title}{item.sample && <small>Sample edition</small>}{item.coaching && <small>Private video call</small>}</span><strong>{rupees(item.pricePaise)}</strong></div>)}<div className="summary-total"><span>Total</span><strong>{rupees(total)}</strong></div><p className="summary-info"><Mail size={16} /> {coachingOnly ? "Scheduling by email after payment" : "Email delivery after payment"}</p><p className="summary-info"><LockKeyhole size={16} /> {coachingOnly ? "Secure one-time payment" : "Private PDF download"}</p></aside></div> : <div className="empty-cart"><h2>No guides selected yet.</h2><p>Choose a guide to continue to checkout.</p><Link href="/guides" className="pill-button">Explore guides <ArrowRight size={18} /></Link></div>}
  </main>;
}
