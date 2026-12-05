"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Menu, ShoppingCart, UserRound, X } from "lucide-react";
import { useAuth } from "../account/auth";
import { useCart } from "./cart";

export function StoreHeader() {
  const cart = useCart();
  const auth = useAuth();
  const initial = (auth.profile?.name || auth.user?.email || "").trim().charAt(0).toUpperCase();
  const [open, setOpen] = useState(false);
  return <header className="site-header"><div className="wrap header-inner">
    <Link href="/" className="site-logo" aria-label="Vacaycious home"><img src="/assets/vacaycious-logo.svg" alt="Vacaycious" /></Link>
    <nav className={open ? "main-nav open" : "main-nav"} aria-label="Main navigation">
      <Link href="/guides" onClick={() => setOpen(false)}>Guides</Link>
      <Link href="/#consultations" onClick={() => setOpen(false)}>Consultations</Link>
      <Link href="/#packages" onClick={() => setOpen(false)}>Travel Packages</Link>
      <Link href="/#about" onClick={() => setOpen(false)}>About</Link>
    </nav>
    <div className="header-tools">
      <Link href="/#consultations" className="header-plan">Plan with us <ArrowRight size={15} /></Link>
      <Link href="/cart" className="icon-button cart-icon" aria-label={`Cart, ${cart.ids.length} items`}><ShoppingCart size={22} /><span className="cart-count">{cart.ids.length}</span></Link>
      {auth.configured && <Link href={auth.user ? "/account" : "/login"} className="icon-button account-icon" aria-label={auth.user ? "Your account" : "Sign in"}>{auth.user && initial ? <span className="account-initial">{initial}</span> : <UserRound size={21} />}</Link>}
      <button className="icon-button mobile-menu" type="button" onClick={() => setOpen(!open)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}>{open ? <X size={24} /> : <Menu size={24} />}</button>
    </div>
  </div></header>;
}
