"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ArrowLeft, ArrowRight, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { useCart } from "./cart";
import type { ProductView } from "./types";

type RazorpaySuccess = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type RazorpayOptions = { key: string; amount: number; currency: string; name: string; description: string; order_id: string; prefill: { name: string; email: string }; handler: (result: RazorpaySuccess) => void; modal: { ondismiss: () => void }; theme: { color: string } };
declare global { interface Window { Razorpay?: new (options: RazorpayOptions) => { open: () => void; on: (event: string, handler: (error: { error?: { description?: string } }) => void) => void } } }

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

export function CheckoutClient({ products, directId }: { products: ProductView[]; directId: string }) {
  const router = useRouter();
  const cart = useCart();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const direct = products.find((product) => product.id === directId);
  const selected = direct ? [direct] : products.filter((product) => cart.ids.includes(product.id));
  const cartReady = direct || cart.ready;

  async function startPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected.length || busy) return;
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

  return <main className="wrap utility-page checkout-page"><Link href={direct ? `/guides/${direct.slug}` : "/cart"} className="back-link"><ArrowLeft size={17} /> Back to {direct ? "guide" : "cart"}</Link><p className="eyebrow">Secure checkout</p><h1>Make it yours.</h1><p className="utility-lead">Your PDF download will be ready after verified payment.</p>
    {!cartReady ? <p className="empty-state">Loading your selection…</p> : selected.length ? <div className="checkout-layout"><form onSubmit={startPayment} className="checkout-form"><h2>Your details</h2><p>We’ll send your download links to this email address.</p><label>Full name<input required minLength={2} maxLength={100} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" /></label><label>Email address<input required type="email" maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label><div className="checkout-assurance"><ShieldCheck size={19} /><span>Payment is handled securely by Razorpay. Download links are released only after we verify the payment.</span></div>{message && <p className="form-message" role="alert">{message}</p>}<button type="submit" className="pill-button" disabled={busy}>{busy ? "Opening secure checkout…" : `Pay ₹${selected.length * 299}`} <ArrowRight size={18} /></button></form><aside className="order-summary"><h2>Your guides</h2>{selected.map((item) => <div className="checkout-item" key={item.id}><img src={item.image} alt="" /><span>{item.title}{item.sample && <small>Sample edition</small>}</span><strong>₹299</strong></div>)}<div className="summary-total"><span>Total</span><strong>₹{selected.length * 299}</strong></div><p className="summary-info"><Mail size={16} /> Email delivery after payment</p><p className="summary-info"><LockKeyhole size={16} /> Private PDF download</p></aside></div> : <div className="empty-cart"><h2>No guides selected yet.</h2><p>Choose a guide to continue to checkout.</p><Link href="/guides" className="pill-button">Explore guides <ArrowRight size={18} /></Link></div>}
  </main>;
}
