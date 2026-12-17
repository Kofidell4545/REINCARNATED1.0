"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, Loader2, PackageCheck, Truck, XCircle } from "lucide-react";
import { cancelOrder, markPaidManually, setOrderStatus } from "@/app/admin/_actions/orders";
import { buttonClasses } from "@/components/ui/button";

type Props = { id: string; status: "pending" | "processing" | "dispatched" | "delivered" | "cancelled"; paid: boolean };

export function OrderActions({ id, status, paid }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [method, setMethod] = useState("Mobile money (direct)");

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, confirmText?: string) => {
    if (confirmText && !confirm(confirmText)) return;
    setError(null);
    start(async () => {
      const res = await fn();
      if (!res.ok) setError(res.error ?? "Something went wrong");
      router.refresh();
    });
  };

  if (status === "cancelled") return <p className="text-sm text-stone">This order is cancelled.</p>;

  return (
    <div className="space-y-3">
      {paid && status === "processing" && (
        <button disabled={pending} onClick={() => run(() => setOrderStatus(id, "dispatched"))} className={buttonClasses("solid", "md", "w-full")}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Truck className="size-4" strokeWidth={1.5} />} Mark as dispatched
        </button>
      )}
      {paid && status === "dispatched" && (
        <button disabled={pending} onClick={() => run(() => setOrderStatus(id, "delivered"))} className={buttonClasses("solid", "md", "w-full")}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <PackageCheck className="size-4" strokeWidth={1.5} />} Mark as delivered
        </button>
      )}
      {status === "delivered" && (
        <p className="flex items-center gap-2 text-sm text-emerald-800">
          <Check className="size-4" /> Delivered. Nothing left to do.
        </p>
      )}
      {!paid && (
        <div className="border border-line p-3">
          <p className="mb-2 text-xs text-stone">Customer paid another way (cash, MoMo sent directly, bank)? Record it here. This sends the same emails.</p>
          <div className="flex gap-2">
            <select value={method} onChange={(e) => setMethod(e.target.value)} aria-label="Payment method" className="h-10 flex-1 border border-ink/20 bg-paper px-2 text-sm">
              <option>Mobile money (direct)</option>
              <option>Cash on delivery</option>
              <option>Bank transfer</option>
            </select>
            <button disabled={pending} onClick={() => run(() => markPaidManually(id, method), "Mark this order as paid?")} className={buttonClasses("outline", "sm", "h-10")}>
              Mark paid
            </button>
          </div>
        </div>
      )}
      {(status === "pending" || status === "processing") && (
        <button
          disabled={pending}
          onClick={() =>
            run(() => cancelOrder(id), paid ? "Cancel this PAID order? Items go back in stock. Refund the customer from your payment provider’s dashboard." : "Cancel this order? Items go back in stock.")
          }
          className="eyebrow flex items-center gap-2 text-accent hover:underline"
        >
          <XCircle className="size-3.5" /> Cancel order
        </button>
      )}
      {error && <p role="alert" className="text-sm text-accent">{error}</p>}
    </div>
  );
}
