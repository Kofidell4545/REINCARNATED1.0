"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import type { StoreProduct } from "@/lib/catalog/store";
import { cart } from "@/lib/cart";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";

const LOW = 3;

export function ProductView({ product: p, initialColour, deliveryTimes }: { product: StoreProduct; initialColour?: string; deliveryTimes: { accra: string; other: string } }) {
  const onSale = p.compareAt != null;
  const requested = p.colours.find((c) => c.name === initialColour)?.name;
  const firstColour = requested ?? p.colours.find((c) => p.availableColours.includes(c.name))?.name ?? p.colours[0]?.name ?? "";
  const [colour, setColour] = useState(firstColour);
  const [size, setSize] = useState<string | null>(p.sizes.length === 0 ? "" : null);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const stockFor = (s: string, c: string) => p.variants.find((v) => v.size === s && v.colour === c)?.stock ?? 0;
  const variant = size != null ? p.variants.find((v) => v.size === size && v.colour === colour) : undefined;
  const available = variant?.stock ?? 0;

  // Photos tagged with the chosen colour first, then untagged ones
  const images = useMemo(() => {
    const tagged = p.images.filter((i) => i.colour === colour);
    const general = p.images.filter((i) => !i.colour);
    const list = tagged.length ? [...tagged, ...general] : p.images;
    return list.length ? list : [];
  }, [p.images, colour]);

  function addToBag() {
    setError(null);
    if (p.soldOut) return;
    if (size == null) return setError("Choose a size");
    if (!variant || available <= 0) return setError("This option is sold out");
    cart.add(
      {
        variantId: variant.id,
        productId: p.id,
        slug: p.slug,
        name: p.name,
        image: images[0]?.url ?? null,
        size: variant.size,
        colour: variant.colour,
        unitPrice: p.finalPrice,
        compareAt: p.compareAt,
        maxQty: available,
      },
      qty,
    );
    setQty(1);
  }

  return (
    <div className="grid lg:grid-cols-[minmax(0,1.25fr)_minmax(380px,1fr)]">
      {/* Gallery: swipe on mobile, stacked on desktop */}
      <div className="relative bg-bone">
        <ul className="flex snap-x snap-mandatory overflow-x-auto lg:block lg:overflow-visible" aria-label="Product photos">
          {(images.length ? images : [null]).map((img, i) => (
            <li key={img?.url ?? i} className="relative aspect-[4/5] w-full shrink-0 snap-center lg:aspect-[5/6]">
              {img ? (
                <Image
                  src={img.url}
                  alt={img.alt || p.name}
                  fill
                  priority={i === 0}
                  sizes="(min-width: 1024px) 55vw, 100vw"
                  quality={85}
                  className={/\.(webp|png)$/i.test(img.url) ? "object-contain p-[6%]" : "object-cover"}
                />
              ) : (
                <div className="absolute inset-0 grid place-items-center font-condensed text-4xl text-ink/15 uppercase">{p.name}</div>
              )}
            </li>
          ))}
        </ul>
        {images.length > 1 && (
          <span className="eyebrow absolute right-4 bottom-4 bg-paper px-2 py-1 text-[0.6rem] lg:hidden">{images.length} photos · swipe</span>
        )}
      </div>

      {/* Buy box */}
      <div className="px-4 pt-8 pb-16 sm:px-8 lg:px-12 lg:pt-28">
        <div className="lg:sticky lg:top-24">
          <nav aria-label="Breadcrumb" className="eyebrow mb-6 flex flex-wrap gap-2 text-[0.6rem] text-stone">
            <Link href="/shop" className="hover:text-ink">
              Shop
            </Link>
            {p.categorySlug && (
              <>
                <span>/</span>
                <Link href={`/shop/${p.categorySlug}`} className="hover:text-ink">
                  {p.categoryName}
                </Link>
              </>
            )}
          </nav>

          <div className="mb-3 flex flex-wrap gap-1.5">
            {p.isNewArrival && <Pill>New</Pill>}
            {p.isLimited && <Pill>Limited edition</Pill>}
            {onSale && <Pill tone="red">{p.promoLabel ? `${p.promoLabel} · −${p.percentOff}%` : `Sale · −${p.percentOff}%`}</Pill>}
          </div>
          <h1 className="font-condensed text-5xl leading-[0.9] font-semibold uppercase sm:text-6xl">{p.name}</h1>
          <p className="mt-4 flex items-baseline gap-3 text-xl tabular-nums">
            <span className={onSale ? "text-accent" : undefined}>{formatMoney(p.finalPrice)}</span>
            {onSale && <span className="text-base text-stone line-through">{formatMoney(p.compareAt!)}</span>}
          </p>

          {/* Colour */}
          {p.colours.length > 0 && (
            <fieldset className="mt-10">
              <legend className="eyebrow mb-3 text-stone">
                Colour — <span className="text-ink">{colour}</span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {p.colours.map((c) => {
                  const out = !p.availableColours.includes(c.name);
                  return (
                    <button
                      key={c.name}
                      type="button"
                      aria-pressed={colour === c.name}
                      aria-label={`${c.name}${out ? " (sold out)" : ""}`}
                      title={c.name}
                      onClick={() => {
                        setColour(c.name);
                        setError(null);
                        if (size && stockFor(size, c.name) === 0) setSize(null);
                      }}
                      className={cn("relative grid size-11 place-items-center border transition-colors", colour === c.name ? "border-ink" : "border-transparent hover:border-ink/30")}
                    >
                      <span className="size-8 border border-ink/15" style={{ background: c.hex }} />
                      {out && <span className="absolute inset-0 m-auto h-px w-9 rotate-45 bg-ink/60" />}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {/* Size */}
          {p.sizes.length > 0 && (
            <fieldset className="mt-8">
              <legend className="eyebrow mb-3 flex w-full justify-between text-stone">
                <span>
                  Size {size && <span className="text-ink">— {size}</span>}
                </span>
              </legend>
              <div className="grid grid-cols-5 gap-2">
                {p.sizes.map((s) => {
                  const n = stockFor(s, colour);
                  const out = n <= 0 || p.soldOut;
                  return (
                    <button
                      key={s}
                      type="button"
                      disabled={out}
                      aria-pressed={size === s}
                      aria-label={`Size ${s}${out ? " (sold out)" : n <= LOW ? ` (only ${n} left)` : ""}`}
                      onClick={() => {
                        setSize(s);
                        setQty(1);
                        setError(null);
                      }}
                      className={cn(
                        "relative h-12 border text-sm transition-colors duration-200",
                        size === s ? "border-ink bg-ink text-paper" : "border-ink/20 hover:border-ink",
                        out && "cursor-not-allowed border-ink/10 text-ink/30 line-through hover:border-ink/10",
                      )}
                    >
                      {s}
                      {!out && n <= LOW && <span className="absolute top-1 right-1 size-1.5 rounded-full bg-amber-500" />}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {/* Stock message */}
          <p className="mt-4 min-h-5 text-sm" aria-live="polite">
            {p.soldOut ? (
              <span className="text-accent">Sold out — follow us for restocks.</span>
            ) : variant && available > 0 && available <= LOW ? (
              <span className="text-amber-700">Only {available} left in this size</span>
            ) : error ? (
              <span className="text-accent">{error}</span>
            ) : null}
          </p>

          {/* Quantity + add */}
          <div className="mt-4 flex gap-2">
            <div className="inline-flex h-14 items-center border border-ink/20">
              <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-full w-11 place-items-center hover:bg-bone">
                <Minus className="size-3.5" />
              </button>
              <span className="w-8 text-center tabular-nums">{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => Math.min(q + 1, Math.max(1, available || 10)))}
                className="grid h-full w-11 place-items-center hover:bg-bone"
              >
                <Plus className="size-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={addToBag}
              disabled={p.soldOut}
              className="eyebrow h-14 flex-1 bg-ink text-paper transition-colors duration-300 hover:bg-accent disabled:cursor-not-allowed disabled:bg-ink/30"
            >
              {p.soldOut ? "Sold out" : size == null ? "Select a size" : `Add to bag — ${formatMoney(p.finalPrice * qty)}`}
            </button>
          </div>

          {/* Details */}
          <div className="mt-10 border-t border-line">
            <Details title="Details" open>
              <p className="whitespace-pre-line">{p.description || "—"}</p>
            </Details>
            <Details title="Delivery">
              <p>
                Accra: {deliveryTimes.accra}. Other regions: {deliveryTimes.other}. Delivery cost is shown at checkout.{" "}
                <Link href="/delivery" className="underline">
                  Delivery info
                </Link>
              </p>
            </Details>
            <Details title="Returns & exchanges">
              <p>
                Wrong size? Exchanges are easy.{" "}
                <Link href="/returns" className="underline">
                  Read the policy
                </Link>
              </p>
            </Details>
          </div>
        </div>
      </div>
    </div>
  );
}

function Pill({ tone, children }: { tone?: "red"; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex h-6 items-center px-2 text-[0.6rem] font-semibold tracking-[0.16em] uppercase", tone === "red" ? "bg-accent text-paper" : "bg-ink text-paper")}>
      {children}
    </span>
  );
}

function Details({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group border-b border-line">
      <summary className="eyebrow flex cursor-pointer list-none items-center justify-between py-5">
        {title}
        <Plus className="size-3.5 transition-transform duration-300 group-open:rotate-45" strokeWidth={1.5} />
      </summary>
      <div className="pb-6 text-sm leading-relaxed text-ink/75">{children}</div>
    </details>
  );
}
