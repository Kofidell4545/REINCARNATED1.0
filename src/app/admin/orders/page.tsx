import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, Search } from "lucide-react";
import { formatOrderNumber } from "@/db/schema";
import { PaymentBadge, StatusBadge } from "@/components/admin/order-badges";
import { AdminPage, EmptyState, PageHeader } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";
import { listOrders, orderCounts, type OrderFilter } from "@/lib/orders/admin-queries";
import { releaseExpiredOrders } from "@/lib/orders/payments";
import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

export const metadata: Metadata = { title: "Orders" };

const tabs: { id: OrderFilter; label: string }[] = [
  { id: "to-fulfil", label: "To fulfil" },
  { id: "awaiting-payment", label: "Awaiting payment" },
  { id: "dispatched", label: "Dispatched" },
  { id: "delivered", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
  { id: "all", label: "All" },
];

const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Accra" });

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requireAdmin();
  await releaseExpiredOrders().catch(() => 0); // keep "awaiting payment" honest
  const sp = await searchParams;
  const filter = (tabs.find((t) => t.id === sp.filter)?.id ?? "to-fulfil") as OrderFilter;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const [orders, counts] = await Promise.all([listOrders({ filter, q }), orderCounts()]);

  return (
    <AdminPage>
      <PageHeader eyebrow="Sales" title="Orders" />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <nav className="flex flex-wrap gap-1" aria-label="Filter orders">
          {tabs.map((t) => (
            <Link
              key={t.id}
              href={`/admin/orders?filter=${t.id}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              aria-current={filter === t.id ? "page" : undefined}
              className={cn("eyebrow inline-flex h-9 items-center gap-2 border px-3 text-[0.62rem]", filter === t.id ? "border-ink bg-ink text-paper" : "border-transparent hover:border-ink/30")}
            >
              {t.label} <span className="opacity-50">{counts[t.id]}</span>
            </Link>
          ))}
        </nav>
        <form className="flex gap-2" action="/admin/orders">
          <input type="hidden" name="filter" value={filter} />
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-stone" />
            <input name="q" defaultValue={q} placeholder="Order no., name, phone" aria-label="Search orders" className="h-9 w-60 border border-ink/20 bg-paper pr-3 pl-8 text-sm outline-none focus:border-ink" />
          </div>
          <button className={buttonClasses("outline", "sm")}>Go</button>
        </form>
      </div>

      {orders.length === 0 ? (
        <EmptyState title={filter === "to-fulfil" ? "All caught up" : "No orders here"} body={filter === "to-fulfil" ? "Paid orders waiting to be packed show up here." : undefined} />
      ) : (
        <div className="overflow-x-auto border border-line">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b border-line text-left">
                {["Order", "Date", "Customer", "Items", "Payment", "Status", "Total"].map((h, i) => (
                  <th key={h} className={cn("eyebrow py-3 text-[0.6rem] text-stone", i === 0 && "pl-4", i === 6 && "pr-4 text-right")}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="group border-b border-line last:border-b-0 hover:bg-bone/40">
                  <td className="py-3 pl-4 font-medium">
                    <Link href={`/admin/orders/${o.id}`} className="inline-flex items-center gap-2 group-hover:underline">
                      {formatOrderNumber(o.number)}
                      {o.internalNote && <AlertTriangle className="size-3.5 text-amber-600" aria-label="Has a note" />}
                    </Link>
                  </td>
                  <td className="text-stone">{fmt.format(o.createdAt)}</td>
                  <td>
                    {o.customerName}
                    <span className="block text-xs text-stone">
                      {o.city}, {o.region}
                    </span>
                  </td>
                  <td className="tabular-nums">{o.items}</td>
                  <td>
                    <PaymentBadge status={o.paymentStatus} cancelled={o.status === "cancelled"} />
                  </td>
                  <td>
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="pr-4 text-right font-medium tabular-nums">{formatMoney(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminPage>
  );
}
