"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useId, useState, useSyncExternalStore } from "react";
import type { HeroSlide } from "@/content/hero";
import { PromoSlide } from "@/components/promo/promo-slide";
import { cn } from "@/lib/cn";

const SLIDE_MS = 7000;

function subscribeReducedMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const getReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const toneVars = {
  dark: { "--fg": "var(--paper)", "--inv": "var(--ink)" },
  light: { "--fg": "var(--ink)", "--inv": "var(--paper)" },
} as const;

export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => false);

  // With reduced motion the slider never auto-advances.
  const paused = userPaused || hovering || reducedMotion;
  const count = slides.length;
  const tone = slides[index].tone;

  // Slides whose photos have been requested (the current one and the one after it). Once loaded, kept.
  const [requested, setRequested] = useState<ReadonlySet<number>>(() => new Set([0, 1 % count]));
  const go = useCallback(
    (i: number) => {
      const next = ((i % count) + count) % count;
      setIndex(next);
      setRequested((prev) => (prev.has(next) && prev.has((next + 1) % count) ? prev : new Set([...prev, next, (next + 1) % count])));
    },
    [count],
  );

  // Only the first slide's photos load with the page. The rest load once the page has settled,
  // or immediately for the slide that's showing / up next, so a slide is never blank.
  const [warm, setWarm] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setWarm(true), 2500);
    return () => clearTimeout(t);
  }, []);
  const shouldLoad = (i: number) => warm || requested.has(i);

  return (
    <section
      data-dark-hero
      aria-roledescription="carousel"
      aria-label="Featured"
      style={toneVars[tone] as React.CSSProperties}
      className="relative h-svh min-h-[640px] w-full overflow-hidden bg-ink text-(--fg) transition-colors duration-700"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(index + 1);
        if (e.key === "ArrowLeft") go(index - 1);
      }}
    >
      {slides.map((slide, i) => (
        <Slide key={slide.id} slide={slide} active={i === index} position={i} total={count} load={shouldLoad(i)} />
      ))}

      {/* Film grain over everything */}
      <div aria-hidden className="hero-grain pointer-events-none absolute inset-0 z-20" />

      {/* Vertical slide dots */}
      <div className="absolute top-1/2 left-8 z-30 hidden -translate-y-1/2 flex-col gap-3 sm:flex lg:left-12">
        {slides.map((s, i) => (
          <button
            key={s.id}
            type="button"
            aria-label={`Go to slide ${i + 1}`}
            aria-current={i === index}
            onClick={() => go(i)}
            className="grid size-4 place-items-center"
          >
            <span
              className={cn(
                "block rounded-full bg-(--fg) transition-all duration-500 ease-sharp",
                i === index ? "size-2" : "size-1 opacity-40 hover:opacity-100",
              )}
            />
          </button>
        ))}
      </div>

      {/* Bottom bar: counter, progress, controls */}
      <div className="absolute inset-x-0 bottom-0 z-30 px-4 pb-6 sm:px-8 lg:px-12">
        <div className="flex items-center gap-6">
          <span className="font-condensed text-sm tracking-[0.2em] tabular-nums">
            {String(index + 1).padStart(2, "0")}
            <span className="opacity-40"> / {String(count).padStart(2, "0")}</span>
          </span>

          <div className="relative h-px flex-1 bg-(--fg)/20">
            <span
              key={index}
              className="hero-progress absolute inset-y-0 left-0 bg-(--fg)"
              style={{ animationDuration: `${SLIDE_MS}ms`, animationPlayState: paused ? "paused" : "running" }}
              onAnimationEnd={() => !reducedMotion && go(index + 1)}
            />
          </div>

          <div className="flex gap-2">
            <RoundButton label={userPaused ? "Play slideshow" : "Pause slideshow"} onClick={() => setUserPaused((p) => !p)} dashed>
              {userPaused || reducedMotion ? <Play className="size-3" fill="currentColor" /> : <Pause className="size-3" fill="currentColor" />}
            </RoundButton>
            <RoundButton label="Previous slide" onClick={() => go(index - 1)}>
              <ArrowLeft className="size-3.5" strokeWidth={1.5} />
            </RoundButton>
            <RoundButton label="Next slide" onClick={() => go(index + 1)} solid>
              <ArrowRight className="size-3.5" strokeWidth={1.5} />
            </RoundButton>
          </div>
        </div>
      </div>
    </section>
  );
}

function RoundButton({
  label,
  onClick,
  children,
  dashed,
  solid,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  dashed?: boolean;
  solid?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "grid size-10 place-items-center rounded-full border transition-colors duration-300 ease-sharp",
        solid
          ? "border-(--fg) bg-(--fg) text-(--inv) hover:bg-transparent hover:text-(--fg)"
          : "border-(--fg)/50 hover:border-(--fg) hover:bg-(--fg) hover:text-(--inv)",
        dashed && "border-dashed",
      )}
    >
      {children}
    </button>
  );
}

/* ─────────────── Slide ─────────────── */

