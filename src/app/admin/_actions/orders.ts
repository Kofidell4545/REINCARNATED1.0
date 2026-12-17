"use server";

import { and, eq, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { db } from "@/db";
import { order, orderItem, productVariant } from "@/db/schema";
import { releaseCodeUse } from "@/lib/discounts";
import { notifyPaid } from "@/lib/orders/payments";
import { requireAdmin } from "@/lib/session";

type Result = { ok: true } | { ok: false; error: string };

/** Move a paid order along: processing → dispatched → delivered. */
export async function setOrderStatus(id: string, status: "processing" | "dispatched" | "delivered"): Promise<Result> {
  await requireAdmin();
  const [o] = await db.select().from(order).where(eq(order.id, id)).limit(1);
  if (!o) return { ok: false, error: "Order not found" };
  if (o.status === "cancelled") return { ok: false, error: "This order is cancelled" };
  if (o.paymentStatus !== "paid" && status !== "processing") return { ok: false, error: "Mark the order as paid before dispatching it" };
  await db.update(order).set({ status }).where(eq(order.id, id));
  return { ok: true };
}

/** For cash / bank transfer / MoMo sent directly: marks paid and sends the same emails as an online payment. */
export async function markPaidManually(id: string, method: string): Promise<Result> {
  await requireAdmin();
  const updated = await db
    .update(order)
    .set({ paymentStatus: "paid", status: "processing", paymentMethod: method || "Manual", paidAt: new Date() })
    .where(and(eq(order.id, id), eq(order.paymentStatus, "unpaid"), sql`${order.status} <> 'cancelled'`))
    .returning({ id: order.id });
  if (!updated.length) return { ok: false, error: "Only unpaid, active orders can be marked as paid" };
  await notifyPaid(id);
  return { ok: true };
}

/** Cancels an order that hasn't been dispatched and puts its items back in stock. */
export async function cancelOrder(id: string): Promise<Result> {
  await requireAdmin();
  const res = await db.transaction(async (tx) => {
    const [o] = await tx.select().from(order).where(eq(order.id, id)).for("update");
    if (!o) return { ok: false as const, error: "Order not found" };
    if (o.status === "cancelled") return { ok: false as const, error: "Already cancelled" };
    if (o.status === "dispatched" || o.status === "delivered") return { ok: false as const, error: "This order has already shipped" };
    const items = await tx.select().from(orderItem).where(eq(orderItem.orderId, id));
    for (const i of items) {
      if (i.variantId) await tx.update(productVariant).set({ stock: sql`${productVariant.stock} + ${i.quantity}` }).where(eq(productVariant.id, i.variantId));
    }
    await releaseCodeUse(o.discountCode, tx);
    await tx
      .update(order)
      .set({
        status: "cancelled",
        internalNote: o.paymentStatus === "paid" ? "Cancelled after payment: refund the customer from your payment provider’s dashboard." : o.internalNote,
      })
      .where(eq(order.id, id));
    return { ok: true as const };
  });
  if (res.ok) updateTag("catalog"); // stock returned to the shop
  return res;
}
