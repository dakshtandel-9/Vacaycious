"use client";

import { formatRupees } from "../../lib/catalog";
import Link from "next/link";
import { ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "./cart";
import type { ProductView } from "./types";

export function CartPageClient({ products }: { products: ProductView[] }) {
  const cart = useCart();
  const chosen = products.filter((product) => cart.ids.includes(product.id));
  return <main className="wrap utility-page cart-page"><p className="eyebrow">Your selection</p><h1>Your cart.</h1><p className="utility-lead">Good journeys start with a little preparation.</p>
    {!cart.ready ? <p className="empty-state">Loading your cart…</p> : chosen.length ? <div className="cart-layout"><div className="cart-lines">{chosen.map((product) => <article className="cart-line" key={product.id}><Link href={`/guides/${product.slug}`}><img src={product.image} alt="" /></Link><div><Link href={`/guides/${product.slug}`} className="cart-title">{product.title}</Link><p>{product.subtitle}</p><span>Digital PDF {product.sample ? "· Sample edition" : ""}</span></div><strong>{formatRupees(product.pricePaise)}</strong><button type="button" onClick={() => cart.remove(product.id)} aria-label={`Remove ${product.title}`}><Trash2 size={18} /></button></article>)}</div><aside className="order-summary"><h2>Order summary</h2><div><span>{chosen.length} {chosen.length === 1 ? "guide" : "guides"}</span><strong>{formatRupees(chosen.reduce((sum, product) => sum + product.pricePaise, 0))}</strong></div><div><span>Delivery</span><strong>Email + download</strong></div><div className="summary-total"><span>Total</span><strong>{formatRupees(chosen.reduce((sum, product) => sum + product.pricePaise, 0))}</strong></div><Link href="/checkout" className="pill-button">Continue to checkout <ArrowRight size={18} /></Link><p>Secure checkout through Razorpay.</p></aside></div> : <div className="empty-cart"><ShoppingBag size={42} /><h2>Your cart is waiting for a destination.</h2><p>Explore the collection and add a guide you’d like to keep close.</p><Link href="/guides" className="pill-button">Browse guides <ArrowRight size={18} /></Link></div>}
  </main>;
}
