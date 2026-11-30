import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { AlertTriangle, MessageCircle, Phone } from "lucide-react";
import { formatOrderNumber } from "@/db/schema";
import { OrderActions } from "@/components/admin/order-actions";
import { PaymentBadge, StatusBadge } from "@/components/admin/order-badges";
import { AdminPage, PageHeader, Panel } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { getAdminOrder } from "@/lib/orders/admin-queries";
import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

export const metadata: Metadata = { title: "Order" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Accra" });
const wa = (n: string) => `https://wa.me/${n.replace(/^\+/, "").replace(/^0/, "233")}`;

export default async function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const o = await getAdminOrder(id);
  if (!o) notFound();
  const number = formatOrderNumber(o.number);

  return (
    <AdminPage>
      <PageHeader
        eyebrow={`Placed ${fmt.format(o.createdAt)}`}
        title={number}
        back={{ href: "/admin/orders", label: "Orders" }}
        actions={
          <div className="flex gap-2">
            <PaymentBadge status={o.paymentStatus} cancelled={o.status === "cancelled"} />
            <StatusBadge status={o.status} />
          </div>
        }
      />
      {o.internalNote && (
        <p className="mb-6 flex gap-3 border-l-2 border-amber-600 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle className="size-4 shrink-0" /> {o.internalNote}
        </p>
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Panel title={`Items · ${o.items.reduce((a, i) => a + i.quantity, 0)}`}>
            <ul className="divide-y divide-line">
              {o.items.map((i) => (
                <li key={i.id} className="flex gap-4 py-3">
                  <span className="relative h-20 w-16 shrink-0 bg-bone">{i.image && <Image src={i.image} alt="" fill sizes="64px" className="object-contain p-1" />}</span>
                  <span className="flex-1 text-sm">
                    <span className="block font-medium">{i.name}</span>
                    <span className="text-stone">{[i.colour, i.size && `Size ${i.size}`].filter(Boolean).join(" · ")}</span>
                    <span className="mt-1 block text-stone">
                      {i.quantity} × {formatMoney(i.unitPrice)}
                    </span>
                  </span>
                  <span className="text-sm font-medium tabular-nums">{formatMoney(i.unitPrice * i.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-2 space-y-1 border-t border-line pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-stone">Subtotal</dt><dd className="tabular-nums">{formatMoney(o.subtotal)}</dd></div>
              {o.discount > 0 && <div className="flex justify-between"><dt className="text-stone">Discount</dt><dd className="tabular-nums">−{formatMoney(o.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-stone">Delivery</dt><dd className="tabular-nums">{o.deliveryFee ? formatMoney(o.deliveryFee) : "—"}</dd></div>
              <div className="flex items-baseline justify-between pt-2"><dt className="eyebrow">Total</dt><dd className="font-condensed text-3xl font-semibold tabular-nums">{formatMoney(o.total)}</dd></div>
            </dl>
          </Panel>
          <Panel title="Payment">
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <div><dt className="text-xs text-stone">Status</dt><dd className="mt-1"><PaymentBadge status={o.paymentStatus} cancelled={o.status === "cancelled"} /></dd></div>
              <div><dt className="text-xs text-stone">Method</dt><dd className="mt-1">{o.paymentMethod ?? "—"}</dd></div>
              <div><dt className="text-xs text-stone">Paid at</dt><dd className="mt-1">{o.paidAt ? fmt.format(o.paidAt) : "—"}</dd></div>
              <div><dt className="text-xs text-stone">Paystack reference</dt><dd className="mt-1 font-mono text-xs break-all">{o.paymentReference ?? "—"}</dd></div>
              <div><dt className="text-xs text-stone">Emails sent</dt><dd className="mt-1">{o.notifiedAt ? fmt.format(o.notifiedAt) : "—"}</dd></div>
            </dl>
          </Panel>
        </div>
        <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
          <Panel title="Next step">
            <OrderActions id={o.id} status={o.status} paid={o.paymentStatus === "paid"} />
          </Panel>
          <Panel title="Customer">
            <p className="font-medium">{o.customerName}</p>
            <p className="mt-1 text-sm text-stone">{o.email}</p>
            <p className="text-sm text-stone">{o.phone}</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <a href={wa(o.whatsapp)} target="_blank" rel="noreferrer" className={buttonClasses("solid", "sm")}>
                <MessageCircle className="size-3.5" strokeWidth={1.5} /> WhatsApp
              </a>
              <a href={`tel:${o.phone}`} className={buttonClasses("outline", "sm")}>
                <Phone className="size-3.5" strokeWidth={1.5} /> Call
              </a>
            </div>
          </Panel>
          <Panel title="Deliver to">
            <p className="text-sm leading-relaxed">
              {o.address}
              <br />
              {o.city}, {o.region}
            </p>
            {o.notes && <p className="mt-3 border-t border-line pt-3 text-sm text-stone">“{o.notes}”</p>}
          </Panel>
        </div>
      </div>
    </AdminPage>
  );
}
