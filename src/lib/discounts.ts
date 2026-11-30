import "server-only";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { discountCode } from "@/db/schema";
import { formatMoney } from "@/lib/money";

export type DiscountRow = typeof discountCode.$inferSelect;

export const normaliseCode = (code: string) => code.trim().toUpperCase().replace(/\s+/g, "");

/** Amount off a basket (pesewas). Never more than the basket. */
export function discountAmount(d: Pick<DiscountRow, "type" | "value">, subtotal: number) {
  const raw = d.type === "percent" ? Math.round((subtotal * d.value) / 100) : d.value;
  return Math.min(raw, subtotal);
}

/** Why a code can't be used right now, or null if it can. */
export function codeProblem(d: DiscountRow | undefined, subtotal: number, now = new Date()): string | null {
  if (!d || !d.isActive) return "That code isn’t valid";
  if (d.startsAt && d.startsAt > now) return "That code isn’t active yet";
  if (d.endsAt && d.endsAt <= now) return "That code has expired";
  if (d.maxUses != null && d.usedCount >= d.maxUses) return "That code has been fully used";
  if (d.minSubtotal != null && subtotal < d.minSubtotal) return `Spend ${formatMoney(d.minSubtotal)} or more to use this code`;
  return null;
}

export async function findCode(code: string, tx: Pick<typeof db, "select"> = db) {
  const [row] = await tx.select().from(discountCode).where(eq(discountCode.code, normaliseCode(code))).limit(1);
  return row;
}

/** Give a use back when an order is cancelled or expires. */
export async function releaseCodeUse(code: string | null, tx: Pick<typeof db, "update"> = db) {
  if (!code) return;
  await tx
    .update(discountCode)
    .set({ usedCount: sql`greatest(${discountCode.usedCount} - 1, 0)` })
    .where(eq(discountCode.code, code));
}

/** Human summary: "10% off", "GH₵ 50.00 off" */
export function describeDiscount(d: Pick<DiscountRow, "type" | "value">) {
  return d.type === "percent" ? `${d.value}% off` : `${formatMoney(d.value)} off`;
}
