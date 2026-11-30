import type { Metadata } from "next";
import { InfoPage, Prose } from "@/components/store/info-page";
import { getSettings } from "@/lib/settings-store";
import { formatMoney } from "@/lib/money";
import { deliveryUnpriced } from "@/lib/settings";

export const metadata: Metadata = { title: "Delivery" };

// TODO(client): confirm delivery areas, times and fees
export default async function DeliveryPage() {
  const { delivery: d } = await getSettings();
  const priced = !deliveryUnpriced(d);
  return (
    <InfoPage eyebrow="Help" title="Delivery" current="/delivery" intro="We deliver across Ghana. Every order is packed by hand.">
      <div className="mb-12 grid gap-px border border-line bg-line sm:grid-cols-2">
        <div className="bg-paper p-6">
          <span className="eyebrow text-stone">Accra</span>
          <p className="mt-3 font-condensed text-4xl font-semibold uppercase">{d.accraTime}</p>
        </div>
        <div className="bg-paper p-6">
          <span className="eyebrow text-stone">Other regions</span>
          <p className="mt-3 font-condensed text-4xl font-semibold uppercase">{d.otherTime}</p>
        </div>
      </div>
      <Prose>
        <section>
          <h2>How it works</h2>
          <ul>
            <li>Place your order and we reserve your pieces.</li>
            <li>We confirm payment and your delivery fee on WhatsApp.</li>
            <li>Your order is dispatched and you get a WhatsApp update with rider or courier details.</li>
          </ul>
        </section>
        <section>
          <h2>Delivery fees</h2>
          {priced ? (
            <ul>
              <li>Greater Accra: {d.accraFee ? formatMoney(d.accraFee) : "free"}</li>
              <li>Other regions: {d.otherFee ? formatMoney(d.otherFee) : "free"}</li>
              {d.freeOver != null && <li>Free delivery on orders over {formatMoney(d.freeOver)}</li>}
            </ul>
          ) : (
            <p>Fees depend on your location and are confirmed with you before dispatch.</p>
          )}
        </section>
        <section>
          <h2>Missed delivery</h2>
          <p>If we can’t reach you, the rider will try again or we’ll arrange a new time with you on WhatsApp.</p>
        </section>
      </Prose>
    </InfoPage>
  );
}
