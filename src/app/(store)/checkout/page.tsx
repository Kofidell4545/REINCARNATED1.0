import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/ui/container";
import { CheckoutForm } from "@/components/store/checkout-form";
import { paymentInfo } from "@/lib/payment-provider";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <Container className="pt-28 pb-24 sm:pt-32">
      <span className="eyebrow text-stone">Secure checkout</span>
      <h1 className="mt-3 mb-12 font-condensed text-6xl font-semibold uppercase sm:text-7xl">Checkout</h1>
      <Suspense fallback={<div className="h-96 animate-pulse bg-bone" />}>
        <CheckoutWithUser />
      </Suspense>
    </Container>
  );
}

async function CheckoutWithUser() {
  const session = await getSession();
  return <CheckoutForm payment={paymentInfo()} defaults={{ name: session?.user.name ?? "", email: session?.user.email ?? "" }} />;
}