function Slide({
  slide,
  active,
  position,
  total,
  load,
}: {
  slide: HeroSlide;
  active: boolean;
  position: number;
  total: number;
  load: boolean;
}) {
  return (
    <div
      role="group"
      aria-roledescription="slide"
      aria-label={`${position + 1} of ${total}`}
      aria-hidden={!active}
      inert={!active}
      className={cn(
        "absolute inset-0 transition-opacity duration-[1400ms] ease-sharp",
        active ? "z-10 opacity-100" : "z-0 opacity-0",
      )}
    >
      {slide.layout === "promo" && slide.promo ? (
        <PromoSlide promo={slide.promo} active={active} />
      ) : slide.layout === "campaign" ? (
        <Campaign slide={slide} active={active} priority={position === 0} load={load} />
      ) : (
        <Product slide={slide} active={active} load={load} />
      )}
    </div>
  );
}

/** Text that rises into place when its slide becomes active. */
function Reveal({ active, delay = 0, className, children }: { active: boolean; delay?: number; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("block overflow-hidden pb-[0.1em] -mb-[0.1em]", className)}>
      <span
        className={cn(
          "block transition-transform duration-[1100ms] ease-sharp",
          active ? "translate-y-0" : "translate-y-[110%]",
        )}
        style={{ transitionDelay: active ? `${delay}ms` : "0ms" }}
      >
        {children}
      </span>
    </span>
  );
}

/** Small circle with text running round its edge, spinning slowly. */
function SpinBadge({ text, href, className }: { text: string; href: string; className?: string }) {
  const pathId = useId();
  return (
    <Link href={href} aria-hidden tabIndex={-1} className={cn("group relative grid size-28 place-items-center", className)}>
      <svg viewBox="0 0 100 100" className="hero-spin absolute inset-0 size-full">
        <defs>
          <path id={pathId} d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" />
        </defs>
        <text className="fill-current text-[9.5px] font-medium tracking-[0.28em] uppercase">
          {/* stretch/squeeze the text to exactly one lap of the circle (2π × 38 ≈ 238.8) so it never overlaps */}
          <textPath href={`#${pathId}`} textLength={238.5} lengthAdjust="spacingAndGlyphs">
            {text.length > 16 ? text : text.repeat(2)}
          </textPath>
        </text>
      </svg>
      <span className="grid size-11 place-items-center rounded-full border border-dashed border-current transition-colors duration-500 ease-sharp group-hover:bg-(--fg) group-hover:text-(--inv)">
        <ArrowRight className="size-4 -rotate-45" strokeWidth={1.25} />
      </span>
    </Link>
  );
}

function OutlineButton({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="eyebrow inline-flex h-12 items-center border border-(--fg) px-8 transition-colors duration-300 ease-sharp hover:bg-(--fg) hover:text-(--inv)"
    >
      {children}
    </Link>
  );
}

/* Campaign: framed photo over a blurred copy of itself (desktop), full-bleed (mobile). */
function Campaign({ slide, active, priority, load }: { slide: HeroSlide; active: boolean; priority: boolean; load: boolean }) {
  return (
    <>
      {/* Ambient backdrop: same photo, blurred and dimmed (desktop only) */}
      <div aria-hidden className="absolute inset-0 hidden lg:block">
        {load && <Image src={slide.image} alt="" fill sizes="96px" quality={75} className="scale-125 object-cover blur-3xl brightness-[0.4] saturate-150" />}
        <div className="absolute inset-0 bg-ink/40" />
      </div>

      <div className="relative z-10 grid h-full lg:grid-cols-[1fr_auto] lg:items-center lg:gap-16 lg:px-12 lg:pt-20 lg:pb-24 xl:gap-24 xl:pl-32">
        {/* Photo: full-bleed on mobile, framed panel on desktop */}
        <div className="absolute inset-0 lg:relative lg:inset-auto lg:order-2 lg:h-[calc(100svh-12rem)] lg:min-h-[480px] lg:aspect-[9/16]">
          <div
            aria-hidden
            className={cn(
              "absolute -inset-3 hidden border border-paper/25 transition-all delay-300 duration-[1200ms] ease-sharp lg:block",
              active ? "opacity-100" : "translate-x-3 translate-y-3 opacity-0",
            )}
          />
          <div className="absolute inset-0 overflow-hidden">
            <div className={cn("absolute inset-0", active && "hero-kenburns")}>
              {load && <Image
                src={slide.image}
                alt={slide.alt}
                fill
                priority={priority}
                quality={85}
                sizes="(min-width: 1024px) 40vw, 100vw"
                className="object-cover contrast-[1.06] saturate-[1.08]"
                style={{ objectPosition: slide.focus ?? "center" }}
              />}
            </div>
            {/* mobile legibility gradient */}
            <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(10_10_10/0.92)_0%,rgb(10_10_10/0.55)_38%,transparent_55%,transparent_78%,rgb(10_10_10/0.85)_100%)] lg:hidden" />
            <div className="hero-vignette absolute inset-0 hidden lg:block" />
          </div>
          {slide.name && (
            <span className="eyebrow absolute -bottom-10 left-0 hidden text-paper/60 lg:block">{slide.name}</span>
          )}
          {slide.badge && <SpinBadge text={slide.badge} href={slide.cta.href} className="absolute top-1/2 -left-14 hidden -translate-y-1/2 lg:grid" />}
        </div>

        {/* Copy */}
        <div className="relative flex flex-col justify-start px-4 pt-24 sm:px-8 lg:order-1 lg:justify-center lg:p-0">
          <Reveal active={active} className="eyebrow mb-6 text-paper/80">
            {slide.eyebrow}
          </Reveal>
          <h2 className="font-condensed text-[22vw] leading-[0.8] font-semibold uppercase sm:text-[18vw] lg:text-[11vw]">
            <Reveal active={active} delay={120}>
              {slide.title}
            </Reveal>
            {slide.titleOutline && (
              <Reveal active={active} delay={240} className="text-outline font-light">
                {slide.titleOutline}
              </Reveal>
            )}
          </h2>
          {slide.tagline && (
            <Reveal active={active} delay={380} className="mt-5 max-w-xs font-serif text-xl leading-tight italic text-paper/90 lg:mt-8 lg:text-2xl">
              {slide.tagline}
            </Reveal>
          )}
          <Reveal active={active} delay={500} className="mt-6 lg:mt-8">
            <OutlineButton href={slide.cta.href}>{slide.cta.label}</OutlineButton>
          </Reveal>
        </div>
      </div>
    </>
  );
}

