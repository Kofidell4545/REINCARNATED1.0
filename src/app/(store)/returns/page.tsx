import type { Metadata } from "next";
import { InfoPage, Prose } from "@/components/store/info-page";

export const metadata: Metadata = { title: "Returns & exchanges" };

// TODO(client): confirm the policy window and conditions
export default function ReturnsPage() {
  return (
    <InfoPage eyebrow="Help" title="Returns" current="/returns" intro="Wrong size? We’ll sort it.">
      <Prose>
        <section>
          <h2>Exchanges</h2>
          <p>You can exchange an item for a different size within 7 days of delivery, as long as it’s unworn, unwashed and has its tags attached.</p>
        </section>
        <section>
          <h2>How to request an exchange</h2>
          <ul>
            <li>Message us on WhatsApp or Instagram with your order number (it starts with RC-).</li>
            <li>Tell us the item and the size you’d like instead.</li>
            <li>We’ll arrange the swap. Delivery costs for exchanges may apply.</li>
          </ul>
        </section>
        <section>
          <h2>Not eligible</h2>
          <ul>
            <li>Items that have been worn, washed or altered.</li>
            <li>Sale items, unless they arrive faulty.</li>
          </ul>
        </section>
        <section>
          <h2>Faulty items</h2>
          <p>If something arrives damaged or wrong, contact us within 48 hours with a photo and we’ll make it right.</p>
        </section>
      </Prose>
    </InfoPage>
  );
}
