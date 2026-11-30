import { revalidateTag } from "next/cache";
import { confirmPayment } from "@/lib/orders/payments";
import { isValidWebhookSignature, paystackEnabled } from "@/lib/paystack";

// Paystack → server notification. Set this URL in Paystack Dashboard → Settings → API Keys & Webhooks:
//   https://<your-domain>/api/webhooks/paystack
// Confirms payments even if the customer closes the tab before returning to the shop.
export async function POST(request: Request) {
  if (!paystackEnabled()) return new Response("Payments not configured", { status: 503 });

  const raw = await request.text();
  if (!isValidWebhookSignature(raw, request.headers.get("x-paystack-signature"))) {
    return new Response("Invalid signature", { status: 401 });
  }

  let event: { event?: string; data?: { reference?: string } };
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response("Bad payload", { status: 400 });
  }

  if (event.event === "charge.success" && event.data?.reference) {
    // Re-verifies with Paystack, checks the amount, marks paid, emails: all idempotent
    const result = await confirmPayment(event.data.reference);
    if (result.paid) revalidateTag("orders", "max");
  }
  // Always 200 for events we've handled or don't need, so Paystack stops retrying
  return new Response("ok");
}
