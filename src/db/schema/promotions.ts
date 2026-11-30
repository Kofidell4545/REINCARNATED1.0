// Seasonal campaigns: Black Friday, Christmas, Easter… A campaign can discount prices,
// add a themed slide to the homepage hero and show an announcement bar, between two dates.
import { sql } from "drizzle-orm";
import { boolean, check, index, integer, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const promotionScope = pgEnum("promotion_scope", ["all", "category", "collection"]);

export const promotion = pgTable(
  "promotion",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Internal name, e.g. "Black Friday 2026" */
    name: text("name").notNull(),
    /** Design theme id, see src/lib/promotions/themes.ts */
    theme: text("theme").notNull(),
    headline: text("headline").notNull(),
    subheadline: text("subheadline").notNull().default(""),
    /** Percentage off (1–90). Null = greeting only, no price change. */
    discountPercent: integer("discount_percent"),
    scope: promotionScope("scope").notNull().default("all"),
    /** Category or collection id when scope isn't "all" */
    targetId: uuid("target_id"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    isActive: boolean("is_active").notNull().default(true),
    showInHero: boolean("show_in_hero").notNull().default(true),
    showBar: boolean("show_bar").notNull().default(true),
    /** Announcement bar text; defaults to the headline */
    barMessage: text("bar_message"),
    ctaLabel: text("cta_label").notNull().default("Shop now"),
    ctaHref: text("cta_href").notNull().default("/shop"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("promotion_window_idx").on(t.isActive, t.startsAt, t.endsAt),
    check("promotion_dates", sql`${t.endsAt} > ${t.startsAt}`),
    check("promotion_percent", sql`${t.discountPercent} is null or (${t.discountPercent} between 1 and 90)`),
  ],
);
