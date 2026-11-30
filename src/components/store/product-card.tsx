import Image from "next/image";
import Link from "next/link";
import type { StoreCard } from "@/lib/catalog/store";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";

const cardHref = (c: StoreCard) => `/products/${c.slug}${c.colour ? `?colour=${encodeURIComponent(c.colour)}` : ""}`;
const cardKey = (c: StoreCard) => `${c.id}:${c.colour ?? ""}`;

export function ProductCard({ product: p, priority, className }: { product: StoreCard; priority?: boolean; className?: string }) {
  const [first, second] = p.images;
  const onSale = p.compareAt != null;
  const pct = p.percentOff;

  return (
    <Link href={cardHref(p)} className={cn("group block", className)}>
      <div className="relative aspect-[4/5] overflow-hidden bg-bone">
        {first ? (
          <>
            <Image
              src={first.url}
              alt={first.alt || p.name}
              fill
              priority={priority}
              sizes="(min-width: 1024px) 25vw, 50vw"
              className={cn(
                "transition-all duration-700 ease-sharp group-hover:scale-[1.04]",
                isCutout(first.url) ? "object-contain p-[8%]" : "object-cover",
                second && "group-hover:opacity-0",
                p.soldOut && "opacity-60 grayscale",
              )}
            />
            {second && (
              <Image
                src={second.url}
                alt=""
                fill
                sizes="(min-width: 1024px) 25vw, 50vw"
                className={cn("opacity-0 transition-opacity duration-700 ease-sharp group-hover:opacity-100", isCutout(second.url) ? "object-contain p-[8%]" : "object-cover")}
              />
            )}
          </>
        ) : (
          <div className="absolute inset-0 grid place-items-center font-condensed text-2xl text-ink/15 uppercase">{p.name}</div>
        )}

        <div className="absolute top-3 left-3 flex flex-col items-start gap-1">
          {p.soldOut && <Tag tone="dark">Sold out</Tag>}
          {!p.soldOut && onSale && <Tag tone="red">{p.promoLabel ? `${p.promoLabel} −${pct}%` : `−${pct}%`}</Tag>}
          {p.isLimited && <Tag>Limited</Tag>}
          {p.isNewArrival && !p.soldOut && <Tag>New</Tag>}
        </div>

        {/* Sizes in stock, revealed on hover (desktop) */}
        {!p.soldOut && p.availableSizes.length > 0 && (
          <div className="absolute inset-x-0 bottom-0 hidden translate-y-full bg-paper/90 px-3 py-2.5 backdrop-blur transition-transform duration-500 ease-sharp group-hover:translate-y-0 lg:block">
            <span className="eyebrow text-[0.58rem] text-stone">Available</span>
            <span className="ml-2 text-xs">{p.availableSizes.join(" · ")}</span>
          </div>
        )}
      </div>

      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-medium">{p.name}</h3>
          {p.colour ? (
            <p className="mt-0.5 text-xs text-stone">
              {p.colour}
              {p.colours.length > 1 && <span className="text-stone/60"> · {p.colours.length} colours</span>}
            </p>
          ) : p.colours.length > 1 && (
            <div className="mt-1.5 flex gap-1">
              {p.colours.map((c) => (
                <span key={c.name} title={c.name} className="size-2.5 border border-ink/15" style={{ background: c.hex }} />
              ))}
            </div>
          )}
          {!p.colour && p.colours.length === 1 && <p className="mt-0.5 text-xs text-stone">{p.colours[0].name}</p>}
        </div>
        <div className="shrink-0 text-right text-sm tabular-nums">
          {onSale ? (
            <>
              <span className="text-accent">{formatMoney(p.finalPrice)}</span>
              <span className="block text-xs text-stone line-through">{formatMoney(p.compareAt!)}</span>
            </>
          ) : (
            formatMoney(p.price)
          )}
        </div>
      </div>
    </Link>
  );
}

/** WebP/PNG uploads are treated as cut-outs (shown whole, with padding); photos fill the frame. */
function isCutout(url: string) {
  return /\.(webp|png)$/i.test(url);
}

function Tag({ tone, children }: { tone?: "dark" | "red"; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center px-1.5 text-[0.58rem] font-semibold tracking-[0.16em] uppercase",
        tone === "dark" ? "bg-ink text-paper" : tone === "red" ? "bg-accent text-paper" : "bg-paper text-ink",
      )}
    >
      {children}
    </span>
  );
}

export function ProductGrid({ products, priorityCount = 4 }: { products: StoreCard[]; priorityCount?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
      {products.map((p, i) => (
        <li key={cardKey(p)}>
          <ProductCard product={p} priority={i < priorityCount} />
        </li>
      ))}
    </ul>
  );
}
