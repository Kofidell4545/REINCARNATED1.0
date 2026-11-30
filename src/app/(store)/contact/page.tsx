import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { InfoPage } from "@/components/store/info-page";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  const channels = [
    site.whatsapp && { label: "WhatsApp", value: `+${site.whatsapp}`, href: `https://wa.me/${site.whatsapp}` },
    { label: "Instagram", value: site.instagram.handle, href: site.instagram.url },
    { label: "TikTok", value: site.tiktok.handle, href: site.tiktok.url },
    site.email && { label: "Email", value: site.email, href: `mailto:${site.email}` },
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
