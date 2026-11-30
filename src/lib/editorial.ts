import "server-only";
import { asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { heroSlide } from "@/db/schema";
import { heroSlides as builtIn, type HeroSlide } from "@/content/hero";

/** Homepage slides from Admin → Editorial. Falls back to the built-in slides if none exist. */
export async function getHeroSlides(): Promise<HeroSlide[]> {
  "use cache";
  cacheTag("editorial");
  cacheLife("days");
  const rows = await db.select().from(heroSlide).where(eq(heroSlide.isActive, true)).orderBy(asc(heroSlide.sortOrder));
  const all = await db.select({ id: heroSlide.id }).from(heroSlide).limit(1);
  if (all.length === 0) return builtIn; // brand-new shop: show the defaults
  return rows.map((r) => ({
    id: r.id,
    layout: r.layout,
    tone: r.tone === "light" ? "light" : "dark",
    image: r.image,
    alt: r.alt,
    focus: r.focus ?? undefined,
    eyebrow: r.eyebrow,
    title: r.title,
    titleOutline: r.titleOutline ?? undefined,
    backdropWord: r.backdropWord ?? undefined,
    name: r.name ?? undefined,
    tagline: r.tagline ?? undefined,
    cta: { label: r.ctaLabel, href: r.ctaHref },
    badge: r.badge ?? undefined,
  }));
}
