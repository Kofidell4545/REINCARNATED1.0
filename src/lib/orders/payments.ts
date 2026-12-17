import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, asc, eq, gte, inArray, isNotNull, isNull, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { formatOrderNumber, order, orderItem, productVariant } from "@/db/schema";
import { releaseCodeUse } from "@/lib/discounts";
import { sendEmail } from "@/lib/email/send";
import { loadSettings } from "@/lib/settings-store";
import { adminPaidOrderEmail, customerReceiptEmail, type PaidOrder } from "@/lib/email/templates";
import { checkPayment, createPaymentLink, toCedis } from "@/lib/moolre";
import { paymentProvider, type PaymentProvider } from "@/lib/payment-provider";
import { describeChannel, initializeTransaction, orderIdFrom, verifyTransaction } from "@/lib/paystack";

/** Unpaid online orders hold their stock this long, then it goes back on sale. */
export const RESERVATION_MINUTES = 120;

const appUrl = () => (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:4000").replace(/\/$/, "");

/* ───────────────────────── Start a payment ───────────────────────── */

const MOOLRE_REFERENCE = /^RCM(\d{1,9})-([0-9a-f]{12})([0-9a-f]{12})$/;

/** Ties a Moolre reference to one order id, so an older payment link still finds its order after a retry. */
const referenceCheck = (orderId: string, nonce: string) => createHash("sha256").update(`${orderId}:${nonce}`).digest("hex").slice(0, 12);

export const isMoolreReference = (reference: string) => MOOLRE_REFERENCE.test(reference);

/** New reference per attempt (both providers need unique ones). The RCM prefix marks Moolre payments. */
function newReference(provider: PaymentProvider, o: { id: string; number: number }) {
  if (provider === "paystack") return `RC${o.number}-${randomBytes(4).toString("hex")}`;
  const nonce = randomBytes(6).toString("hex");
  return `RCM${o.number}-${nonce}${referenceCheck(o.id, nonce)}`;
}

/** Opens a hosted checkout for an unpaid order. Returns the URL to send the customer to. */
export async function startPayment(orderId: string): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const provider = paymentProvider();
  if (!provider) return { ok: false, error: "Online payment isn’t available right now" };
  const [o] = await db.select().from(order).where(eq(order.id, orderId)).limit(1);
  if (!o) return { ok: false, error: "Order not found" };
  if (o.paymentStatus === "paid") return { ok: false, error: "This order is already paid" };
  if (o.status === "cancelled") return { ok: false, error: "This order has expired. Please place it again." };
  if (!o.email) return { ok: false, error: "An email address is needed to pay online" };

  const reference = newReference(provider, o);
  try {
    const url = provider === "moolre" ? await startMoolre(o, reference) : await startPaystack(o, o.email, reference);
    await db.update(order).set({ paymentReference: reference }).where(eq(order.id, o.id));
    return { ok: true, url };
  } catch (err) {
    console.error(`${provider} payment start failed`, err);
    return { ok: false, error: "We couldn’t reach the payment provider. Please try again in a moment." };
  }
}

type OrderRow = typeof order.$inferSelect;

async function startMoolre(o: OrderRow, reference: string) {
  const site = appUrl();
  const shopEmail = ((await loadSettings()).notifications.orderEmails || process.env.ADMIN_NOTIFICATION_EMAIL || "").split(",")[0].trim();
  if (!shopEmail) throw new Error("Moolre needs the shop's email: set it in Admin → Settings");
  // The link closes when the stock reservation does
  const minutesLeft = Math.floor((o.createdAt.getTime() + RESERVATION_MINUTES * 60_000 - Date.now()) / 60_000);
  return createPaymentLink({
    businessEmail: shopEmail,
    amount: o.total,
    reference,
    // Moolre doesn't document what it adds to this URL, so it carries our own reference
    redirectUrl: `${site}/checkout/callback?reference=${reference}`,
    callbackUrl: site.startsWith("https://") ? `${site}/api/webhooks/moolre` : undefined,
    expiresInMinutes: Math.max(5, minutesLeft),
    metadata: { order_number: formatOrderNumber(o.number) },
  });
}

async function startPaystack(o: OrderRow, email: string, reference: string) {
  const tx = await initializeTransaction({
    email,
    amount: o.total,
    reference,
    callbackUrl: `${appUrl()}/checkout/callback`,
    metadata: {
      order_id: o.id,
      order_number: formatOrderNumber(o.number),
      custom_fields: [
        { display_name: "Order", variable_name: "order_number", value: formatOrderNumber(o.number) },
        { display_name: "Customer", variable_name: "customer", value: o.customerName },
        { display_name: "Phone", variable_name: "phone", value: o.phone },
      ],
    },
  });
  return tx.authorization_url;
}

