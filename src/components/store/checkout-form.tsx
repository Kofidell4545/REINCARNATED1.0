"use client";

import type { PaymentInfo } from "@/lib/payment-provider";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Loader2, Lock } from "lucide-react";
import { placeOrder, quoteCheckout, type Quote } from "@/app/(store)/checkout/actions";
import { buttonClasses } from "@/components/ui/button";
import { cart, cartCount, cartSubtotal, useCart } from "@/lib/cart";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";

const regions = [
  "Greater Accra",
  "Ashanti",
  "Central",
  "Eastern",
  "Western",
  "Western North",
  "Volta",
  "Oti",
  "Northern",
  "Savannah",
  "North East",
  "Upper East",
  "Upper West",
  "Bono",
  "Bono East",
  "Ahafo",
];

export function CheckoutForm({ defaults, payment }: { defaults: { name: string; email: string }; payment: PaymentInfo }) {
  const router = useRouter();
  const items = useCart();
  const [pending, start] = useTransition();
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [sameWhatsapp, setSameWhatsapp] = useState(true);
  const [region, setRegion] = useState("Greater Accra");
  const [codeInput, setCodeInput] = useState("");
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  const [quote, setQuote] = useState<Extract<Quote, { ok: true }> | null>(null);
  const [quoting, setQuoting] = useState(false);

  // Live totals from the server: current prices, discount code and delivery fee
  const itemsKey = JSON.stringify(items.map((i) => [i.variantId, i.qty]));
  useEffect(() => {
    if (items.length === 0) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      setQuoting(true);
      const q = await quoteCheckout({ items: items.map((i) => ({ variantId: i.variantId, qty: i.qty })), region, discountCode: appliedCode ?? undefined });
      if (!cancelled) {
        setQuote(q.ok ? q : null);
        setQuoting(false);
      }
    }, 150);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- itemsKey captures the bag's contents
  }, [itemsKey, region, appliedCode]);

  if (items.length === 0) {
    return (
      <div className="grid place-items-center border border-dashed border-ink/20 px-6 py-24 text-center">
        <p className="display text-5xl">Your bag is empty.</p>
        <Link href="/shop" className={buttonClasses("solid", "lg", "mt-8")}>
          Shop the collection
        </Link>
      </div>
    );
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "");
    start(async () => {
      const res = await placeOrder({
        customerName: get("customerName"),
        phone: get("phone"),
        whatsapp: sameWhatsapp ? get("phone") : get("whatsapp"),
        email: get("email"),
        region: get("region"),
        city: get("city"),
        address: get("address"),
        notes: get("notes"),
        discountCode: appliedCode && !quote?.codeError ? appliedCode : undefined,
        items: items.map((i) => ({ variantId: i.variantId, qty: i.qty })),
      });
      if (!res.ok) {
        if (res.stockIssues) for (const s of res.stockIssues) cart.setQty(s.variantId, s.available);
        setError({ message: res.error, field: res.field });
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      cart.clear();
      // Hosted payment page. Without a payment link, the order page offers "Complete payment".
      if (res.payUrl) window.location.assign(res.payUrl);
      else router.push(`/order/${res.id}`);
    });
  }

  const subtotal = quote?.subtotal ?? cartSubtotal(items);
  const total = quote?.total ?? subtotal;
  const unitFor = (variantId: string, fallback: number) => quote?.lines.find((l) => l.variantId === variantId)?.unit ?? fallback;

  return (
    <form onSubmit={onSubmit} className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-16" noValidate>
      <div className="space-y-12">
        {error && (
          <p role="alert" className="border-l-2 border-accent bg-red-50/60 px-4 py-3 text-sm text-accent">
            {error.message}
          </p>
        )}

        <Section n="01" title="Contact">
          <Grid>
            <F label="Full name" name="customerName" autoComplete="name" defaultValue={defaults.name} required error={error?.field === "customerName"} className="sm:col-span-2" />
            <F label="Phone number" name="phone" type="tel" autoComplete="tel" placeholder="024 123 4567" required error={error?.field === "phone"} />
            <F label="Email (for your receipt)" name="email" type="email" autoComplete="email" defaultValue={defaults.email} required error={error?.field === "email"} />
          </Grid>
          <label className="mt-5 flex items-center gap-3 text-sm">
            <input type="checkbox" checked={sameWhatsapp} onChange={(e) => setSameWhatsapp(e.target.checked)} className="size-4 accent-ink" />
            My WhatsApp number is the same as my phone number
          </label>
          {!sameWhatsapp && (
            <div className="mt-5">
              <F label="WhatsApp number" name="whatsapp" type="tel" placeholder="024 123 4567" required error={error?.field === "whatsapp"} />
            </div>
          )}
          <p className="mt-3 text-xs text-stone">We send your order confirmation and delivery updates on WhatsApp.</p>
        </Section>

        <Section n="02" title="Delivery">
          <Grid>
            <label className="block">
              <span className="eyebrow mb-2 block text-[0.62rem] text-stone">Region</span>
              <select name="region" required value={region} onChange={(e) => setRegion(e.target.value)} className="h-12 w-full border-0 border-b border-ink/30 bg-transparent text-base outline-none focus:border-ink">
                {regions.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <F label="Town / city" name="city" autoComplete="address-level2" placeholder="e.g. East Legon" required error={error?.field === "city"} />
            <F label="Address, digital address or landmark" name="address" autoComplete="street-address" placeholder="House no., street, GhanaPost GPS, nearby landmark" required error={error?.field === "address"} className="sm:col-span-2" />
            <F label="Order notes (optional)" name="notes" placeholder="Anything we should know?" className="sm:col-span-2" />
          </Grid>
        </Section>

        <Section n="03" title="Payment">
          <div className="border border-ink/15 bg-white/40 p-5">
            <p className="font-medium">{payment.summary}</p>
            <p className="mt-2 text-sm leading-relaxed text-stone">
              You’ll pay securely on {payment.name}’s payment page. Your items are reserved while you pay, and your receipt is emailed to you once
              the payment goes through.
            </p>
            <p className="mt-4 flex flex-wrap gap-2">
              {payment.methods.map((m) => (
                <span key={m} className="border border-ink/15 px-2 py-1 text-[0.65rem] tracking-[0.12em] uppercase">
                  {m}
                </span>
              ))}
            </p>
          </div>
        </Section>
      </div>

      {/* Summary */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="border border-line bg-white/40 p-6">
          <h2 className="eyebrow mb-4">Order summary · {cartCount(items)}</h2>
          <ul className="divide-y divide-line">
            {items.map((i) => (
              <li key={i.variantId} className="flex gap-4 py-4">
                <span className="relative h-20 w-16 shrink-0 bg-bone">
                  {i.image && <Image src={i.image} alt="" fill sizes="64px" className="object-contain p-1" />}
                  <span className="absolute -top-2 -right-2 grid size-5 place-items-center rounded-full bg-ink text-[0.6rem] text-paper">{i.qty}</span>
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block font-medium">{i.name}</span>
                  <span className="text-xs text-stone">{[i.colour, i.size].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="text-sm tabular-nums">{formatMoney(unitFor(i.variantId, i.unitPrice) * i.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-stone">Subtotal</dt>
              <dd className="tabular-nums">{formatMoney(subtotal)}</dd>
            </div>
            {quote && quote.discount > 0 && (
              <div className="flex justify-between text-accent">
                <dt>{quote.discountLabel}</dt>
                <dd className="tabular-nums">−{formatMoney(quote.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-stone">Delivery · {region}</dt>
              <dd className="text-right tabular-nums">
                {!quote || quote.deliveryUnpriced ? <span className="text-stone">Confirmed on WhatsApp</span> : quote.deliveryFee === 0 ? "Free" : formatMoney(quote.deliveryFee)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-line pt-4">
              <dt className="eyebrow">Total</dt>
              <dd className={cn("font-condensed text-3xl font-semibold tabular-nums transition-opacity", quoting && "opacity-50")}>{formatMoney(total)}</dd>
            </div>
          </dl>

          {/* Discount code */}
          <div className="mt-5 border-t border-line pt-5">
            <label htmlFor="discount" className="eyebrow mb-2 block text-[0.62rem] text-stone">
              Discount code
            </label>
            <div className="flex gap-2">
              <input
                id="discount"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    setAppliedCode(codeInput.trim() || null);
                  }
                }}
                placeholder="e.g. REBORN10"
                autoComplete="off"
                className="h-11 min-w-0 flex-1 border border-ink/20 bg-paper px-3 text-sm tracking-[0.1em] uppercase outline-none focus:border-ink"
              />
              {appliedCode && !quote?.codeError ? (
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCode(null);
                    setCodeInput("");
                  }}
                  className={buttonClasses("outline", "sm", "h-11")}
                >
                  Remove
                </button>
              ) : (
                <button type="button" onClick={() => setAppliedCode(codeInput.trim() || null)} disabled={!codeInput.trim()} className={buttonClasses("outline", "sm", "h-11")}>
                  Apply
                </button>
              )}
            </div>
            {appliedCode && quote?.codeError && (
              <p role="alert" className="mt-2 text-xs text-accent">
                {quote.codeError}
              </p>
            )}
            {appliedCode && quote && !quote.codeError && quote.discount > 0 && <p className="mt-2 text-xs text-emerald-700">Code applied: you save {formatMoney(quote.discount)}</p>}
          </div>
          <button disabled={pending} className={cn(buttonClasses("solid", "lg", "mt-6 w-full"), "hover:bg-accent hover:border-accent hover:text-paper")}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-3.5" strokeWidth={1.5} />}
            {pending ? "Taking you to payment" : `Pay ${formatMoney(total)}`}
          </button>
          <p className="mt-3 text-center text-xs text-stone">
            By placing your order you agree to our{" "}
            <Link href="/returns" className="underline">
              returns policy
            </Link>
            .
          </p>
        </div>
      </aside>
    </form>
  );
}

function Section({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-6 flex items-baseline gap-4 border-b border-ink pb-3">
        <span className="font-condensed text-sm text-stone">{n}</span>
        <span className="font-condensed text-3xl font-semibold uppercase">{title}</span>
      </h2>
      {children}
    </section>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">{children}</div>;
}

function F({ label, error, className, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: boolean }) {
  return (
    <label className={cn("block", className)}>
      <span className={cn("eyebrow mb-2 block text-[0.62rem]", error ? "text-accent" : "text-stone")}>{label}</span>
      <input
        {...props}
        aria-invalid={error || undefined}
        className={cn(
          "h-12 w-full border-0 border-b bg-transparent text-base outline-none transition-colors placeholder:text-stone/50 focus:border-ink",
          error ? "border-accent" : "border-ink/30",
        )}
      />
    </label>
  );
}
