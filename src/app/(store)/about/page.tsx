import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About",
  description: "Reincarnated is more than clothing — a movement built around transformation, resilience and becoming a better version of yourself.",
};

// TODO(client): review the wording. Drafted from the brief.
const chapters = [
  {
    n: "01",
    title: "The name",
    body: "To be reincarnated is to come back changed. Every one of us has a version we’ve left behind — and one we’re still becoming. We named the brand after that moment: the turning point where you stop being who you were and start being who you’re meant to be.",
  },
  {
    n: "02",
    title: "The phoenix",
    body: "The phoenix burns, and from its own ashes it rises again — stronger, brighter, new. It’s our symbol because it’s the truest picture of resilience we know. Setbacks aren’t the end of the story. They’re the fire that makes the rebirth possible.",
  },
  {
    n: "03",
    title: "The motto",
    body: "Never the same twice. Not our drops, not our designs, and not the people who wear them. Every piece is a chapter. Every day is a chance to evolve. Individuality isn’t a look — it’s a practice.",
  },
];

export default function AboutPage() {
  return (
    <>
      {/* Hero */}
      <section data-dark-hero className="relative overflow-hidden bg-ink text-paper">
        <div aria-hidden className="hero-grain pointer-events-none absolute inset-0" />
        <Container className="relative pt-40 pb-20 sm:pt-48">
          <span className="eyebrow text-paper/60">About Reincarnated — Est. 2025</span>
          <h1 className="mt-6 font-condensed text-[19vw] leading-[0.8] font-semibold uppercase lg:text-[13vw]">
            More than
            <span className="text-outline block font-light">clothing.</span>
          </h1>
          <p className="mt-10 max-w-2xl font-serif text-2xl leading-snug text-paper/85 italic sm:text-3xl">
            A movement built around transformation, resilience and becoming a better version of yourself.
          </p>
        </Container>
        <div className="relative aspect-[4/5] w-full sm:aspect-[16/9]">
          <Image src="/studio/camo-jersey-crew-studio-wide.jpg" alt="The Reincarnated crew in camo jerseys" fill sizes="100vw" quality={85} className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-ink via-transparent to-transparent" />
        </div>
      </section>

      {/* Chapters */}
      <section className="py-24 sm:py-32">
        <Container>
          {chapters.map((c) =>
            c.n === "02" ? (
              // The phoenix: ash on one wing, fire on the other — the rebirth, in one image
              <article key={c.n} className="-mx-4 my-6 grid items-center gap-10 bg-ink px-4 py-16 text-paper sm:-mx-8 sm:px-8 lg:-mx-12 lg:grid-cols-[120px_1fr_1fr] lg:gap-12 lg:px-12 lg:py-24">
                <span className="font-condensed text-xl text-paper/50">{c.n}</span>
                <div>
                  <h2 className="font-condensed text-6xl leading-[0.9] font-semibold uppercase sm:text-8xl">{c.title}</h2>
                  <p className="mt-8 max-w-xl text-lg leading-relaxed text-paper/75">{c.body}</p>
                  <p className="mt-8 font-serif text-2xl text-paper/90 italic">From ash, to fire, to flight.</p>
                </div>
                <Image src="/brand/reincarnated-logo-ntst.webp" alt="The Reincarnated phoenix, half ash and half fire" width={726} height={754} sizes="(min-width: 1024px) 40vw, 90vw" className="mx-auto w-full max-w-md" />
              </article>
            ) : (
              <article key={c.n} className="grid gap-6 border-t border-ink py-14 lg:grid-cols-[120px_1fr_1.3fr] lg:gap-12">
                <span className="font-condensed text-xl text-stone">{c.n}</span>
                <h2 className="font-condensed text-6xl leading-[0.9] font-semibold uppercase sm:text-7xl">{c.title}</h2>
                <p className="max-w-xl text-lg leading-relaxed text-ink/75">{c.body}</p>
              </article>
            ),
          )}
        </Container>
      </section>

      {/* Values strip */}
      <section className="border-y border-line">
        <Container className="grid grid-cols-2 lg:grid-cols-4">
          {["Transformation", "Rebirth", "Evolution", "Individuality"].map((v, i) => (
            <div key={v} className={`py-12 ${i % 2 ? "pl-6 sm:pl-10" : "pr-6"} ${i > 0 ? "lg:border-l lg:border-line lg:pl-10" : ""}`}>
              <span className="font-condensed text-sm text-stone">0{i + 1}</span>
              <p className="mt-3 font-serif text-3xl italic sm:text-4xl">{v}</p>
            </div>
          ))}
        </Container>
      </section>

      {/* CTA */}
      <section className="py-24 text-center sm:py-32">
        <Container>
          <p className="font-condensed text-[12vw] leading-[0.85] font-semibold uppercase lg:text-[7vw]">
            Become
            <span className="text-outline-ink block font-light">who’s next.</span>
          </p>
          <div className="mt-12 flex flex-wrap justify-center gap-3">
            <Link href="/shop" className={buttonClasses("solid", "lg")}>
              Shop the collection
            </Link>
            <Link href="/collections" className={buttonClasses("outline", "lg")}>
              See the drops
            </Link>
          </div>
        </Container>
      </section>
    </>
  );
}
