// Copies the built-in homepage slides into the database (only if there are none yet).
// Usage: npx tsx scripts/seed-slides.ts
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";
import { heroSlides } from "../src/content/hero";

config({ path: ".env.local" });

async function main() {
  const client = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
  const db = drizzle(client, { schema });
  const existing = await db.select({ id: schema.heroSlide.id }).from(schema.heroSlide).limit(1);
  if (existing.length) {
    console.log("Slides already exist, nothing to do");
  } else {
    await db.insert(schema.heroSlide).values(
      heroSlides
        .filter((s) => s.layout !== "promo")
        .map((s, i) => ({
          sortOrder: i,
          layout: s.layout as "campaign" | "product",
          tone: s.tone,
          image: s.image,
          alt: s.alt,
          focus: s.focus ?? null,
          eyebrow: s.eyebrow,
          title: s.title,
          titleOutline: s.titleOutline ?? null,
          backdropWord: s.backdropWord ?? null,
          name: s.name ?? null,
          tagline: s.tagline ?? null,
          ctaLabel: s.cta.label,
          ctaHref: s.cta.href,
          badge: s.badge ?? null,
        })),
    );
    console.log(`✓ ${heroSlides.length} slides copied into the database`);
  }
  await client.end();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
