// Shop content the admin manages: store settings, discount codes, homepage slides.
import { sql } from "drizzle-orm";
import { boolean, check, integer, jsonb, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/** Single-row table holding all store settings as JSON (validated in src/lib/settings.ts). */
export const storeSettings = pgTable("store_settings", {
  id: integer("id").primaryKey().default(1),
  data: jsonb("data").notNull().default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const discountType = pgEnum("discount_type", ["percent", "fixed"]);

export const discountCode = pgTable(
  "discount_code",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Stored uppercase, e.g. REBORN10 */
    code: text("code").notNull().unique(),
    description: text("description").notNull().default(""),
    type: discountType("type").notNull(),
    /** Percent (1–90) or a fixed amount in pesewas */
    value: integer("value").notNull(),
    /** Minimum basket (pesewas) before the code works */
    minSubtotal: integer("min_subtotal"),
    /** Total uses allowed across all customers; null = unlimited */
    maxUses: integer("max_uses"),
    usedCount: integer("used_count").notNull().default(0),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("discount_value_positive", sql`${t.value} > 0`),
    check("discount_percent_range", sql`${t.type} <> 'percent' or ${t.value} <= 90`),
    check("discount_used_nonnegative", sql`${t.usedCount} >= 0`),
  ],
);

export const heroLayout = pgEnum("hero_layout", ["campaign", "product"]);

/** Homepage slideshow slides (campaign slides are added automatically from Campaigns). */
export const heroSlide = pgTable("hero_slide", {
  id: uuid("id").primaryKey().defaultRandom(),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  layout: heroLayout("layout").notNull(),
  tone: text("tone").notNull().default("dark"),
  image: text("image").notNull(),
  alt: text("alt").notNull().default(""),
  focus: text("focus"),
  eyebrow: text("eyebrow").notNull().default(""),
  title: text("title").notNull(),
  titleOutline: text("title_outline"),
  backdropWord: text("backdrop_word"),
  name: text("name"),
  tagline: text("tagline"),
  ctaLabel: text("cta_label").notNull().default("Shop now"),
  ctaHref: text("cta_href").notNull().default("/shop"),
  badge: text("badge"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});
