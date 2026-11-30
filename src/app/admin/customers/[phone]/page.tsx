import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { formatOrderNumber } from "@/db/schema";
import { PaymentBadge, StatusBadge } from "@/components/admin/order-badges";
import { AdminPage, PageHeader, Panel } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { customerOrders } from "@/lib/orders/customers";
import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

export const metadata: Metadata = { title: "Customer" };

const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Accra" });
const wa = (n: string) => `https://wa.me/${n.replace(/^\+/, "").replace(/^0/, "233")}`;

export default async function CustomerPage({ params }: PageProps<"/admin/customers/[phone]">) {
  await requireAdmin();
  const phone = decodeURIComponent((await params).phone);
  const orders = await customerOrders(phone);
  if (!orders.length) notFound();
  const latest = orders[0];
  const paid = orders.filter((o) => o.paymentStatus === "paid");
  const spent = paid.reduce((a, o) => a + o.total, 0);

  return (
    <AdminPage>
      <PageHeader eyebrow="Customer" title={latest.customerName} back={{ href: "/admin/customers", label: "Customers" }} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <section className="grid grid-cols-3 gap-px border border-line bg-line">
            {[
              ["Spent", formatMoney(spent)],
              ["Paid orders", String(paid.length)],
              ["Average order", paid.length ? formatMoney(Math.round(spent / paid.length)) : "—"],
            ].map(([k, v]) => (
              <div key={k} className="bg-paper p-5">
                <span className="eyebrow text-stone">{k}</span>
                <p className="mt-2 font-condensed text-4xl font-semibold tabular-nums">{v}</p>
              </div>
            ))}
          </section>
          <Panel title={`Orders · ${orders.length}`}>
            <ul className="-my-2 divide-y divide-line">
              {orders.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center gap-3 py-3 text-sm hover:underline">
                    <span className="w-24 font-medium">{formatOrderNumber(o.number)}</span>
                    <span className="min-w-0 flex-1 text-stone">{fmt.format(o.createdAt)}</span>
                    <PaymentBadge status={o.paymentStatus} cancelled={o.status === "cancelled"} />
                    <StatusBadge status={o.status} />
                    <span className="w-24 text-right tabular-nums">{formatMoney(o.total)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Contact">
            <p className="text-sm">{latest.phone}</p>
            {latest.email && <p className="text-sm text-stone">{latest.email}</p>}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <a href={wa(latest.whatsapp)} target="_blank" rel="noreferrer" className={buttonClasses("solid", "sm")}>
                <MessageCircle className="size-3.5" strokeWidth={1.5} /> WhatsApp
              </a>
              <a href={`tel:${latest.phone}`} className={buttonClasses("outline", "sm")}>
                <Phone className="size-3.5" strokeWidth={1.5} /> Call
              </a>
              {latest.email && (
                <a href={`mailto:${latest.email}`} className={buttonClasses("outline", "sm", "col-span-2")}>
                  <Mail className="size-3.5" strokeWidth={1.5} /> Email
                </a>
              )}
            </div>
          </Panel>
          <Panel title="Latest address">
            <p className="text-sm leading-relaxed">
              {latest.address}
              <br />
              {latest.city}, {latest.region}
            </p>
          </Panel>
        </div>
      </div>
    </AdminPage>
  );
}
