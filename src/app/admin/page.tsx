import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { formatOrderNumber } from "@/db/schema";
import { PaymentBadge, StatusBadge } from "@/components/admin/order-badges";
import { AdminPage, Panel } from "@/components/admin/ui";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";
import { overviewStats } from "@/lib/orders/admin-queries";
import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

export default async function AdminOverview() {
  const { user } = await requireAdmin();
  const s = await overviewStats();

  const tiles = [
    { label: "Revenue · 30 days", value: formatMoney(s.revenue30), note: `${s.paidOrders30} paid orders`, href: "/admin/orders?filter=all" },
    { label: "To fulfil", value: String(s.toFulfil), note: "Paid, ready to pack", href: "/admin/orders?filter=to-fulfil", hot: s.toFulfil > 0 },
    { label: "Awaiting payment", value: String(s.awaiting), note: "Reserved for 2 hours", href: "/admin/orders?filter=awaiting-payment" },
    { label: "Customers", value: String(s.customers), note: `${s.activeProducts} products live`, href: "/admin/products" },
  ];

  return (
    <AdminPage>
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-6">
        <div>
          <span className="eyebrow text-stone">Overview</span>
          <h1 className="display mt-2 text-6xl">Good to see you, {user.name.split(" ")[0]}.</h1>
        </div>
      </header>

      <section className="mt-px grid grid-cols-2 gap-px bg-line lg:grid-cols-4">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className={cn("group bg-paper py-7 pr-6 transition-colors hover:bg-bone/40", t.hot && "bg-ink pl-5 text-paper hover:bg-ink/90")}>
            <span className={cn("eyebrow", t.hot ? "text-paper/60" : "text-stone")}>{t.label}</span>
            <p className="mt-3 font-condensed text-5xl font-semibold tabular-nums">{t.value}</p>
            <p className={cn("mt-1 text-xs", t.hot ? "text-paper/60" : "text-stone")}>{t.note}</p>
          </Link>
        ))}
      </section>

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel
          title="Recent orders"
          aside={
            <Link href="/admin/orders?filter=all" className="eyebrow link-sharp inline-flex items-center gap-1 text-[0.6rem]">
              All orders <ArrowUpRight className="size-3" />
            </Link>
          }
        >
          {s.recent.length === 0 ? (
            <p className="py-6 text-center text-sm text-stone">No orders yet. They’ll appear here the moment someone checks out.</p>
          ) : (
            <ul className="-my-2 divide-y divide-line">
              {s.recent.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center gap-3 py-3 text-sm hover:underline">
                    <span className="w-24 font-medium">{formatOrderNumber(o.number)}</span>
                    <span className="min-w-0 flex-1 truncate">{o.customerName}</span>
                    <PaymentBadge status={o.paymentStatus} cancelled={o.status === "cancelled"} />
                    <StatusBadge status={o.status} />
                    <span className="w-24 text-right tabular-nums">{formatMoney(o.total)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel title="Best sellers · 30 days">
            {s.topProducts.length === 0 ? (
              <p className="text-sm text-stone">Appears after your first paid orders.</p>
            ) : (
              <ol className="space-y-2 text-sm">
                {s.topProducts.map((p, i) => (
                  <li key={p.name} className="flex items-baseline gap-3">
                    <span className="font-condensed text-stone">0{i + 1}</span>
                    <span className="flex-1">{p.name}</span>
                    <span className="text-stone tabular-nums">{p.units} sold</span>
                    <span className="w-24 text-right tabular-nums">{formatMoney(p.revenue)}</span>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
          <Panel title="Low stock">
            {s.lowStock.length === 0 ? (
              <p className="text-sm text-stone">Everything is well stocked.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {s.lowStock.map((v) => (
                  <li key={`${v.id}${v.size}${v.colour}`}>
                    <Link href={`/admin/products/${v.id}`} className="flex justify-between gap-3 hover:underline">
                      <span>
                        {v.name} <span className="text-stone">· {[v.colour, v.size].filter(Boolean).join(" · ")}</span>
                      </span>
                      <span className={cn("tabular-nums", v.stock === 0 ? "text-accent" : "text-amber-700")}>{v.stock === 0 ? "Sold out" : `${v.stock} left`}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </AdminPage>
  );
}
