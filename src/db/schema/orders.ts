// Orders. Line items snapshot name/price/size/colour so history survives product edits or deletion.
import { relations, sql } from "drizzle-orm";
import { check, index, integer, pgEnum, pgTable, serial, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { product, productVariant } from "./catalog";

export const orderStatus = pgEnum("order_status", ["pending", "processing", "dispatched", "delivered", "cancelled"]);
export const paymentStatus = pgEnum("payment_status", ["unpaid", "paid", "refunded"]);

export const order = pgTable(
  "order",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Human-friendly running number, shown as RC-001024 */
    number: serial("number").notNull().unique(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    status: orderStatus("status").notNull().default("pending"),
    paymentStatus: paymentStatus("payment_status").notNull().default("unpaid"),
    /** Filled in when a payment provider is connected (Paystack / Hubtel). */
    paymentMethod: text("payment_method"),
    paymentReference: text("payment_reference"),
    /** When payment was confirmed (Paystack verify or webhook) */
    paidAt: timestamp("paid_at", { withTimezone: true }),
    /** When the "paid" emails went out: makes notifications send exactly once */
    notifiedAt: timestamp("notified_at", { withTimezone: true }),
    /** Note for the shop team, e.g. "paid after reservation expired: check stock" */
    internalNote: text("internal_note"),
    customerName: text("customer_name").notNull(),
    phone: text("phone").notNull(),
    whatsapp: text("whatsapp").notNull(),
    email: text("email"),
    region: text("region").notNull(),
    city: text("city").notNull(),
    address: text("address").notNull(),
    notes: text("notes"),
    subtotal: integer("subtotal").notNull(),
    discount: integer("discount").notNull().default(0),
    /** Discount code used, e.g. REBORN10 */
    discountCode: text("discount_code"),
    deliveryFee: integer("delivery_fee").notNull().default(0),
    total: integer("total").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index("order_status_idx").on(t.status), index("order_created_idx").on(t.createdAt), check("order_total_nonnegative", sql`${t.total} >= 0`)],
);

export const orderItem = pgTable(
  "order_item",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => order.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => product.id, { onDelete: "set null" }),
    variantId: uuid("variant_id").references(() => productVariant.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    slug: text("slug"),
    image: text("image"),
    size: text("size").notNull().default(""),
    colour: text("colour").notNull().default(""),
    unitPrice: integer("unit_price").notNull(),
    quantity: integer("quantity").notNull(),
  },
  (t) => [index("order_item_order_idx").on(t.orderId), index("order_item_product_idx").on(t.productId), check("order_item_qty_positive", sql`${t.quantity} > 0`)],
);

export const orderRelations = relations(order, ({ many }) => ({ items: many(orderItem) }));
export const orderItemRelations = relations(orderItem, ({ one }) => ({
  order: one(order, { fields: [orderItem.orderId], references: [order.id] }),
}));

export const formatOrderNumber = (n: number) => `RC-${String(n).padStart(6, "0")}`;