/* ───────────────────────── Confirm a payment ───────────────────────── */

export type ConfirmResult = {
  orderId: string | null;
  paid: boolean;
  reason?: string;
  /** The provider has no final answer yet (or couldn't be reached): check again before paying twice */
  unconfirmed?: boolean;
};

type Verified = { orderId: string | null; state: string; pending: boolean; matches: (total: number) => boolean; paidText: string; method: string; paidAt: Date };

async function verify(reference: string): Promise<Verified> {
  if (isMoolreReference(reference)) {
    const tx = await checkPayment(reference);
    return {
      orderId: await orderIdByReference(reference),
      state: tx.state,
      // "Not found" can also mean Moolre hasn't caught up yet, so it isn't a failure either
      pending: tx.state !== "success" && tx.state !== "failed",
      // Moolre may add its fee on top of the price; less than the price is never enough
      matches: (total) => tx.amount !== null && tx.amount >= total,
      paidText: tx.amount === null ? "unknown amount" : `GHS ${toCedis(tx.amount)}`,
      method: "Mobile money (Moolre)",
      paidAt: new Date(),
    };
  }
  const tx = await verifyTransaction(reference);
  return {
    orderId: orderIdFrom(tx) ?? (await orderIdByReference(reference)),
    state: tx.status,
    pending: ["pending", "processing", "queued"].includes(tx.status),
    matches: (total) => tx.currency === "GHS" && tx.amount === total,
    paidText: `${tx.currency} ${tx.amount / 100}`,
    method: describeChannel(tx),
    paidAt: tx.paid_at ? new Date(tx.paid_at) : new Date(),
  };
}

/**
 * Verifies a payment with the provider and, if it really succeeded for the right amount,
 * marks the order paid and sends the emails. Safe to call many times (callback + webhook):
 * the order is marked paid once and emails go out once.
 */
export async function confirmPayment(reference: string): Promise<ConfirmResult> {
  let tx: Verified;
  try {
    tx = await verify(reference);
  } catch (err) {
    console.error("Payment verify failed", reference, err);
    return { orderId: await orderIdByReference(reference), paid: false, reason: "verify_failed", unconfirmed: true };
  }

  const { orderId } = tx;
  if (!orderId) return { orderId: null, paid: false, reason: "unknown_order" };
  if (tx.state !== "success") return { orderId, paid: false, reason: tx.state, unconfirmed: tx.pending };

  const [o] = await db.select().from(order).where(eq(order.id, orderId)).limit(1);
  if (!o) return { orderId: null, paid: false, reason: "unknown_order" };
  if (o.paymentStatus === "paid") {
    if (o.paymentReference !== reference) await noteOnce(o, reference, `Customer paid twice: ${reference} (${tx.paidText}) is a second payment. Refund it.`);
    await notifyPaid(o.id); // no-op if already sent
    return { orderId, paid: true };
  }
  // The money must cover the order, in cedis
  if (!tx.matches(o.total)) {
    console.error("Payment amount mismatch", { reference, orderId, paid: tx.paidText, expected: o.total });
    await noteOnce(o, reference, `Payment ${reference} did not match the order (${tx.paidText} vs GHS ${o.total / 100}). Check it with the payment provider.`);
    return { orderId, paid: false, reason: "amount_mismatch" };
  }

  await markPaid(o.id, reference, tx.method, tx.paidAt);
  await notifyPaid(o.id);
  return { orderId, paid: true };
}

/** Adds a note for the shop team, keeping earlier notes and skipping repeats for the same payment. */
async function noteOnce(o: OrderRow, reference: string, note: string) {
  if (o.internalNote?.includes(reference)) return;
  await db.update(order).set({ internalNote: [o.internalNote, note].filter(Boolean).join("\n") }).where(eq(order.id, o.id));
}

async function orderIdByReference(reference: string) {
  const m = MOOLRE_REFERENCE.exec(reference);
  if (m) {
    const [o] = await db.select({ id: order.id }).from(order).where(eq(order.number, Number(m[1]))).limit(1);
    return o && referenceCheck(o.id, m[2]) === m[3] ? o.id : null;
  }
  const [row] = await db.select({ id: order.id }).from(order).where(eq(order.paymentReference, reference)).limit(1);
  return row?.id ?? null;
}

