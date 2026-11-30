import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// Paystack (https://paystack.com/docs/api). Server-side only: the secret key never reaches the browser.
// Amounts are in the currency's subunit: pesewas for GHS, which is how the shop already stores money.

const API = (process.env.PAYSTACK_API_URL ?? "https://api.paystack.co").replace(/\/$/, "");

export function paystackEnabled() {
  return Boolean(process.env.PAYSTACK_SECRET_KEY);
}

function secret() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error("PAYSTACK_SECRET_KEY is not set");
  return key;
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${secret()}`, "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const json = (await res.json().catch(() => null)) as { status?: boolean; message?: string; data?: T } | null;
  if (!res.ok || !json?.status || !json.data) {
    throw new Error(`Paystack ${path} failed: ${res.status} ${json?.message ?? ""}`.trim());
  }
  return json.data;
}

export type InitializeInput = {
  email: string;
  /** pesewas */
  amount: number;
  reference: string;
  callbackUrl: string;
  metadata: Record<string, unknown>;
};

/** Starts a payment and returns the Paystack checkout URL to send the customer to. */
export async function initializeTransaction(input: InitializeInput) {
  return call<{ authorization_url: string; access_code: string; reference: string }>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      amount: input.amount,
      currency: "GHS",
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: input.metadata,
      // Mobile Money (MTN, Telecel, AT) and cards
      channels: ["mobile_money", "card"],
    }),
  });
}

export type PaystackTransaction = {
  status: "success" | "failed" | "abandoned" | "ongoing" | "pending" | "processing" | "queued" | "reversed";
  reference: string;
  amount: number;
  currency: string;
  channel: string;
  paid_at: string | null;
  metadata: { order_id?: string } | string | null;
  authorization?: { bank?: string; brand?: string; card_type?: string; mobile_money_number?: string };
};

/** Asks Paystack for the true state of a transaction. Never trust the browser's redirect alone. */
export async function verifyTransaction(reference: string) {
  return call<PaystackTransaction>(`/transaction/verify/${encodeURIComponent(reference)}`);
}

/** Checks a webhook's x-paystack-signature (HMAC-SHA512 of the raw body with the secret key). */
export function isValidWebhookSignature(rawBody: string, signature: string | null) {
  if (!signature) return false;
  const expected = createHmac("sha512", secret()).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function orderIdFrom(tx: PaystackTransaction): string | null {
  const m = typeof tx.metadata === "string" ? safeJson(tx.metadata) : tx.metadata;
  return typeof m?.order_id === "string" ? m.order_id : null;
}

function safeJson(s: string): { order_id?: string } | null {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

/** "Mobile money (MTN)", "Card (Visa)" */
export function describeChannel(tx: PaystackTransaction) {
  if (tx.channel === "mobile_money") return `Mobile money${tx.authorization?.bank ? ` (${tx.authorization.bank})` : ""}`;
  if (tx.channel === "card") return `Card${tx.authorization?.brand ? ` (${tx.authorization.brand})` : ""}`;
  return tx.channel;
}
