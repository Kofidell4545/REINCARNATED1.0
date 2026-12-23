import { revalidateTag } from "next/cache";
import { isValidMoolreSignature, moolreWebhookEnabled } from "@/lib/moolre";
import { confirmPayment, isMoolreReference } from "@/lib/orders/payments";

// Moolre → server notification. Each payment link carries this URL; also set it in Moolre → API Information:
//   https://<your-domain>/api/webhooks/moolre
// Confirms payments even if the customer closes the tab before returning to the shop.
export async function POST(request: Request) {
  if (!moolreWebhookEnabled()) return new Response("Payments not configured", { status: 503 });

  const raw = await request.text();
  if (!isValidMoolreSignature(raw, request.headers.get("x-moolre-signature"))) {
    return new Response("Invalid signature", { status: 401 });
  }

  let event: { event?: string; data?: { externalref?: unknown; txstatus?: unknown } | null };
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response("Bad payload", { status: 400 });
  }

  const reference = event?.data?.externalref;
  const succeeded = event?.event === "payment.succeeded" || String(event?.data?.txstatus) === "1";
  // Failed payments, test messages and payments made outside the shop need nothing from us
  if (!succeeded || typeof reference !== "string" || !isMoolreReference(reference)) return new Response("ok");

  // Asks Moolre again, checks the amount, marks paid, emails: all idempotent
  const result = await confirmPayment(reference);
  if (result.paid) revalidateTag("orders", "max");
  // Moolre says paid but we couldn't confirm it yet: an error status makes Moolre send it again later
  else if (result.unconfirmed) return new Response("Not confirmed yet", { status: 503 });
  return new Response("ok");
}
