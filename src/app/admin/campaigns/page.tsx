import type { Metadata } from "next";
import Link from "next/link";
import { desc } from "drizzle-orm";
import { Plus } from "lucide-react";
import { db } from "@/db";
import { promotion } from "@/db/schema";
import { PromotionToggle } from "@/components/admin/promotion-toggle";
import { AdminPage, Badge, EmptyState, PageHeader } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { getTheme, themeList } from "@/lib/promotions/themes";
import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

export const metadata: Metadata = { title: "Campaigns" };

const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

function statusOf(p: { isActive: boolean; startsAt: Date; endsAt: Date }, now: number) {
  if (!p.isActive) return { label: "Paused", tone: "neutral" as const };
  if (p.endsAt.getTime() <= now) return { label: "Ended", tone: "neutral" as const };
  if (p.startsAt.getTime() > now) return { label: "Scheduled", tone: "amber" as const };
  return { label: "Live", tone: "green" as const };
}
const nowMs = () => Date.now();

export default async function CampaignsPage() {
  await requireAdmin();
  const rows = await db.select().from(promotion).orderBy(desc(promotion.startsAt));
  const now = nowMs();

  return (
    <AdminPage>
      <PageHeader
        eyebrow="Marketing"
        title="Campaigns"
        actions={
          <Link href="/admin/campaigns/new" className={buttonClasses("solid", "md")}>
            <Plus className="size-4" strokeWidth={1.5} /> New campaign
          </Link>
        }
      />
      <p className="mb-8 max-w-2xl text-sm text-stone">
        Black Friday, Christmas, Easter and more. A campaign can take a percentage off, lead the homepage slideshow and show a bar across the
        top of the shop. It switches on and off by itself at the dates you set.
      </p>

      {rows.length === 0 ? (
        <>
          <EmptyState title="No campaigns yet" body="Pick a season to start from:" />
          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {themeList.map((t) => (
              <Link key={t.id} href={`/admin/campaigns/new?theme=${t.id}`} className="border border-line p-4 transition-colors hover:border-ink" style={{ background: t.bg, color: t.fg }}>
                <span className="block font-condensed text-xl font-semibold uppercase">{t.label}</span>
                <span className="text-[0.65rem] opacity-70">{t.when}</span>
              </Link>
            ))}
          </div>
        </>
      ) : (
        <ul className="divide-y divide-line border border-line">
          {rows.map((p) => {
            const t = getTheme(p.theme);
            const s = statusOf(p, now);
            return (
              <li key={p.id} className="flex flex-wrap items-center gap-5 px-4 py-4">
                <span className="grid h-14 w-20 shrink-0 place-items-center font-condensed text-xl font-bold" style={{ background: t.bg, color: t.accent }}>
                  {p.discountPercent ? `${p.discountPercent}%` : "✦"}
                </span>
                <Link href={`/admin/campaigns/${p.id}`} className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-medium hover:underline">{p.name}</span>
                    <Badge tone={s.tone}>{s.label}</Badge>
                    {p.showInHero && <Badge>Slide</Badge>}
                    {p.showBar && <Badge>Bar</Badge>}
                  </span>
                  <span className="mt-1 block text-xs text-stone">
                    {t.label} · {fmt.format(p.startsAt)} → {fmt.format(p.endsAt)}
                  </span>
                </Link>
                <PromotionToggle id={p.id} active={p.isActive} />
              </li>
            );
          })}
        </ul>
      )}
    </AdminPage>
  );
}
