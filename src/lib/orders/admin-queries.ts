import "server-only";
import { and, count, desc, eq, gte, ilike, or, sql, sum, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { order, orderItem, product, productVariant } from "@/db/schema";

export type OrderFilter = "all" | "to-fulfil" | "awaiting-payment" | "dispatched" | "delivered" | "cancelled";

const filterWhere: Record<OrderFilter, SQL | undefined> = {
  all: undefined,
  "to-fulfil": and(eq(order.paymentStatus, "paid"), eq(order.status, "processing")),
  "awaiting-payment": and(eq(order.paymentStatus, "unpaid"), eq(order.status, "pending")),
  dispatched: eq(order.status, "dispatched"),
  delivered: eq(order.status, "delivered"),
  cancelled: eq(order.status, "cancelled"),
};

export async function listOrders({ filter, q }: { filter: OrderFilter; q?: string }) {
  const where: SQL[] = [];
  const f = filterWhere[filter];
  if (f) where.push(f);
  if (q) {
    const num = Number(q.replace(/\D/g, ""));
    where.push(
      or(ilike(order.customerName, `%${q}%`), ilike(order.phone, `%${q.replace(/\s/g, "")}%`), ilike(order.email, `%${q}%`), num ? eq(order.number, num) : undefined)!,
    );
  }
  return db
    .select({
      id: order.id,
      number: order.number,
      createdAt: order.createdAt,
      customerName: order.customerName,
      phone: order.phone,
      city: order.city,
      region: order.region,
      total: order.total,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      internalNote: order.internalNote,
      items: sql<number>`(select coalesce(sum(oi.quantity),0) from "order_item" oi where oi.order_id = "order"."id")`.mapWith(Number),
    })
    .from(order)
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(order.createdAt))
    .limit(200);
}

export async function orderCounts() {
  const rows = await Promise.all(
    (Object.keys(filterWhere) as OrderFilter[]).map(async (k) => {
      const [{ n }] = await db.select({ n: count() }).from(order).where(filterWhere[k]);
      return [k, n] as const;
    }),
  );
  return Object.fromEntries(rows) as Record<OrderFilter, number>;
}

export async function getAdminOrder(id: string) {
  return db.query.order.findFirst({ where: eq(order.id, id), with: { items: true } });
}

/** Numbers for the admin overview. Revenue counts paid orders only. */
export async function overviewStats() {
  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000);
  const paid30 = and(eq(order.paymentStatus, "paid"), gte(order.paidAt, since));
  const [[rev], [toFulfil], [awaiting], [customers], [activeProducts], lowStock, topProducts, recent] = await Promise.all([
    db.select({ total: sum(order.total).mapWith(Number), n: count() }).from(order).where(paid30),
    db.select({ n: count() }).from(order).where(filterWhere["to-fulfil"]),
    db.select({ n: count() }).from(order).where(filterWhere["awaiting-payment"]),
    db.select({ n: sql<number>`count(distinct ${order.phone})`.mapWith(Number) }).from(order).where(eq(order.paymentStatus, "paid")),
    db.select({ n: count() }).from(product).where(eq(product.status, "active")),
    db
      .select({ name: product.name, id: product.id, size: productVariant.size, colour: productVariant.colour, stock: productVariant.stock })
      .from(productVariant)
      .innerJoin(product, eq(product.id, productVariant.productId))
      .where(and(eq(product.status, "active"), sql`${productVariant.stock} <= 2`))
      .orderBy(productVariant.stock)
      .limit(8),
    db
      .select({ name: orderItem.name, units: sum(orderItem.quantity).mapWith(Number), revenue: sql<number>`sum(${orderItem.quantity} * ${orderItem.unitPrice})`.mapWith(Number) })
      .from(orderItem)
      .innerJoin(order, eq(order.id, orderItem.orderId))
      .where(paid30)
      .groupBy(orderItem.name)
      .orderBy(desc(sum(orderItem.quantity)))
      .limit(5),
    listOrders({ filter: "all" }).then((r) => r.slice(0, 6)),
  ]);
  return {
    revenue30: rev.total ?? 0,
    paidOrders30: rev.n,
    toFulfil: toFulfil.n,
    awaiting: awaiting.n,
    customers: customers.n,
    activeProducts: activeProducts.n,
    lowStock,
    topProducts,
    recent,
  };
}
