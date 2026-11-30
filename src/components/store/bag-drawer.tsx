"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { Minus, Plus, X } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { cart, cartCount, cartSubtotal, closeBag, useBagOpen, useCart, type CartItem } from "@/lib/cart";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";

export function BagDrawer() {
  const open = useBagOpen();
  const items = useCart();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeBag();
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <div className={cn("fixed inset-0 z-[70]", open ? "pointer-events-auto" : "pointer-events-none")} aria-hidden={!open}>
      <div
        onClick={closeBag}
        className={cn("absolute inset-0 bg-ink/40 backdrop-blur-[2px] transition-opacity duration-500", open ? "opacity-100" : "opacity-0")}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Your bag"
        inert={!open}
        className={cn(
          "absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-paper text-ink transition-transform duration-500 ease-sharp",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        <header className="flex items-center justify-between border-b border-line px-5 py-5">
          <h2 className="font-condensed text-2xl font-semibold tracking-wide uppercase">
            Bag <span className="text-stone">({cartCount(items)})</span>
          </h2>
          <button type="button" onClick={closeBag} aria-label="Close bag" className="grid size-10 place-items-center hover:bg-bone">
            <X className="size-5" strokeWidth={1.25} />
          </button>
        </header>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-6 px-8 text-center">
            <p className="display text-5xl">Your bag is empty.</p>
            <p className="text-sm text-stone">Every rebirth starts somewhere.</p>
            <Link href="/shop" onClick={closeBag} className={buttonClasses("solid", "lg")}>
              Shop the collection
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
              {items.map((item) => (
                <BagLine key={item.variantId} item={item} onNavigate={closeBag} />
              ))}
            </ul>
            <footer className="border-t border-line px-5 py-5">
              <div className="mb-1 flex items-baseline justify-between">
                <span className="eyebrow">Subtotal</span>
                <span className="font-condensed text-2xl font-semibold tabular-nums">{formatMoney(cartSubtotal(items))}</span>
              </div>
              <p className="mb-5 text-xs text-stone">Delivery and discount codes are added at checkout.</p>
              <div className="grid gap-2">
                <Link href="/checkout" onClick={closeBag} className={buttonClasses("solid", "lg", "w-full")}>
                  Checkout
                </Link>
                <Link href="/bag" onClick={closeBag} className={buttonClasses("outline", "md", "w-full")}>
                  View bag
                </Link>
              </div>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}

export function BagLine({ item, onNavigate, large }: { item: CartItem; onNavigate?: () => void; large?: boolean }) {
  return (
    <li className="flex gap-4 py-5">
      <Link href={`/products/${item.slug}`} onClick={onNavigate} className={cn("relative shrink-0 bg-bone", large ? "h-40 w-32" : "h-28 w-22")}>
        {item.image && <Image src={item.image} alt="" fill sizes="128px" className="object-contain p-1" />}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex justify-between gap-3">
          <Link href={`/products/${item.slug}`} onClick={onNavigate} className="font-medium hover:underline">
            {item.name}
          </Link>
          <button type="button" aria-label={`Remove ${item.name}`} onClick={() => cart.remove(item.variantId)} className="text-stone hover:text-ink">
            <X className="size-4" strokeWidth={1.25} />
          </button>
        </div>
        <p className="mt-1 text-xs text-stone">{[item.colour, item.size && `Size ${item.size}`].filter(Boolean).join(" · ")}</p>
        <div className="mt-auto flex items-end justify-between pt-3">
          <div className="inline-flex h-9 items-center border border-ink/20">
            <button type="button" aria-label="Decrease quantity" onClick={() => cart.setQty(item.variantId, item.qty - 1)} className="grid h-full w-9 place-items-center hover:bg-bone">
              <Minus className="size-3" />
            </button>
            <span className="w-8 text-center text-sm tabular-nums" aria-live="polite">
              {item.qty}
            </span>
            <button
              type="button"
              aria-label="Increase quantity"
              disabled={item.qty >= item.maxQty}
              onClick={() => cart.setQty(item.variantId, item.qty + 1)}
              className="grid h-full w-9 place-items-center hover:bg-bone disabled:opacity-30"
            >
              <Plus className="size-3" />
            </button>
          </div>
          <div className="text-right">
            {item.compareAt && <span className="mr-2 text-xs text-stone line-through">{formatMoney(item.compareAt * item.qty)}</span>}
            <span className={cn("tabular-nums", item.compareAt && "text-accent")}>{formatMoney(item.unitPrice * item.qty)}</span>
          </div>
        </div>
        {item.qty >= item.maxQty && <p className="mt-2 text-xs text-stone">Only {item.maxQty} available</p>}
      </div>
    </li>
  );
}
