"use client";

import Link from "next/link";
import { BagLine } from "@/components/store/bag-drawer";
import { buttonClasses } from "@/components/ui/button";
import { cartCount, cartSubtotal, useCart } from "@/lib/cart";
import { formatMoney } from "@/lib/money";

export function BagPageContent() {
  const items = useCart();
  if (items.length === 0) {
    return (
      <div className="grid place-items-center border border-dashed border-ink/20 px-6 py-24 text-center">
        <p className="display text-5xl">Your bag is empty.</p>
        <p className="mt-3 text-sm text-stone">Every rebirth starts somewhere.</p>
        <Link href="/shop" className={buttonClasses("solid", "lg", "mt-8")}>
          Shop the collection
        </Link>
      </div>
    );
  }
  const subtotal = cartSubtotal(items);
  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_380px]">
      <ul className="divide-y divide-line border-y border-line">
        {items.map((i) => (
          <BagLine key={i.variantId} item={i} large />
        ))}
      </ul>
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="border border-line bg-white/40 p-6">
          <div className="flex items-baseline justify-between">
            <span className="eyebrow">Subtotal · {cartCount(items)}</span>
            <span className="font-condensed text-3xl font-semibold tabular-nums">{formatMoney(subtotal)}</span>
          </div>
          <p className="mt-2 text-xs text-stone">Delivery is confirmed at checkout.</p>
          <Link href="/checkout" className={buttonClasses("solid", "lg", "mt-6 w-full")}>
            Checkout
          </Link>
          <Link href="/shop" className="eyebrow link-sharp mt-5 block text-center">
            Continue shopping
          </Link>
        </div>
      </aside>
    </div>
  );
}
