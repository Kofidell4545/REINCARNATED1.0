"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Countdown } from "@/components/promo/countdown";
import { cn } from "@/lib/cn";
import { getTheme, type PromoTheme, type PromoView } from "@/lib/promotions/themes";

/**
 * A full-bleed, themed campaign design. Text is sized from the container width (cqw),
 * so the same component renders identically as the homepage hero and as the admin preview.
 * Narrow containers (phones) get a stacked layout; wide ones a two-column layout.
 */
export function PromoSlide({ promo, active = true, preview = false }: { promo: PromoView; active?: boolean; preview?: boolean }) {
  const t = getTheme(promo.theme);
  const pct = promo.discountPercent;
  const cta = { background: t.accent, color: isLight(t.accent) ? "#0a0a0a" : "#ffffff" };

  return (
    <div className="@container relative h-full w-full overflow-hidden" style={{ background: t.bg, color: t.fg }}>
      <Motif theme={t} active={active} />

      <div className="relative z-10 grid h-full grid-rows-[1fr_auto] px-[6cqw] pt-[24cqw] pb-[26cqw] @3xl:grid-cols-[1.15fr_1fr] @3xl:grid-rows-1 @3xl:items-center @3xl:gap-[4cqw] @3xl:px-[7cqw] @3xl:pt-[6cqw] @3xl:pb-[7cqw]">
        {/* Copy */}
        <div className={cn("order-2 self-end @3xl:order-1 @3xl:self-center", fade(active))}>
          <p className="mb-[3cqw] text-[3cqw] font-medium tracking-[0.3em] uppercase opacity-80 @3xl:mb-[1.4cqw] @3xl:text-[0.95cqw]" style={{ color: t.tone === "dark" && t.id !== "independence" ? t.accent2 : t.accent }}>
            {t.eyebrow}
          </p>
          <h2 className={headlineClass(t)}>
            {promo.headline}
          </h2>
          {promo.subheadline && <p className="mt-[3cqw] max-w-[80cqw] font-serif text-[4.6cqw] leading-snug italic opacity-85 @3xl:mt-[1.6cqw] @3xl:max-w-[36cqw] @3xl:text-[1.8cqw]">{promo.subheadline}</p>}
          <div className="mt-[6cqw] flex flex-wrap items-center gap-x-[3cqw] gap-y-[3cqw] @3xl:mt-[2.6cqw] @3xl:gap-x-[2cqw]">
            {preview ? (
              <span className={ctaClass} style={cta}>
                {promo.ctaLabel} <ArrowRight className="size-[1.2em]" strokeWidth={1.5} />
              </span>
            ) : (
              <Link href={promo.ctaHref} className={ctaClass} style={cta}>
                {promo.ctaLabel} <ArrowRight className="size-[1.2em]" strokeWidth={1.5} />
              </Link>
            )}
            <Countdown to={promo.endsAt} className="font-condensed text-[6cqw] font-semibold @3xl:text-[2.2cqw]" />
          </div>
        </div>

        {/* Offer */}
        <div className={cn("order-1 flex flex-col items-start @3xl:order-2 @3xl:items-end", fade(active))} style={{ transitionDelay: active ? "150ms" : "0ms" }}>
          {pct ? (
            <>
              <p className="font-condensed text-[42cqw] leading-[0.78] font-bold tracking-[-0.02em] @3xl:text-[19cqw]" style={{ color: t.accent }}>
                {pct}
                <span className="text-[0.55em] align-top">%</span>
              </p>
              <p className="mt-[4cqw] flex items-baseline gap-[2cqw] @3xl:mt-[1.8cqw] @3xl:gap-[1cqw]">
                <span className="font-condensed text-[11cqw] leading-none font-light uppercase @3xl:text-[5cqw]" style={{ WebkitTextStroke: `1.5px ${t.fg}`, color: "transparent" }}>
                  Off
                </span>
                <span className="text-[3cqw] tracking-[0.2em] uppercase opacity-75 @3xl:text-[1cqw]">{promo.scopeLabel}</span>
              </p>
            </>
          ) : (
            <GreetingMark theme={t} year={new Date(promo.endsAt).getFullYear()} />
          )}
        </div>
      </div>
    </div>
  );
}

const ctaClass =
  "inline-flex items-center gap-[0.8em] px-[1.6em] py-[1.1em] text-[3.2cqw] font-semibold tracking-[0.22em] uppercase transition-transform duration-300 hover:-translate-y-0.5 @3xl:text-[0.95cqw]";

function headlineClass(t: PromoTheme) {
  const serif = t.id === "christmas" || t.id === "easter" || t.id === "valentines" || t.id === "eid";
  return serif
    ? "font-serif text-[13cqw] leading-[0.95] italic @3xl:text-[6.2cqw]"
    : "font-condensed text-[14cqw] leading-[0.86] font-semibold uppercase @3xl:text-[6.4cqw]";
}

