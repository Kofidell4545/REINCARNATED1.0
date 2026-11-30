// Catalogue: categories, collections, products, images, variants (size × colour with stock).
// Money is stored as integer pesewas (GH₵ 1.00 = 100) to avoid rounding errors.
import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/* ───────── Categories (T-Shirts, Jerseys, Shorts …) ───────── */

export const category = pgTable("category", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
});

/* ───────── Collections (campaigns, drops, limited editions) ───────── */

export const collection = pgTable("collection", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  image: text("image"),
  /** Shown in "Featured collections" on the homepage. */
  isFeatured: boolean("is_featured").notNull().default(false),
  /** Limited edition: highlighted with a badge. */
  isLimited: boolean("is_limited").notNull().default(false),
  /** Drop date. In the future = "coming soon"; past = live drop. */
  dropAt: timestamp("drop_at", { withTimezone: true }),
  isVisible: boolean("is_visible").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
});

/* ───────── Products ───────── */

export const productStatus = pgEnum("product_status", ["draft", "active", "archived"]);

export type ProductColour = { name: string; hex: string };

export const product = pgTable(
  "product",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description").notNull().default(""),
    categoryId: uuid("category_id").references(() => category.id, { onDelete: "set null" }),
    status: productStatus("status").notNull().default("draft"),
    /** Regular price in pesewas. */
    price: integer("price").notNull(),
    /** Sale price in pesewas. When set and lower than price, the product is on sale. */
    salePrice: integer("sale_price"),
    /** Ordered size labels, e.g. ["S","M","L","XL","XXL"]. Empty = no size option. */
    sizes: text("sizes").array().notNull().default(sql`'{}'::text[]`),
    /** Colours, e.g. [{ name: "Black", hex: "#0a0a0a" }]. Empty = no colour option. */
    colours: jsonb("colours").$type<ProductColour[]>().notNull().default([]),
    isNewArrival: boolean("is_new_arrival").notNull().default(false),
    isFeatured: boolean("is_featured").notNull().default(false),
    isLimited: boolean("is_limited").notNull().default(false),
    /** Manual override: show as sold out regardless of stock. */
    soldOut: boolean("sold_out").notNull().default(false),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("product_category_idx").on(t.categoryId),
    index("product_status_idx").on(t.status),
    check("product_price_positive", sql`${t.price} >= 0`),
    check("product_sale_price_positive", sql`${t.salePrice} is null or ${t.salePrice} >= 0`),
  ],
);

export const productImage = pgTable(
  "product_image",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    alt: text("alt").notNull().default(""),
    /** Ties the image to a colour so picking a colour shows its photos. Null = all colours. */
    colour: text("colour"),
    width: integer("width"),
    height: integer("height"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("product_image_product_idx").on(t.productId)],
);

/** One row per size × colour combination, each with its own stock. */
export const productVariant = pgTable(
  "product_variant",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    /** Empty string when the product has no size option. */
    size: text("size").notNull().default(""),
    /** Empty string when the product has no colour option. */
    colour: text("colour").notNull().default(""),
    stock: integer("stock").notNull().default(0),
    sku: text("sku"),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("product_variant_unique").on(t.productId, t.size, t.colour),
    check("product_variant_stock_nonnegative", sql`${t.stock} >= 0`),
  ],
);

export const productCollection = pgTable(
  "product_collection",
  {
    productId: uuid("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    collectionId: uuid("collection_id")
      .notNull()
      .references(() => collection.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.productId, t.collectionId] }), index("product_collection_collection_idx").on(t.collectionId)],
);

/* ───────── Relations (for db.query) ───────── */

export const categoryRelations = relations(category, ({ many }) => ({
  products: many(product),
}));

export const collectionRelations = relations(collection, ({ many }) => ({
  products: many(productCollection),
}));

export const productRelations = relations(product, ({ one, many }) => ({
  category: one(category, { fields: [product.categoryId], references: [category.id] }),
  images: many(productImage),
  variants: many(productVariant),
  collections: many(productCollection),
}));

export const productImageRelations = relations(productImage, ({ one }) => ({
  product: one(product, { fields: [productImage.productId], references: [product.id] }),
}));

export const productVariantRelations = relations(productVariant, ({ one }) => ({
  product: one(product, { fields: [productVariant.productId], references: [product.id] }),
}));

export const productCollectionRelations = relations(productCollection, ({ one }) => ({
  product: one(product, { fields: [productCollection.productId], references: [product.id] }),
  collection: one(collection, { fields: [productCollection.collectionId], references: [collection.id] }),
}));
