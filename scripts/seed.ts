// Seeds starter categories and the first products as DRAFTS (price 0, stock 0).
// Safe to run more than once: existing rows (by slug) are left alone.
// Usage: npm run db:seed
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";

config({ path: ".env.local" });

const client = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
const db = drizzle(client, { schema });
const { category, product, productImage, productVariant } = schema;

const slugify = (s: string) => s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const categories = ["T-Shirts", "Jerseys", "Shorts", "Jorts", "Trousers", "Ladies", "Accessories"];
const TOPS = ["S", "M", "L", "XL", "XXL"];

const products = [
  {
    name: "Camo Jersey No. 08",
    category: "Jerseys",
    description: "Orange and green camo jersey with the Reincarnated chest logo and No. 08 detail.",
    colours: [{ name: "Orange Camo", hex: "#e8742a" }],
    image: "/studio/camo-jersey-crew-studio.jpg",
    size: [2400, 3000],
  },
  {
    name: "P.U.S.H. Tee",
    category: "T-Shirts",
    description:
      "White tee. Front: vertical Reincarnated script. Back: “Pray Until Something Happens” in distressed red, with “Submit yourselves to God. Resist the devil.”",
    colours: [{ name: "White", hex: "#f7f7f5" }],
    image: "/hero/push-tee-white.webp",
    size: [1254, 1254],
  },
  {
    name: "Est. 2025 Layered Tee",
    category: "T-Shirts",
    description: "Black tee with the blackletter Reincarnated est. 2025 logo, layered over urban camo long sleeves.",
    colours: [{ name: "Black / Urban Camo", hex: "#1a1a1a" }],
    image: "/hero/est-2025-layered-longsleeve.webp",
    size: [1254, 1254],
  },
];

async function main() {
  const catIds = new Map<string, string>();
  for (const [i, name] of categories.entries()) {
    const slug = slugify(name);
    const [row] = await db
      .insert(category)
      .values({ name, slug, sortOrder: i })
      .onConflictDoUpdate({ target: category.slug, set: { slug } }) // no-op update to return the id
      .returning({ id: category.id });
    catIds.set(name, row.id);
  }
  console.log(`✓ ${categories.length} categories`);

  let created = 0;
  for (const p of products) {
    const slug = slugify(p.name);
    const exists = await db.query.product.findFirst({ where: (t, { eq }) => eq(t.slug, slug) });
    if (exists) continue;
    await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(product)
        .values({
          name: p.name,
          slug,
          description: p.description,
          categoryId: catIds.get(p.category)!,
          status: "draft",
          price: 0,
          sizes: TOPS,
          colours: p.colours,
          isNewArrival: true,
        })
        .returning({ id: product.id });
      await tx.insert(productImage).values({ productId: row.id, url: p.image, alt: p.name, width: p.size[0], height: p.size[1] });
      await tx.insert(productVariant).values(TOPS.flatMap((size) => p.colours.map((c) => ({ productId: row.id, size, colour: c.name, stock: 0 }))));
    });
    created++;
  }
  console.log(`✓ ${created} new draft products (${products.length - created} already existed)`);
  await client.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
