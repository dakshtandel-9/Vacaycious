"use client";

import { formatRupees } from "../../lib/catalog";
import Link from "next/link";
import { ArrowUpRight, ShoppingCart } from "lucide-react";
import { useCart } from "./cart";
import type { ProductView } from "./types";

export function ProductCard({ product }: { product: ProductView }) {
  const cart = useCart();
  const added = cart.ids.includes(product.id);
  return <article className="product-card">
    <Link href={`/guides/${product.slug}`} className="product-image-link" aria-label={`View ${product.title}`}><img src={product.image} alt={product.title} loading="lazy" /><span className="image-arrow"><ArrowUpRight size={18} /></span></Link>
    <div className="product-card-body"><div className="product-card-title"><Link href={`/guides/${product.slug}`}>{product.title}</Link>{product.sample && <span className="sample-tag">Sample</span>}</div><p>{product.subtitle}</p><div className="product-card-bottom"><strong>{formatRupees(product.pricePaise)}</strong><button type="button" className={added ? "mini-cart added" : "mini-cart"} onClick={() => cart.add(product.id)} aria-label={added ? `${product.title} added to cart` : `Add ${product.title} to cart`} title={added ? "Added to cart" : "Add to cart"}><ShoppingCart size={18} /></button></div></div>
  </article>;
}
