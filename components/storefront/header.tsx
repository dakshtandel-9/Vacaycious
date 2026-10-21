"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Menu, Search, ShoppingCart, UserRound, X } from "lucide-react";
import { useCart } from "./cart";

export function StoreHeader() {
  const cart = useCart();
  const home = usePathname() === "/";
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  return <header className="site-header"><div className="wrap header-inner">
    <Link href="/" className="site-logo" aria-label="Vacaycious home"><img src="/assets/vacaycious-logo.svg" alt="Vacaycious" /></Link>
    <nav className={open ? "main-nav open" : "main-nav"} aria-label="Main navigation">
      <Link href="/guides" onClick={() => setOpen(false)}>Guides</Link>
      <Link href="/#consultations" onClick={() => setOpen(false)}>Consultations</Link>
      <Link href="/#packages" onClick={() => setOpen(false)}>Travel Packages</Link>
      <Link href="/#about" onClick={() => setOpen(false)}>About</Link>
    </nav>
    <div className="header-tools">
      {home ? <Link href="/#consultations" className="header-plan">Plan with us <ArrowRight size={15} /></Link> : <form className="search-box" action="/guides" onSubmit={() => setOpen(false)}><Search size={17} aria-hidden="true" /><input name="q" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search destinations..." aria-label="Search destinations" /></form>}
      <Link href="/cart" className="icon-button cart-icon" aria-label={`Cart, ${cart.ids.length} items`}><ShoppingCart size={22} /><span className="cart-count">{cart.ids.length}</span></Link>
      {!home && <Link href="/admin" className="icon-button admin-icon" aria-label="Admin"><UserRound size={21} /></Link>}
      <button className="icon-button mobile-menu" type="button" onClick={() => setOpen(!open)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}>{open ? <X size={24} /> : <Menu size={24} />}</button>
    </div>
  </div></header>;
}
