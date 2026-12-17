import { NextResponse, type NextRequest } from "next/server";
import { confirmPayment } from "@/lib/orders/payments";

// The payment page sends the customer back here: /checkout/callback?reference=...
// We don't trust the redirect itself: confirmPayment() asks the provider for the real result.
export async function GET(request: NextRequest) {
  const reference = request.nextUrl.searchParams.get("reference") ?? request.nextUrl.searchParams.get("trxref");
  if (!reference) return NextResponse.redirect(new URL("/bag", request.url));

  const result = await confirmPayment(reference);
  if (!result.orderId) return NextResponse.redirect(new URL("/bag", request.url));

  const to = new URL(`/order/${result.orderId}`, request.url);
  to.searchParams.set("payment", result.paid ? "success" : result.unconfirmed ? "checking" : "incomplete");
  if (result.unconfirmed) to.searchParams.set("reference", reference);
  return NextResponse.redirect(to);
}
