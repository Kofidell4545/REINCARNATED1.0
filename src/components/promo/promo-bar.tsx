import Link from "next/link";
import { Countdown } from "@/components/promo/countdown";
import { getLivePromotions } from "@/lib/promotions/store";
import { getTheme } from "@/lib/promotions/themes";

/** Thin bar across the top of the shop while a campaign with "announcement bar" on is live. */
export async function PromoBar() {
  const promo = (await getLivePromotions()).find((p) => p.showBar);
  if (!promo) return null;
  const t = getTheme(promo.theme);
  const message =
    promo.barMessage || (promo.discountPercent ? `${t.label} — ${promo.discountPercent}% off ${promo.scopeLabel.replace(/^on /, "")}` : promo.headline);

  return (
    <Link
      href={promo.ctaHref}
      data-promo-bar
      className="fixed inset-x-0 top-0 z-[55] flex h-9 items-center justify-center gap-4 overflow-hidden px-4 text-[0.68rem] font-medium tracking-[0.2em] whitespace-nowrap uppercase"
      style={{ background: t.id === "sale" || t.tone === "light" ? t.accent : t.bg, color: t.id === "sale" || t.tone === "light" ? "#fff" : t.fg }}
    >
      <span className="truncate">{message}</span>
      <span aria-hidden className="hidden opacity-40 sm:inline">
        ·
      </span>
      <Countdown to={promo.endsAt} compact className="hidden opacity-80 sm:inline" />
      <span aria-hidden className="hidden underline underline-offset-4 md:inline">
        {promo.ctaLabel}
      </span>
    </Link>
  );
}
