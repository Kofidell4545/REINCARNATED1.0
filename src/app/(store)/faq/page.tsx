import type { Metadata } from "next";
import Link from "next/link";
import { Faq, InfoPage } from "@/components/store/info-page";
import { paymentInfo } from "@/lib/payment-provider";
import { getSettings } from "@/lib/settings-store";

export const metadata: Metadata = { title: "FAQs" };

// TODO(client): review all answers
export default async function FaqPage() {
  const { delivery: d } = await getSettings();
  return (
    <InfoPage eyebrow="Help" title="FAQs" current="/faq" intro="Quick answers about orders, sizing, payment and delivery.">
      <Faq
        items={[
          { q: "How do I pay?", a: `${paymentInfo().summary}. You pay on a secure payment page at checkout, and we message you on WhatsApp when your order ships.` },
          { q: "How long does delivery take?", a: <>Accra: {d.accraTime}. Other regions: {d.otherTime}. See <Link href="/delivery" className="underline">delivery info</Link>.</> },
          { q: "How do your pieces fit?", a: "Our tees and jerseys have a relaxed, boxy streetwear fit. If you prefer a closer fit, take one size down. Each product page lists the sizes in stock." },
          { q: "Can I exchange for a different size?", a: <>Yes. Unworn items with tags can be exchanged. See <Link href="/returns" className="underline">returns &amp; exchanges</Link>.</> },
          { q: "Will sold-out pieces come back?", a: "Some do, some never return. Limited-edition drops are not restocked. Follow us on Instagram and TikTok to hear about restocks first." },
          { q: "Do I need an account to order?", a: "No. You can check out as a guest. An account just makes checkout faster next time." },
          { q: "How do I track my order?", a: "We send updates on WhatsApp when your order is confirmed, dispatched and delivered." },
        ]}
      />
    </InfoPage>
  );
}
