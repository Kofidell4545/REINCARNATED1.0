"use server";

import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { discountCode, order, orderItem, product, productCollection, productImage, productVariant, formatOrderNumber } from "@/db/schema";
import { codeProblem, describeDiscount, discountAmount, findCode } from "@/lib/discounts";
import { deliveryFeeFor, deliveryUnpriced } from "@/lib/settings";
import { loadSettings } from "@/lib/settings-store";
import { priceProduct } from "@/lib/pricing";
import { loadLivePromotions } from "@/lib/promotions/store";
import { getSession } from "@/lib/session";
import { releaseExpiredOrders, startPayment } from "@/lib/orders/payments";
import { paystackEnabled } from "@/lib/paystack";

const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .refine((v) => /^(\+?233|0)\d{9}$/.test(v), "Enter a valid Ghana phone number, e.g. 024 123 4567");

const checkoutInput = z.object({
  customerName: z.string().trim().min(2, "Enter your full name").max(120),
  phone,
  whatsapp: phone,
  // Required: Paystack sends the payment receipt here, and so do we
  email: z.email("Enter a valid email for your receipt"),
  region: z.string().trim().min(2, "Choose your region").max(60),
  city: z.string().trim().min(2, "Enter your town or city").max(80),
  address: z.string().trim().min(5, "Enter a delivery address or landmark").max(400),
  notes: z.string().trim().max(500).optional(),
  discountCode: z.string().trim().max(40).optional(),
  items: z
    .array(z.object({ variantId: z.uuid(), qty: z.number().int().min(1).max(50) }))
    .min(1, "Your bag is empty")
    .max(50),
});

export type CheckoutInput = z.input<typeof checkoutInput>;
export type CheckoutResult =
  | { ok: true; number: string; id: string; payUrl: string | null }
  | { ok: false; error: string; field?: string; stockIssues?: { variantId: string; available: number }[] };


type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Current prices (with live campaigns) and stock for the basket. The one pricing path for quotes and orders. */
async function basketLines(tx: Tx | typeof db, wanted: Map<string, number>, lock: boolean) {
  if (wanted.size === 0) return { rows: [], lines: [], subtotal: 0 };
  const base = tx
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
    .where(inArray(productVariant.id, [...wanted.keys()]));
  const rows = await (lock ? base.for("update", { of: productVariant }) : base);
  // Price with the campaigns live right now: same function the shop displays with
  const productIds = [...new Set(rows.map((r) => r.productId))];
  const [promos, links] = await Promise.all([
    loadLivePromotions(),
    productIds.length ? tx.select().from(productCollection).where(inArray(productCollection.productId, productIds)) : Promise.resolve([]),
  ]);
  const lines = [...wanted].map(([variantId, qty]) => {
    const r = rows.find((x) => x.variantId === variantId);
    if (!r) return null;
    const collectionIds = links.filter((l) => l.productId === r.productId).map((l) => l.collectionId);
    const { finalPrice } = priceProduct({ price: r.price, salePrice: r.salePrice, categoryId: r.categoryId, collectionIds }, promos);
    return { r, qty, unit: finalPrice };
  }).filter((l) => l !== null);
  const subtotal = lines.reduce((a, l) => a + l.unit * l.qty, 0);
  return { rows, lines: lines as { r: (typeof rows)[number]; qty: number; unit: number }[], subtotal };
}

