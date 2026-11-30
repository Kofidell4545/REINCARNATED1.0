import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { AdminPage, Badge, EmptyState, PageHeader } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { listCustomers } from "@/lib/orders/customers";
import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

export const metadata: Metadata = { title: "Customers" };

const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Accra" });

export default async function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const customers = await listCustomers(q);
  const totalSpent = customers.reduce((a, c) => a + c.spent, 0);
  const repeat = customers.filter((c) => c.paid_orders > 1).length;

  return (
    <AdminPage>
      <PageHeader eyebrow="Sales" title="Customers" />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-stone">
          {customers.length} customers · {repeat} came back for more · {formatMoney(totalSpent)} spent in total
        </p>
        <form className="flex gap-2" action="/admin/customers">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-stone" />
            <input name="q" defaultValue={q} placeholder="Name, phone or email" aria-label="Search customers" className="h-9 w-60 border border-ink/20 bg-paper pr-3 pl-8 text-sm outline-none focus:border-ink" />
          </div>
          <button className={buttonClasses("outline", "sm")}>Go</button>
        </form>
      </div>
      {customers.length === 0 ? (
        <EmptyState title={q ? "No match" : "No customers yet"} body={q ? undefined : "Everyone who places an order appears here."} />
      ) : (
        <div className="overflow-x-auto border border-line">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b border-line text-left">
                {["Customer", "Phone", "Location", "Orders", "Last order", "Spent"].map((h, i) => (
                  <th key={h} className={`eyebrow py-3 text-[0.6rem] text-stone ${i === 0 ? "pl-4" : ""} ${i === 5 ? "pr-4 text-right" : ""}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.phone} className="group border-b border-line last:border-b-0 hover:bg-bone/40">
                  <td className="py-3 pl-4">
                    <Link href={`/admin/customers/${encodeURIComponent(c.phone)}`} className="font-medium group-hover:underline">
                      {c.name}
                    </Link>
                    <span className="block text-xs text-stone">
                      {c.email} {c.has_account && <Badge>Account</Badge>}
                    </span>
                  </td>
                  <td className="tabular-nums">{c.phone}</td>
                  <td className="text-stone">
                    {c.city}, {c.region}
                  </td>
                  <td className="tabular-nums">
                    {c.paid_orders} paid{c.orders > c.paid_orders ? <span className="text-stone"> · {c.orders - c.paid_orders} unpaid</span> : null}
                  </td>
                  <td className="text-stone">{fmt.format(c.last_order)}</td>
                  <td className="pr-4 text-right font-medium tabular-nums">{formatMoney(c.spent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminPage>
  );
}