async function markPaid(orderId: string, reference: string, method: string, paidAt: Date) {
  await db.transaction(async (tx) => {
    const [o] = await tx.select().from(order).where(eq(order.id, orderId)).for("update");
    if (!o || o.paymentStatus === "paid") return;

    let note: string | null = o.internalNote;
    if (o.status === "cancelled") {
      // Paid after the reservation expired and stock was released: take it again if it's still there
      const items = await tx.select().from(orderItem).where(eq(orderItem.orderId, orderId));
      const short: string[] = [];
      for (const i of items) {
        if (!i.variantId) continue;
        const ok = await tx
          .update(productVariant)
          .set({ stock: sql`${productVariant.stock} - ${i.quantity}` })
          .where(and(eq(productVariant.id, i.variantId), gte(productVariant.stock, i.quantity)))
          .returning({ id: productVariant.id });
        if (!ok.length) short.push(`${i.name} ${[i.colour, i.size].filter(Boolean).join(" ")}`.trim());
      }
      note = short.length
        ? `Paid after the 2-hour reservation expired, and these are no longer in stock: ${short.join(", ")}. Contact the customer.`
        : "Paid after the 2-hour reservation expired. Stock was re-reserved successfully.";
    }

    await tx
      .update(order)
      .set({ paymentStatus: "paid", status: "processing", paymentReference: reference, paymentMethod: method, paidAt, internalNote: note })
      .where(eq(order.id, orderId));
  });
}

/** Sends the "paid" emails exactly once per order (claims the order first, then sends). */
export async function notifyPaid(orderId: string) {
  const [claimed] = await db
    .update(order)
    .set({ notifiedAt: new Date() })
    .where(and(eq(order.id, orderId), eq(order.paymentStatus, "paid"), isNull(order.notifiedAt)))
    .returning();
  if (!claimed) return;

  const items = await db.select().from(orderItem).where(eq(orderItem.orderId, orderId)).orderBy(asc(orderItem.name));
  const data: PaidOrder = { ...claimed, number: formatOrderNumber(claimed.number), items };

  // Admin → Settings → New-order notifications (falls back to the ADMIN_NOTIFICATION_EMAIL env var)
  const configured = (await loadSettings()).notifications.orderEmails || process.env.ADMIN_NOTIFICATION_EMAIL || "";
  const admins = configured
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const jobs: Promise<unknown>[] = [];
  if (admins.length) jobs.push(sendEmail({ to: admins, ...adminPaidOrderEmail(data), replyTo: claimed.email ?? undefined }));
  else console.warn("No notification email set (Admin → Settings): no shop email sent for", data.number);
  // Resend's shared test sender (onboarding@resend.dev) can only reach the account owner's inbox,
  // so customer receipts start once a verified domain is set in EMAIL_FROM.
  const sharedSender = /@resend\.dev>?\s*$/i.test(process.env.EMAIL_FROM ?? "");
  if (claimed.email && !sharedSender) jobs.push(sendEmail({ to: claimed.email, ...customerReceiptEmail(data) }));
  else if (claimed.email) console.info(`[email] customer receipt for ${data.number} skipped: verify a domain in Resend and set EMAIL_FROM to enable receipts`);

  const results = await Promise.allSettled(jobs);
  for (const r of results) {
    if (r.status === "rejected" || (r.status === "fulfilled" && !(r.value as { ok: boolean }).ok)) {
      console.error("Order email failed", data.number, r.status === "rejected" ? r.reason : r.value);
    }
  }
}

/* ───────────────────────── Release abandoned orders ───────────────────────── */

/**
 * Cancels online orders left unpaid for longer than the reservation window and puts their stock back.
 * Runs on every checkout and from the scheduled job. Orders without a payment attempt are left alone.
 */
export async function releaseExpiredOrders(): Promise<number> {
  const cutoff = new Date(Date.now() - RESERVATION_MINUTES * 60_000);
  return db.transaction(async (tx) => {
    const expired = await tx
      .select({ id: order.id, discountCode: order.discountCode })
      .from(order)
      .where(and(eq(order.status, "pending"), eq(order.paymentStatus, "unpaid"), isNotNull(order.paymentReference), lt(order.createdAt, cutoff)))
      .for("update", { skipLocked: true });
    if (!expired.length) return 0;
    const ids = expired.map((e) => e.id);
    const items = await tx.select().from(orderItem).where(inArray(orderItem.orderId, ids));
    for (const i of items) {
      if (i.variantId) await tx.update(productVariant).set({ stock: sql`${productVariant.stock} + ${i.quantity}` }).where(eq(productVariant.id, i.variantId));
    }
    for (const e of expired) await releaseCodeUse(e.discountCode, tx);
    await tx
      .update(order)
      .set({ status: "cancelled", internalNote: `Payment not completed within ${RESERVATION_MINUTES / 60} hours. Items released back to stock.` })
      .where(inArray(order.id, ids));
    return ids.length;
  });
}