function fade(active: boolean) {
  return cn("transition-[transform,opacity] duration-[1100ms] ease-sharp", active ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0");
}

/** Perceived brightness, to pick black or white text on a coloured button. */
function isLight(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 150;
}

/* ─────────── Big mark when the campaign is a greeting (no discount) ─────────── */

function GreetingMark({ theme: t, year }: { theme: PromoTheme; year: number }) {
  const big = "font-condensed text-[36cqw] leading-[0.8] font-bold @3xl:text-[17cqw]";
  switch (t.id) {
    case "christmas":
      return <span className={big} style={{ color: t.accent2 }}>✦</span>;
    case "easter":
      return <span className={cn(big, "font-serif font-normal italic")} style={{ color: t.accent }}>Risen</span>;
    case "valentines":
      return <span className={big} style={{ color: t.accent }}>♥</span>;
    case "independence":
      return <span className={big} style={{ color: t.accent }}>★</span>;
    case "eid":
      return <Crescent color={t.accent} className="h-[40cqw] w-[40cqw] @3xl:h-[18cqw] @3xl:w-[18cqw]" />;
    case "new-year":
    case "anniversary":
      return (
        <span className={big} style={{ WebkitTextStroke: `2px ${t.accent}`, color: "transparent" }}>
          {t.id === "anniversary" ? "01" : year}
        </span>
      );
    default:
      return <span className={big} style={{ color: t.accent }}>✦</span>;
  }
}

function Crescent({ color, className }: { color: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <defs>
        <mask id="crescent-cut">
          <rect width="100" height="100" fill="white" />
          <circle cx="64" cy="40" r="34" fill="black" />
        </mask>
      </defs>
      <circle cx="48" cy="52" r="40" fill={color} mask="url(#crescent-cut)" />
      <path d="M78 20 l2.5 7 7 .5-5.5 4.5 2 7-6-4-6 4 2-7-5.5-4.5 7-.5z" fill={color} />
    </svg>
  );
}

/* ─────────── Background motifs, one per theme ─────────── */

function Motif({ theme: t, active }: { theme: PromoTheme; active: boolean }) {
  switch (t.id) {
    case "black-friday":
      return (
        <div aria-hidden className="absolute inset-0">
          <div className="absolute top-[38%] -right-[10%] -left-[10%] -rotate-[8deg] py-[1.2cqw] @3xl:top-auto @3xl:bottom-[9%] @3xl:-rotate-[3deg] @3xl:py-[0.7cqw]" style={{ background: t.accent }}>
            <div className={cn("flex w-max gap-[3cqw] font-condensed text-[5cqw] font-bold whitespace-nowrap text-white uppercase @3xl:text-[2.4cqw]", active && "marquee")}>
              {Array.from({ length: 16 }).map((_, i) => (
                <span key={i}>Black Friday ✦</span>
              ))}
            </div>
          </div>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_40%,rgb(224_36_27/0.18),transparent_60%)]" />
          <div className="hero-grain absolute inset-0" />
        </div>
      );
    case "christmas":
      return (
        <div aria-hidden className="absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_20%,rgb(217_180_91/0.18),transparent_55%)]" />
          <div className="promo-snow absolute inset-0 opacity-70" />
          <div className="absolute inset-x-0 bottom-0 h-[1.2cqw]" style={{ background: `repeating-linear-gradient(90deg, ${t.accent} 0 3cqw, ${t.fg} 3cqw 6cqw)` }} />
        </div>
      );
    case "new-year":
      return (
        <div aria-hidden className="absolute inset-0">
          <div className="promo-sparkle absolute inset-0" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_45%,rgb(214_178_94/0.22),transparent_55%)]" />
        </div>
      );
    case "easter":
      return (
        <div aria-hidden className="absolute inset-0">
          <div
            className={cn("absolute bottom-[-60cqw] left-1/2 h-[140cqw] w-[140cqw] -translate-x-1/2 rounded-full opacity-40", active && "promo-rays")}
            style={{ background: `repeating-conic-gradient(from 0deg, ${t.accent}33 0deg 6deg, transparent 6deg 15deg)` }}
          />
          <div className="absolute bottom-[-30cqw] left-1/2 h-[60cqw] w-[60cqw] -translate-x-1/2 rounded-full" style={{ background: `radial-gradient(circle, ${t.accent}66, transparent 65%)` }} />
        </div>
      );
    case "valentines":
      return (
        <div aria-hidden className="absolute inset-0">
          <div className="promo-hearts absolute inset-0 opacity-[0.14]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_40%,rgb(242_167_184/0.25),transparent_55%)]" />
        </div>
      );
    case "independence":
      return (
        <div aria-hidden className="absolute inset-0">
          {/* Ghana's colours as a band down the left edge, black star centred on the gold */}
          <div className="absolute inset-y-0 left-0 flex w-[2.4cqw] flex-col @3xl:w-[1.4cqw]">
            <span className="flex-1" style={{ background: t.accent2 }} />
            <span className="flex-1" style={{ background: t.accent }} />
            <span className="flex-1 bg-[#006b3f]" />
          </div>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_45%,rgb(252_209_22/0.16),transparent_55%)]" />
          <div className="hero-grain absolute inset-0" />
        </div>
      );
    case "eid":
      return (
        <div aria-hidden className="absolute inset-0">
          <div className="promo-sparkle absolute inset-0 opacity-70" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_78%_40%,rgb(212_180_106/0.2),transparent_55%)]" />
        </div>
      );
    case "anniversary":
      return (
        <div aria-hidden className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- decorative, already optimised webp */}
          <img src="/brand/phoenix-mark.webp" alt="" className="absolute top-1/2 right-[-6cqw] w-[70cqw] -translate-y-1/2 opacity-[0.16] @3xl:w-[46cqw]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_50%,rgb(242_106_27/0.2),transparent_60%)]" />
          <div className="hero-grain absolute inset-0" />
        </div>
      );
    default:
      return (
        <div aria-hidden className="absolute inset-0">
          <p className="absolute right-[-2cqw] bottom-[-6cqw] font-condensed text-[48cqw] leading-none font-bold uppercase opacity-[0.06] @3xl:text-[30cqw]">Sale</p>
        </div>
      );
  }
}