export async function placeOrder(raw: CheckoutInput): Promise<CheckoutResult> {
  const parsed = checkoutInput.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue.message, field: String(issue.path[0] ?? "") };
  }
  const input = parsed.data;
  const session = await getSession();
  // Free up stock held by abandoned payments before checking availability
  await releaseExpiredOrders().catch((err) => console.error("releaseExpiredOrders failed", err));

  // merge duplicate lines
  const wanted = new Map<string, number>();
  for (const i of input.items) wanted.set(i.variantId, (wanted.get(i.variantId) ?? 0) + i.qty);

  try {
    const result = await db.transaction(async (tx) => {
      // Fresh prices and stock from the database (rows locked). Never trust the browser's numbers.
      const { rows, lines, subtotal } = await basketLines(tx, wanted, true);

      const issues: { variantId: string; available: number }[] = [];
      for (const [variantId, qty] of wanted) {
        const r = rows.find((x) => x.variantId === variantId);
        const available = !r || r.status !== "active" || r.soldOut ? 0 : r.stock;
        if (available < qty) issues.push({ variantId, available });
      }
      if (issues.length) return { stockIssues: issues } as const;


      // Discount code: checked and its use counted BEFORE any stock is taken (a bad code changes nothing)
      let discount = 0;
      let codeUsed: string | null = null;
      if (input.discountCode) {
        const code = await findCode(input.discountCode, tx);
        const problem = codeProblem(code, subtotal);
        if (problem || !code) return { codeError: problem ?? "That code isn’t valid" } as const;
        const claimed = await tx
          .update(discountCode)
          .set({ usedCount: sql`${discountCode.usedCount} + 1` })
          .where(and(eq(discountCode.id, code.id), sql`(${discountCode.maxUses} is null or ${discountCode.usedCount} < ${discountCode.maxUses})`))
          .returning({ id: discountCode.id });
        if (!claimed.length) return { codeError: "That code has been fully used" } as const;
        discount = discountAmount(code, subtotal);
        codeUsed = code.code;
      }
      const settings = await loadSettings();
      const deliveryFee = deliveryFeeFor(settings.delivery, input.region, subtotal - discount);

      // Take stock (guarded so it can never go negative)
      for (const [variantId, qty] of wanted) {
        const updated = await tx
          .update(productVariant)
          .set({ stock: sql`${productVariant.stock} - ${qty}` })
          .where(and(eq(productVariant.id, variantId), gte(productVariant.stock, qty)))
          .returning({ id: productVariant.id });
        if (!updated.length) throw new Error("STOCK_RACE");
      }


      const [o] = await tx
        .insert(order)
        .values({
          userId: session?.user.id ?? null,
          customerName: input.customerName,
          phone: input.phone,
          whatsapp: input.whatsapp,
          email: input.email,
          region: input.region,
          city: input.city,
          address: input.address,
          notes: input.notes || null,
          subtotal,
          discount,
          discountCode: codeUsed,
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

    if ("codeError" in result) return { ok: false, error: result.codeError!, field: "discountCode" };
    if ("stockIssues" in result) {
      return { ok: false, error: "Some items in your bag just sold out or have fewer left. We’ve updated your bag.", stockIssues: result.stockIssues };
    }
    updateTag("catalog"); // stock changed
    const number = formatOrderNumber(result.order.number);
    if (!paystackEnabled()) return { ok: true, number, id: result.order.id, payUrl: null };
    // Order saved and stock reserved: now send the customer to Paystack. If that fails, the
    // order page offers "Complete payment" so the order isn't lost.
    const pay = await startPayment(result.order.id);
    return { ok: true, number, id: result.order.id, payUrl: pay.ok ? pay.url : null };
  } catch (err) {
    if ((err as Error).message === "STOCK_RACE") {
      return { ok: false, error: "Someone just bought the last one. Please review your bag and try again." };
    }
    console.error("placeOrder failed", err);
    return { ok: false, error: "We couldn’t place your order. Please try again." };
  }
}

/** "Complete payment" on the order page, for an order whose payment wasn't finished. */
export async function resumePayment(orderId: string): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  if (!z.uuid().safeParse(orderId).success) return { ok: false, error: "Order not found" };
  if (!paystackEnabled()) return { ok: false, error: "Online payment isn’t available right now" };
  return startPayment(orderId);
}

export type Quote =
  | {
      ok: true;
      lines: { variantId: string; unit: number; qty: number; available: number }[];
      subtotal: number;
      discount: number;
      discountLabel: string | null;
      codeError: string | null;
      deliveryFee: number;
      deliveryUnpriced: boolean;
      total: number;
    }
  | { ok: false };

/** Live totals for the checkout summary: same prices, discount and delivery rules as placeOrder. Writes nothing. */
export async function quoteCheckout(input: { items: { variantId: string; qty: number }[]; region: string; discountCode?: string }): Promise<Quote> {
  const items = z.array(z.object({ variantId: z.uuid(), qty: z.number().int().min(1).max(50) })).max(50).safeParse(input.items);
  if (!items.success) return { ok: false };
  const wanted = new Map<string, number>();
  for (const i of items.data) wanted.set(i.variantId, (wanted.get(i.variantId) ?? 0) + i.qty);
  const [{ lines, subtotal }, settings] = await Promise.all([basketLines(db, wanted, false), loadSettings()]);

  let discount = 0;
  let discountLabel: string | null = null;
  let codeError: string | null = null;
  if (input.discountCode?.trim()) {
    const code = await findCode(input.discountCode);
    codeError = codeProblem(code, subtotal);
    if (!codeError && code) {
      discount = discountAmount(code, subtotal);
      discountLabel = `${code.code} · ${describeDiscount(code)}`;
    }
  }
  const deliveryFee = deliveryFeeFor(settings.delivery, String(input.region ?? ""), subtotal - discount);
  return {
    ok: true,
    lines: lines.map((l) => ({ variantId: l.r.variantId, unit: l.unit, qty: l.qty, available: l.r.status === "active" && !l.r.soldOut ? l.r.stock : 0 })),
    subtotal,
    discount,
    discountLabel,
    codeError,
    deliveryFee,
    deliveryUnpriced: deliveryUnpriced(settings.delivery),
    total: subtotal - discount + deliveryFee,
  };
}
