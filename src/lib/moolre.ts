import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// Moolre (https://docs.moolre.com). Server-side only.
// Uses the PUBLIC API key, which can start and check payments but can't move money. Never add the private key here.
// Moolre amounts are decimal cedi strings ("120.00"); the shop stores integer pesewas.

const API = (process.env.MOOLRE_API_URL ?? "https://api.moolre.com").replace(/\/$/, "");

const REQUIRED = ["MOOLRE_API_USER", "MOOLRE_ACCOUNT_NUMBER", "MOOLRE_PUBLIC_KEY", "MOOLRE_WALLET_SECRET"] as const;

export function moolreMissing() {
  return REQUIRED.filter((k) => !process.env[k]);
}

/** Username, account and public key are enough to take payments. The signing secret adds the webhook,
 *  which confirms payments for customers who close the tab before returning to the shop. */
export function moolreEnabled() {
  return moolreMissing().every((k) => k === "MOOLRE_WALLET_SECRET");
}

export function moolreWebhookEnabled() {
  return moolreMissing().length === 0;
}

function env(key: (typeof REQUIRED)[number]) {
  const value = process.env[key];
  if (!value) throw new Error(`${key} is not set`);
  return value;
}

type Envelope<T> = { status?: number | string; code?: string; message?: string; data?: T | null };

async function call<T>(path: string, body: Record<string, unknown>): Promise<Envelope<T>> {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { "X-API-USER": env("MOOLRE_API_USER"), "X-API-PUBKEY": env("MOOLRE_PUBLIC_KEY"), "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, accountnumber: env("MOOLRE_ACCOUNT_NUMBER") }),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const json = (await res.json().catch(() => null)) as Envelope<T> | null;
  if (!res.ok || !json) throw new Error(`Moolre ${path} failed: HTTP ${res.status} ${json?.code ?? ""} ${json?.message ?? ""}`.trim());
  return json;
}

/** 12050 → "120.50" */
export function toCedis(pesewas: number) {
  return `${Math.floor(pesewas / 100)}.${String(pesewas % 100).padStart(2, "0")}`;
}

/** "120.5" → 12050. Null for anything that isn't a plain amount. */
export function toPesewas(cedis: unknown): number | null {
  const m = /^(\d+)(?:\.(\d{1,2})0*)?$/.exec(String(cedis ?? "").trim());
  return m ? Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0")) : null;
}

export type CreateLinkInput = {
  /** The shop's own email, not the customer's */
  businessEmail: string;
  /** pesewas */
  amount: number;
  reference: string;
  redirectUrl: string;
  /** Omitted on localhost, which Moolre can't reach */
  callbackUrl?: string;
  expiresInMinutes: number;
  metadata: Record<string, unknown>;
};

/** Creates a one-time hosted payment page and returns its URL. */
export async function createPaymentLink(input: CreateLinkInput): Promise<string> {
  const res = await call<{ authorization_url?: string }>("/embed/link", {
    type: 1,
    amount: toCedis(input.amount),
    currency: "GHS",
    email: input.businessEmail,
    externalref: input.reference,
    reusable: "0",
    redirect: input.redirectUrl,
    ...(input.callbackUrl ? { callback: input.callbackUrl } : {}),
    expiration_time: input.expiresInMinutes,
    metadata: input.metadata,
  });
  const url = res.data?.authorization_url;
  if (Number(res.status) !== 1 || !url) throw new Error(`Moolre link failed: ${res.code ?? ""} ${res.message ?? ""}`.trim());
  return url;
}

export type MoolreStatus = {
  state: "success" | "failed" | "pending" | "not_found";
  /** pesewas, before Moolre's fee */
  amount: number | null;
};

/** Asks Moolre for the true state of a payment. Anything unclear counts as pending, never as failed. */
export async function checkPayment(reference: string): Promise<MoolreStatus> {
  const res = await call<{ txstatus?: number | string; amount?: string; externalref?: string; accountnumber?: string }>("/open/transact/status", {
    type: 1,
    idtype: 1,
    id: reference,
  });
  // Bad keys, account problems and the like: not an answer about this payment
  if (!res.data) throw new Error(`Moolre status failed: ${res.code ?? ""} ${res.message ?? ""}`.trim());
  const { txstatus, amount, externalref, accountnumber } = res.data;
  if ((externalref && externalref !== reference) || (accountnumber && String(accountnumber) !== env("MOOLRE_ACCOUNT_NUMBER"))) {
    throw new Error("Moolre status answered for a different payment");
  }
  const state = ({ "1": "success", "2": "failed", "3": "not_found" } as const)[String(txstatus)] ?? "pending";
  return { state, amount: toPesewas(amount) };
}

/** Checks X-Moolre-Signature ("t=<unix seconds>,v1=<hex>"): HMAC-SHA256 of "<t>.<raw body>", at most 5 minutes old. */
export function isValidMoolreSignature(rawBody: string, header: string | null, now = Date.now()) {
  const parts = (header ?? "").split(",").map((p) => p.trim());
  const t = parts.find((p) => p.startsWith("t="))?.slice(2) ?? "";
  if (!/^\d+$/.test(t) || Math.abs(now / 1000 - Number(t)) > 300) return false;
  const expected = createHmac("sha256", env("MOOLRE_WALLET_SECRET")).update(`${t}.${rawBody}`).digest();
  return parts
    .filter((p) => /^v1=[0-9a-f]{64}$/i.test(p))
    .some((p) => timingSafeEqual(Buffer.from(p.slice(3), "hex"), expected));
}
