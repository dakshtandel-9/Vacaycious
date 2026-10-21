"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { ProductView } from "./types";
import { ProductCard } from "./product-card";

export function ProductGrid({ products, initialQuery = "" }: { products: ProductView[]; initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const visible = useMemo(() => products.filter((product) => `${product.title} ${product.subtitle} ${product.region}`.toLowerCase().includes(query.trim().toLowerCase())), [products, query]);
  return <><label className="catalog-search"><Search size={19} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a destination or guide" aria-label="Find a guide" /></label><div className="product-grid">{visible.map((product) => <ProductCard key={product.id} product={product} />)}</div>{visible.length === 0 && <p className="empty-state">No guides match that search. Try a different place.</p>}</>;
}
