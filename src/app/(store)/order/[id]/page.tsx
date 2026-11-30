import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { asc, eq } from "drizzle-orm";
import { Check } from "lucide-react";
import { db } from "@/db";
import { formatOrderNumber, order, orderItem } from "@/db/schema";
import { Container } from "@/components/ui/container";
import { buttonClasses } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Order confirmed", robots: { index: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The order id is an unguessable UUID, so the link works as a private receipt.
export default function OrderPage({ params }: PageProps<"/order/[id]">) {
  return (
    <Suspense fallback={<Container className="min-h-svh pt-40" />}>
      <OrderContent params={params} />
    </Suspense>
  );
}

async function OrderContent({ params }: Pick<PageProps<"/order/[id]">, "params">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const o = await db.query.order.findFirst({ where: eq(order.id, id), with: { items: { orderBy: [asc(orderItem.name)] } } });
  if (!o) notFound();

  return (
    <Container className="max-w-4xl pt-32 pb-24">
      <div className="grid size-14 place-items-center rounded-full bg-ink text-paper">
        <Check className="size-6" strokeWidth={1.5} />
      </div>
      <span className="eyebrow mt-8 block text-stone">Order {formatOrderNumber(o.number)}</span>
      <h1 className="mt-3 font-condensed text-6xl leading-[0.9] font-semibold uppercase sm:text-8xl">
        Thank you,
        <span className="text-outline-ink block font-light">{o.customerName.split(" ")[0]}.</span>
      </h1>
      <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/75">
        Your order is in and your pieces are reserved. We’ll message you on WhatsApp at <strong className="text-ink">{o.whatsapp}</strong> with
        payment details (Mobile Money or card) and delivery updates.
      </p>

      <ol className="mt-12 grid gap-px border border-line bg-line sm:grid-cols-3">
        {[
          ["01", "Order received", "Your items are reserved."],
          ["02", "Payment", "We send a MoMo / card request on WhatsApp."],
          ["03", "Delivery", "Dispatched once payment is confirmed."],
        ].map(([n, t, d], i) => (
          <li key={n} className={i === 0 ? "bg-ink p-5 text-paper" : "bg-paper p-5"}>
            <span className="font-condensed text-sm opacity-60">{n}</span>
            <p className="mt-2 font-medium">{t}</p>
            <p className={`mt-1 text-sm ${i === 0 ? "text-paper/70" : "text-stone"}`}>{d}</p>
          </li>
        ))}
      </ol>

      <div className="mt-12 grid gap-10 sm:grid-cols-[1fr_280px]">
        <div>
          <h2 className="eyebrow mb-4 border-b border-ink pb-3">Items</h2>
          <ul className="divide-y divide-line">
            {o.items.map((i) => (
              <li key={i.id} className="flex gap-4 py-4">
                <span className="relative h-24 w-20 shrink-0 bg-bone">{i.image && <Image src={i.image} alt="" fill sizes="80px" className="object-contain p-1" />}</span>
                <span className="flex-1 text-sm">
                  <span className="block font-medium">{i.name}</span>
                  <span className="text-xs text-stone">{[i.colour, i.size && `Size ${i.size}`, `Qty ${i.quantity}`].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="text-sm tabular-nums">{formatMoney(i.unitPrice * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 border-t border-ink pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-stone">Subtotal</dt>
              <dd className="tabular-nums">{formatMoney(o.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone">Delivery</dt>
              <dd className="text-stone">{o.deliveryFee ? formatMoney(o.deliveryFee) : "Confirmed on WhatsApp"}</dd>
            </div>
            <div className="flex items-baseline justify-between pt-2">
              <dt className="eyebrow">Total</dt>
              <dd className="font-condensed text-3xl font-semibold tabular-nums">{formatMoney(o.total)}</dd>
            </div>
          </dl>
        </div>
        <div className="space-y-8 text-sm">
          <div>
            <h2 className="eyebrow mb-3 text-stone">Deliver to</h2>
            <p>{o.customerName}</p>
            <p className="text-ink/70">{o.address}</p>
            <p className="text-ink/70">
              {o.city}, {o.region}
            </p>
            <p className="mt-2 text-ink/70">{o.phone}</p>
          </div>
          <div>
            <h2 className="eyebrow mb-3 text-stone">Status</h2>
            <p>Awaiting payment</p>
          </div>
          <Link href="/shop" className={buttonClasses("outline", "md", "w-full")}>
            Continue shopping
          </Link>
        </div>
      </div>
    </Container>
  );
}
