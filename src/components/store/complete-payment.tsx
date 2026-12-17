"use client";

import { useState, useTransition } from "react";
import { Loader2, Lock } from "lucide-react";
import { resumePayment } from "@/app/(store)/checkout/actions";
import type { PaymentInfo } from "@/lib/payment-provider";
import { buttonClasses } from "@/components/ui/button";

export function CompletePayment({ orderId, amount, payment }: { orderId: string; amount: string; payment: PaymentInfo }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="mt-6">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await resumePayment(orderId);
            if (res.ok) window.location.assign(res.url);
            else setError(res.error);
          })
        }
        className={buttonClasses("solid", "lg")}
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-3.5" strokeWidth={1.5} />}
        Complete payment — {amount}
      </button>
      <p className="mt-3 text-xs text-stone">{payment.methods.join(" · ")} — secured by {payment.name}</p>
      {error && <p role="alert" className="mt-3 text-sm text-accent">{error}</p>}
    </div>
  );
}
