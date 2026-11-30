import type { Metadata } from "next";
import Link from "next/link";
import { desc } from "drizzle-orm";
import { Plus } from "lucide-react";
import { db } from "@/db";
import { discountCode } from "@/db/schema";
import { setDiscountActive } from "@/app/admin/_actions/content";
import { ActiveSwitch } from "@/components/admin/active-switch";
import { AdminPage, Badge, EmptyState, PageHeader } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

export const metadata: Metadata = { title: "Discounts" };

const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const nowMs = () => Date.now();

export default async function DiscountsPage() {
  await requireAdmin();
  const rows = await db.select().from(discountCode).orderBy(desc(discountCode.createdAt));
  const now = nowMs();

  return (
    <AdminPage>
      <PageHeader
        eyebrow="Marketing"
        title="Discounts"
        actions={
          <Link href="/admin/discounts/new" className={buttonClasses("solid", "md")}>
            <Plus className="size-4" strokeWidth={1.5} /> New code
          </Link>
        }
      />
      <p className="mb-8 max-w-2xl text-sm text-stone">
        Codes customers type at checkout, e.g. for influencers, giveaways or loyal customers. For a sale on everything with a homepage slide, use
        Campaigns instead.
      </p>
      {rows.length === 0 ? (
        <EmptyState
          title="No codes yet"
          body="Create your first code, e.g. REBORN10 for 10% off."
          action={
            <Link href="/admin/discounts/new" className={buttonClasses("solid", "md")}>
              Create a code
            </Link>
          }
        />
      ) : (
        <ul className="divide-y divide-line border border-line">
          {rows.map((d) => {
            const expired = d.endsAt && d.endsAt.getTime() <= now;
            const scheduled = d.startsAt && d.startsAt.getTime() > now;
            const usedUp = d.maxUses != null && d.usedCount >= d.maxUses;
            const state = !d.isActive ? ["Off", "neutral"] : expired ? ["Expired", "neutral"] : usedUp ? ["Used up", "neutral"] : scheduled ? ["Scheduled", "amber"] : ["Live", "green"];
            return (
              <li key={d.id} className="flex flex-wrap items-center gap-5 px-4 py-4">
                <Link href={`/admin/discounts/${d.id}`} className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-lg tracking-[0.15em] hover:underline">{d.code}</span>
                    <Badge tone={state[1] as "neutral" | "amber" | "green"}>{state[0]}</Badge>
                  </span>
                  <span className="mt-1 block text-xs text-stone">
                    {d.type === "percent" ? `${d.value}% off` : `${formatMoney(d.value)} off`}
                    {d.minSubtotal ? ` · min. spend ${formatMoney(d.minSubtotal)}` : ""}
                    {d.endsAt ? ` · ends ${fmt.format(d.endsAt)}` : ""}
                    {d.description ? ` · ${d.description}` : ""}
                  </span>
                </Link>
                <span className="text-sm text-stone tabular-nums">
                  {d.usedCount}
                  {d.maxUses != null ? ` / ${d.maxUses}` : ""} used
                </span>
                <ActiveSwitch active={d.isActive} label={`${d.code} on/off`} action={setDiscountActive.bind(null, d.id)} />
              </li>
            );
          })}
        </ul>
      )}
    </AdminPage>
  );
}
