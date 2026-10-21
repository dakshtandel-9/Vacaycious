"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

type Cart = { ids: string[]; ready: boolean; add: (id: string) => void; remove: (id: string) => void; clear: () => void };
const CartContext = createContext<Cart | null>(null);
const KEY = "vacaycious-cart-v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
        if (Array.isArray(saved)) setIds(saved.filter((value): value is string => typeof value === "string").slice(0, 12));
      } catch { /* Ignore unavailable storage. */ }
      setReady(true);
    });
    return () => { cancelled = true; };
  }, []);
  useEffect(() => { if (ready) { try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch { /* Ignore unavailable storage. */ } } }, [ids, ready]);
  const value = useMemo<Cart>(() => ({
    ids, ready,
    add: (id) => setIds((current) => current.includes(id) ? current : [...current, id].slice(0, 12)),
    remove: (id) => setIds((current) => current.filter((item) => item !== id)),
    clear: () => setIds([]),
  }), [ids, ready]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error("CartProvider missing");
  return cart;
}