/* Product: cut-out product shot (transparent background) over a giant word. */
function Product({ slide, active, load }: { slide: HeroSlide; active: boolean; load: boolean }) {
  const light = slide.tone === "light";
  return (
    <div className={cn("absolute inset-0", light ? "bg-paper" : "bg-ink")}>
      {/* Giant word behind the product */}
      {slide.backdropWord && (
        <div aria-hidden className="absolute inset-0 grid place-items-center overflow-hidden">
          <span
            className={cn(
              "font-condensed text-[38vw] leading-none font-bold whitespace-nowrap uppercase transition-all duration-[1600ms] ease-sharp lg:text-[30vw]",
              light ? "text-ink/[0.07]" : "text-accent/45",
              active ? "scale-100 opacity-100" : "scale-110 opacity-0",
            )}
          >
            {slide.backdropWord}
          </span>
        </div>
      )}

      {/* Product cut-out */}
      <div className="absolute inset-x-0 top-16 bottom-36 grid place-items-center lg:top-20 lg:right-[12vw] lg:bottom-24 lg:left-[30vw]">
        <div
          className={cn(
            "relative aspect-square h-full max-h-[86vw] max-w-full drop-shadow-[0_30px_40px_rgb(0_0_0/0.35)] lg:max-h-none",
            active && "hero-kenburns-soft",
          )}
        >
          {load && (
            <Image
              src={slide.image}
              alt={slide.alt}
              fill
              quality={85}
              sizes="(min-width: 1024px) 60vw, 90vw"
              className="object-contain"
            />
          )}
        </div>
      </div>

      <div aria-hidden className={cn("absolute inset-0", light ? "hero-vignette-light" : "hero-vignette")} />

      {/* Copy: bottom on mobile, left column on desktop */}
      <div className="absolute inset-x-0 bottom-24 px-4 sm:px-8 lg:top-1/2 lg:bottom-auto lg:left-12 lg:w-[24vw] lg:-translate-y-1/2 lg:px-0 xl:left-32">
        <Reveal active={active} className="eyebrow mb-4 opacity-70">
          {slide.eyebrow}
        </Reveal>
        <h2 className="font-condensed text-4xl leading-[0.9] font-semibold uppercase lg:text-5xl xl:text-6xl">
          <Reveal active={active} delay={120}>
            {slide.title}
          </Reveal>
          {slide.titleOutline && (
            <Reveal active={active} delay={220} className={cn("font-light", light ? "text-outline-ink" : "text-outline")}>
              {slide.titleOutline}
            </Reveal>
          )}
        </h2>
        {slide.name && (
          <Reveal active={active} delay={340} className="mt-5 hidden font-serif text-xl italic opacity-80 lg:block">
            {slide.name}
          </Reveal>
        )}
        <Reveal active={active} delay={340} className="mt-5 lg:hidden">
          <Link href={slide.cta.href} className="eyebrow link-sharp inline-flex items-center gap-2">
            {slide.cta.label} <ArrowRight className="size-3.5" strokeWidth={1.5} />
          </Link>
        </Reveal>
        <Reveal active={active} delay={460} className="mt-8 hidden lg:block">
          <OutlineButton href={slide.cta.href}>{slide.cta.label}</OutlineButton>
        </Reveal>
      </div>

      {slide.badge && (
        <SpinBadge text={slide.badge} href={slide.cta.href} className="absolute top-24 right-4 sm:right-8 lg:top-1/2 lg:right-12 lg:-translate-y-1/2 xl:right-32" />
      )}
    </div>
  );
}
