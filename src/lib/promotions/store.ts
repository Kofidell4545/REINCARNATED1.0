import "server-only";
import { and, asc, eq, gt, lte } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { category, collection, promotion } from "@/db/schema";
import { getTheme, type PromoView, type ThemeId } from "./themes";

/** Campaigns running at `now`, straight from the database (used by checkout: never cached). */
export async function loadLivePromotions(now = new Date()) {
  return db
    .select()
    .from(promotion)
    .where(and(eq(promotion.isActive, true), lte(promotion.startsAt, now), gt(promotion.endsAt, now)))
    .orderBy(asc(promotion.endsAt));
}

/**
 * Campaigns running now, for the storefront. Cached for about a minute so a campaign
 * switches on/off within a minute of its start/end time without hitting the database per visit.
 */
export async function getLivePromotions(): Promise<PromoView[]> {
  "use cache";
  cacheTag("promotions");
  cacheLife("minutes");
  const [rows, cats, cols] = await Promise.all([
    loadLivePromotions(),
    db.select({ id: category.id, name: category.name }).from(category),
    db.select({ id: collection.id, name: collection.name }).from(collection),
  ]);
  return rows.map((r) => {
    const target =
      r.scope === "category" ? cats.find((c) => c.id === r.targetId)?.name : r.scope === "collection" ? cols.find((c) => c.id === r.targetId)?.name : null;
    return {
      id: r.id,
      theme: getTheme(r.theme).id as ThemeId,
      headline: r.headline,
      subheadline: r.subheadline,
      discountPercent: r.discountPercent,
      scope: r.scope,
      targetId: r.targetId,
      scopeLabel: r.scope === "all" ? "on everything" : target ? `on ${target}` : "on selected pieces",
      endsAt: r.endsAt.toISOString(),
      showInHero: r.showInHero,
      showBar: r.showBar,
      barMessage: r.barMessage,
      ctaLabel: r.ctaLabel,
      ctaHref: r.ctaHref,
    };
  });
}
