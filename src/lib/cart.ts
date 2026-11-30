"use client";

import { useSyncExternalStore } from "react";

// Shopping bag, kept in the visitor's browser. Prices here are for display only:
// checkout re-reads prices and stock from the database.

export type CartItem = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  size: string;
  colour: string;
  unitPrice: number;
  compareAt: number | null;
  qty: number;
  maxQty: number;
};

const KEY = "rc-bag-v1";
const listeners = new Set<() => void>();
let cache: CartItem[] | null = null;
const EMPTY: CartItem[] = [];

function read(): CartItem[] {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(items: CartItem[]) {
  cache = items;
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    /* storage unavailable: keep in memory */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useCart() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export const cart = {
  add(item: Omit<CartItem, "qty">, qty = 1) {
    const items = read();
    const existing = items.find((i) => i.variantId === item.variantId);
    if (existing) {
      write(items.map((i) => (i.variantId === item.variantId ? { ...i, ...item, qty: Math.min(i.qty + qty, item.maxQty) } : i)));
    } else {
      write([...items, { ...item, qty: Math.min(qty, item.maxQty) }]);
    }
    openBag();
  },
  setQty(variantId: string, qty: number) {
    const items = read();
    write(qty <= 0 ? items.filter((i) => i.variantId !== variantId) : items.map((i) => (i.variantId === variantId ? { ...i, qty: Math.min(qty, i.maxQty) } : i)));
  },
  remove(variantId: string) {
    write(read().filter((i) => i.variantId !== variantId));
  },
  clear() {
    write([]);
  },
};

export const cartCount = (items: CartItem[]) => items.reduce((a, i) => a + i.qty, 0);
export const cartSubtotal = (items: CartItem[]) => items.reduce((a, i) => a + i.qty * i.unitPrice, 0);

/* Bag drawer open/close, shared across components */
const bagListeners = new Set<() => void>();
let bagOpen = false;
export function openBag() {
  bagOpen = true;
  bagListeners.forEach((l) => l());
}
export function closeBag() {
  bagOpen = false;
  bagListeners.forEach((l) => l());
}
export function useBagOpen() {
  return useSyncExternalStore(
    (l) => {
      bagListeners.add(l);
      return () => bagListeners.delete(l);
    },
    () => bagOpen,
    () => false,
  );
}
