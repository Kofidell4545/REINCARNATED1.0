import { revalidateTag } from "next/cache";
import { releaseExpiredOrders } from "@/lib/orders/payments";

// Scheduled job (vercel.json): returns stock held by orders whose payment was never completed.
// Also runs on every checkout, so stock is freed even between scheduled runs.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const released = await releaseExpiredOrders();
  if (released) revalidateTag("catalog", "max");
  return Response.json({ released });
}
