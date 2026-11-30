"use server";

import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { order, orderItem, product, productCollection, productImage, productVariant, formatOrderNumber } from "@/db/schema";
import { priceProduct } from "@/lib/pricing";
import { loadLivePromotions } from "@/lib/promotions/store";
import { getSession } from "@/lib/session";

const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .refine((v) => /^(\+?233|0)\d{9}$/.test(v), "Enter a valid Ghana phone number, e.g. 024 123 4567");

const checkoutInput = z.object({
  customerName: z.string().trim().min(2, "Enter your full name").max(120),
  phone,
  whatsapp: phone,
  email: z.union([z.literal(""), z.email("Enter a valid email")]).optional(),
  region: z.string().trim().min(2, "Choose your region").max(60),
  city: z.string().trim().min(2, "Enter your town or city").max(80),
  address: z.string().trim().min(5, "Enter a delivery address or landmark").max(400),
  notes: z.string().trim().max(500).optional(),
  items: z
    .array(z.object({ variantId: z.uuid(), qty: z.number().int().min(1).max(50) }))
    .min(1, "Your bag is empty")
    .max(50),
});

export type CheckoutInput = z.input<typeof checkoutInput>;
export type CheckoutResult =
  | { ok: true; number: string; id: string }
  | { ok: false; error: string; field?: string; stockIssues?: { variantId: string; available: number }[] };

export async function placeOrder(raw: CheckoutInput): Promise<CheckoutResult> {
  const parsed = checkoutInput.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue.message, field: String(issue.path[0] ?? "") };
  }
  const input = parsed.data;
  const session = await getSession();

  // merge duplicate lines
  const wanted = new Map<string, number>();
  for (const i of input.items) wanted.set(i.variantId, (wanted.get(i.variantId) ?? 0) + i.qty);

  try {
    const result = await db.transaction(async (tx) => {
      // Fresh prices and stock from the database. Never trust the browser's numbers.
      const rows = await tx
        .select({
          variantId: productVariant.id,
          stock: productVariant.stock,
          size: productVariant.size,
          colour: productVariant.colour,
          productId: product.id,
          name: product.name,
          slug: product.slug,
          price: product.price,
          salePrice: product.salePrice,
          categoryId: product.categoryId,
          status: product.status,
          soldOut: product.soldOut,
          image: sql<string | null>`(select ${productImage.url} from ${productImage} where ${productImage.productId} = ${product.id} order by ${productImage.sortOrder} limit 1)`,
        })
        .from(productVariant)
        .innerJoin(product, eq(product.id, productVariant.productId))
        .where(inArray(productVariant.id, [...wanted.keys()]))
        .for("update", { of: productVariant });

      const issues: { variantId: string; available: number }[] = [];
      for (const [variantId, qty] of wanted) {
        const r = rows.find((x) => x.variantId === variantId);
        const available = !r || r.status !== "active" || r.soldOut ? 0 : r.stock;
        if (available < qty) issues.push({ variantId, available });
      }
      if (issues.length) return { stockIssues: issues } as const;

      // Take stock (guarded so it can never go negative)
      for (const [variantId, qty] of wanted) {
        const updated = await tx
          .update(productVariant)
          .set({ stock: sql`${productVariant.stock} - ${qty}` })
          .where(and(eq(productVariant.id, variantId), gte(productVariant.stock, qty)))
          .returning({ id: productVariant.id });
        if (!updated.length) throw new Error("STOCK_RACE");
      }

      // Price with the campaigns live right now: same function the shop displays with
      const productIds = [...new Set(rows.map((r) => r.productId))];
      const [promos, links] = await Promise.all([
        loadLivePromotions(),
        tx.select().from(productCollection).where(inArray(productCollection.productId, productIds)),
      ]);
      const lines = [...wanted].map(([variantId, qty]) => {
        const r = rows.find((x) => x.variantId === variantId)!;
        const collectionIds = links.filter((l) => l.productId === r.productId).map((l) => l.collectionId);
        const { finalPrice } = priceProduct({ price: r.price, salePrice: r.salePrice, categoryId: r.categoryId, collectionIds }, promos);
        return { r, qty, unit: finalPrice };
      });
      const subtotal = lines.reduce((a, l) => a + l.unit * l.qty, 0);
      const deliveryFee = 0; // confirmed with the customer until delivery zones are set up
      const discount = 0; // discount codes: coming next

      const [o] = await tx
        .insert(order)
        .values({
          userId: session?.user.id ?? null,
          customerName: input.customerName,
          phone: input.phone,
          whatsapp: input.whatsapp,
          email: input.email || null,
          region: input.region,
          city: input.city,
          address: input.address,
          notes: input.notes || null,
          subtotal,
          discount,
          deliveryFee,
          total: subtotal - discount + deliveryFee,
        })
        .returning({ id: order.id, number: order.number });

      await tx.insert(orderItem).values(
        lines.map(({ r, qty, unit }) => ({
          orderId: o.id,
          productId: r.productId,
          variantId: r.variantId,
          name: r.name,
          slug: r.slug,
          image: r.image,
          size: r.size,
          colour: r.colour,
          unitPrice: unit,
          quantity: qty,
        })),
      );
      return { order: o } as const;
    });

    if ("stockIssues" in result) {
      return { ok: false, error: "Some items in your bag just sold out or have fewer left. We’ve updated your bag.", stockIssues: result.stockIssues };
    }
    updateTag("catalog"); // stock changed
    // TODO(payments/messaging): start payment + WhatsApp notifications here once providers are chosen.
    return { ok: true, number: formatOrderNumber(result.order.number), id: result.order.id };
  } catch (err) {
    if ((err as Error).message === "STOCK_RACE") {
      return { ok: false, error: "Someone just bought the last one. Please review your bag and try again." };
    }
    console.error("placeOrder failed", err);
    return { ok: false, error: "We couldn’t place your order. Please try again." };
  }
}
