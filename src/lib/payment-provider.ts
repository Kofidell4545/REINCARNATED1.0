import "server-only";
import { moolreEnabled } from "@/lib/moolre";
import { paystackEnabled } from "@/lib/paystack";

export type PaymentProvider = "moolre" | "paystack";

/** Moolre takes over as soon as its username, account and public key are set; until then Paystack (if set) keeps working. */
export function paymentProvider(): PaymentProvider | null {
  if (moolreEnabled()) return "moolre";
  if (paystackEnabled()) return "paystack";
  return null;
}

export type PaymentInfo = { name: string; summary: string; methods: string[] };

const MOMO = ["MTN MoMo", "Telecel Cash", "AT Money"];

/** Customer-facing wording for the active provider. Moolre's docs only mention Mobile Money on payment links. */
export function paymentInfo(): PaymentInfo {
  return paymentProvider() === "paystack"
    ? { name: "Paystack", summary: "Mobile Money (MTN, Telecel, AT) or card", methods: [...MOMO, "Visa", "Mastercard"] }
    : { name: "Moolre", summary: "Mobile Money (MTN, Telecel, AT)", methods: MOMO };
}
