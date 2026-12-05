"use client";

import Link from "next/link";
import { useEffect, useState, type RefObject } from "react";
import { ArrowRight, Check, ShoppingCart } from "lucide-react";
import { useCart } from "./cart";
import type { ProductView } from "./types";
import "./product-purchase-bar.css";

export function ProductPurchaseBar({ product, primaryActionRef, price, regularPrice, labels }: { product: ProductView; primaryActionRef: RefObject<HTMLDivElement | null>; price: string; regularPrice?: string; labels?: import("../../lib/guide-content").GuidePageContent["purchaseBar"] }) {
  const cart = useCart();
  const [pastPrimaryAction, setPastPrimaryAction] = useState(false);
  const added = cart.ids.includes(product.id);

  useEffect(() => {
    const target = primaryActionRef.current;
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => {
      setPastPrimaryAction(!entry.isIntersecting && entry.boundingClientRect.bottom < 0);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [primaryActionRef]);

  return <aside className="product-purchase-bar" data-desktop-visible={pastPrimaryAction} aria-label="Buy this guide">
    <div className="purchase-bar-product"><strong>{product.title}</strong><span>{labels?.text ?? "Digital PDF · Yours to keep"}</span></div>
    <div className="purchase-bar-price"><div><strong>{price}</strong>{regularPrice && <s>{regularPrice}</s>}</div><span>{labels?.priceNote ?? "One-time"}</span></div>
    <div className="purchase-bar-actions">
      {added ? <Link className="purchase-bar-cart" href="/cart"><Check size={17} aria-hidden="true" /><span>{labels?.viewCartButton ?? "View cart"}</span></Link> : <button className="purchase-bar-cart" type="button" onClick={() => cart.add(product.id)}><ShoppingCart size={17} aria-hidden="true" /><span>{labels?.cartButton ?? "Add to cart"}</span></button>}
      <Link className="purchase-bar-buy" href={`/checkout?product=${encodeURIComponent(product.id)}`}>{labels?.buyButton ?? "Buy now"} <ArrowRight size={17} aria-hidden="true" /></Link>
    </div>
    <span className="purchase-bar-status" role="status">{added ? `${product.title} is in your cart.` : ""}</span>
  </aside>;
}
