import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { InfoPage } from "@/components/store/info-page";
import { getSettings } from "@/lib/settings-store";

export const metadata: Metadata = { title: "Contact" };

export default async function ContactPage() {
  const { contact: c } = await getSettings();
  const channels = [
    c.whatsapp && { label: "WhatsApp", value: `+${c.whatsapp}`, href: `https://wa.me/${c.whatsapp}` },
    c.instagramUrl && { label: "Instagram", value: c.instagramHandle, href: c.instagramUrl },
    c.tiktokUrl && { label: "TikTok", value: c.tiktokHandle, href: c.tiktokUrl },
    c.email && { label: "Email", value: c.email, href: `mailto:${c.email}` },
  ].filter(Boolean) as { label: string; value: string; href: string }[];

  return (
    <InfoPage eyebrow="Help" title="Contact" current="/contact" intro="Questions about an order, sizing or a drop? Talk to us — we reply fastest on WhatsApp and Instagram.">
      <ul className="border-t border-ink">
        {channels.map((c) => (
          <li key={c.label}>
            <a href={c.href} target="_blank" rel="noreferrer" className="group flex items-center justify-between gap-6 border-b border-line py-8">
              <span>
                <span className="eyebrow block text-stone">{c.label}</span>
                <span className="mt-2 block font-condensed text-4xl font-semibold uppercase sm:text-5xl">{c.value}</span>
              </span>
              <span className="grid size-14 shrink-0 place-items-center rounded-full border border-ink/30 transition-colors duration-500 group-hover:bg-ink group-hover:text-paper">
                <ArrowUpRight className="size-5" strokeWidth={1.25} />
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-sm text-stone">Have an order? Include your order number (starts with RC-) so we can help faster.</p>
    </InfoPage>
  );
}
