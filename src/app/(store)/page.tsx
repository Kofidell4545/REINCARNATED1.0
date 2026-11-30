import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { HeroSlider } from "@/components/home/hero-slider";
import { ProductCard } from "@/components/store/product-card";
import { DropCountdown } from "@/components/store/drop-countdown";
import type { HeroSlide } from "@/content/hero";
import { getHeroSlides } from "@/lib/editorial";
import { getLivePromotions } from "@/lib/promotions/store";
import { getTheme } from "@/lib/promotions/themes";
import { getActiveProducts, getBestSellers, getCategories, getCollections, toCards, type StoreCard } from "@/lib/catalog/store";

export default async function Home() {
  const [products, bestSellers, categories, collections, promos, heroSlides] = await Promise.all([
    getActiveProducts(),
    getBestSellers(4),
    getCategories(),
    getCollections(),
    getLivePromotions(),
    getHeroSlides(),
  ]);

  // Live campaigns lead the hero, ahead of the regular slides
  const promoSlides: HeroSlide[] = promos
    .filter((p) => p.showInHero)
    .map((p) => ({ id: `promo-${p.id}`, layout: "promo", tone: getTheme(p.theme).tone, image: "", alt: "", eyebrow: "", title: p.headline, cta: { label: p.ctaLabel, href: p.ctaHref }, promo: p }));

  const newArrivals = toCards(products.filter((p) => p.isNewArrival)).slice(0, 8);
  const featured = collections.find((c) => c.isFeatured) ?? collections[0];
  const drops = collections.filter((c) => c.dropAt || c.isLimited).slice(0, 3);
  const limited = products.filter((p) => p.isLimited && !p.soldOut);
  const shownCategories = categories.filter((c) => c.count > 0);

  return (
    <>
      <HeroSlider slides={[...promoSlides, ...heroSlides]} />

      {/* Motto marquee */}
      <div className="overflow-hidden border-b border-ink bg-ink py-4 text-paper" aria-hidden>
        <div className="marquee flex w-max gap-10 font-condensed text-2xl font-semibold whitespace-nowrap uppercase sm:text-3xl">
          {Array.from({ length: 2 }).map((_, k) => (
            <div key={k} className="flex gap-10">
              {Array.from({ length: 6 }).map((_, i) => (
                <span key={i} className="flex items-center gap-10">
                  Never the same twice <span className="text-accent">✦</span>
                  <span className="text-outline font-light">Reincarnated</span> <span className="text-accent">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* New arrivals */}
      {newArrivals.length > 0 && (
        <Section eyebrow="Just landed" title="New arrivals" href="/new-in" linkLabel="Shop new in">
          <Rail products={newArrivals} />
        </Section>
      )}

      {/* Featured collection */}
      {featured && (
        <section className="relative overflow-hidden bg-ink text-paper">
          <Link href={`/collections/${featured.slug}`} className="group grid lg:grid-cols-2">
            <div className="relative aspect-square overflow-hidden lg:aspect-auto lg:min-h-[85svh]">
              {featured.image && (
                <Image src={featured.image} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" quality={85} className="object-cover transition-transform duration-[1.4s] ease-sharp group-hover:scale-[1.04]" />
              )}
              <div aria-hidden className="hero-grain absolute inset-0" />
            </div>
            <div className="flex flex-col justify-between gap-12 px-4 py-14 sm:px-8 lg:px-16 lg:py-20">
              <span className="eyebrow text-paper/60">Featured collection · {featured.count} pieces</span>
              <div>
                <h2 className="font-condensed text-[17vw] leading-[0.82] font-semibold uppercase lg:text-[6.5vw]">{featured.name}</h2>
                {featured.description && <p className="mt-8 max-w-md font-serif text-2xl leading-snug text-paper/80 italic">{featured.description}</p>}
              </div>
              <span className="eyebrow inline-flex items-center gap-3">
                <span className="grid size-14 place-items-center rounded-full border border-paper/40 transition-colors duration-500 group-hover:bg-paper group-hover:text-ink">
                  <ArrowUpRight className="size-5" strokeWidth={1.25} />
                </span>
                Explore the collection
              </span>
            </div>
          </Link>
        </section>
      )}

      {/* Categories */}
      {shownCategories.length > 0 && (
        <Section eyebrow="Browse" title="Shop by category" href="/shop" linkLabel="Shop all">
          <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {shownCategories.map((c, i) => (
              <li key={c.slug}>
                <Link href={`/shop/${c.slug}`} className="group relative block aspect-[3/4] overflow-hidden bg-bone">
                  {c.image && (
                    <Image
                      src={c.image}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 25vw, 50vw"
                      className={`transition-transform duration-700 ease-sharp group-hover:scale-105 ${/\.(webp|png)$/i.test(c.image) ? "object-contain p-[10%]" : "object-cover"}`}
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4 text-paper">
                    <span>
                      <span className="block font-condensed text-xs opacity-70">0{i + 1}</span>
                      <span className="font-condensed text-3xl font-semibold uppercase sm:text-4xl">{c.name}</span>
                    </span>
                    <span className="text-xs opacity-80">{c.count}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-2">
            {categories
              .filter((c) => c.count === 0)
              .map((c) => (
                <Link key={c.slug} href={`/shop/${c.slug}`} className="eyebrow inline-flex h-9 items-center border border-ink/20 px-4 hover:border-ink">
                  {c.name}
                </Link>
              ))}
          </div>
        </Section>
      )}

      {/* Best sellers */}
      {bestSellers.length > 0 && (
        <Section eyebrow="Most wanted" title="Best sellers" href="/shop" linkLabel="Shop all" tone="bone">
          <Rail products={toCards(bestSellers).slice(0, 4)} />
        </Section>
      )}

      {/* Drops & limited */}
      {(drops.length > 0 || limited.length > 0) && (
        <Section eyebrow="Available drops" title="Limited & drops" href="/collections" linkLabel="All collections">
          <div className="grid gap-5 lg:grid-cols-2">
            {drops.map((c) => (
              <Link key={c.slug} href={`/collections/${c.slug}`} className="group relative flex min-h-80 flex-col justify-between overflow-hidden bg-ink p-6 text-paper sm:p-8">
                {c.image && <Image src={c.image} alt="" fill sizes="50vw" className="object-cover opacity-40 transition-transform duration-1000 ease-sharp group-hover:scale-105" />}
                <span className="eyebrow relative text-paper/70">{c.isLimited ? "Limited edition" : "Drop"}</span>
                <div className="relative">
                  <h3 className="font-condensed text-5xl font-semibold uppercase">{c.name}</h3>
                  {c.dropAt && <DropCountdown dropAt={c.dropAt} className="mt-4" />}
                </div>
              </Link>
            ))}
            {limited.slice(0, drops.length ? 1 : 2).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </Section>
      )}

      {/* About teaser */}
      <section className="border-t border-line py-24 sm:py-32">
        <Container className="grid gap-12 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <div>
            <Image src="/brand/phoenix-mark.webp" alt="" width={634} height={452} sizes="200px" className="mb-8 w-36 sm:w-48" />
            <span className="eyebrow text-stone">The story</span>
            <p className="mt-6 font-condensed text-[13vw] leading-[0.85] font-semibold uppercase lg:text-[6.5vw]">
              Rise from
              <span className="text-outline-ink block font-light">the ashes.</span>
            </p>
          </div>
          <div>
            <p className="font-serif text-2xl leading-snug italic sm:text-3xl">Reincarnated is more than clothing. It’s a movement built around transformation, resilience and becoming a better version of yourself.</p>
            <p className="mt-6 text-ink/70">Like the phoenix, we rise from what burned us — and come back new. Never the same twice.</p>
            <Link href="/about" className="eyebrow link-sharp mt-8 inline-flex items-center gap-2">
              Read our story <ArrowUpRight className="size-3.5" strokeWidth={1.5} />
            </Link>
          </div>
        </Container>
      </section>
    </>
  );
}

function Section({
  eyebrow,
  title,
  href,
  linkLabel,
  tone,
  children,
}: {
  eyebrow: string;
  title: string;
  href: string;
  linkLabel: string;
  tone?: "bone";
  children: React.ReactNode;
}) {
  return (
    <section className={tone === "bone" ? "bg-bone/60 py-20 sm:py-28" : "py-20 sm:py-28"}>
      <Container>
        <div className="mb-10 flex items-end justify-between gap-6 border-b border-ink pb-5">
          <div>
            <span className="eyebrow text-stone">{eyebrow}</span>
            <h2 className="mt-2 font-condensed text-5xl leading-none font-semibold uppercase sm:text-7xl">{title}</h2>
          </div>
          <Link href={href} className="eyebrow link-sharp shrink-0 inline-flex items-center gap-2">
            {linkLabel} <ArrowUpRight className="size-3.5" strokeWidth={1.5} />
          </Link>
        </div>
        {children}
      </Container>
    </section>
  );
}

/** Horizontal scroll on phones, grid on desktop. */
function Rail({ products }: { products: StoreCard[] }) {
  return (
    <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 lg:grid-cols-4">
      {products.map((p) => (
        <li key={`${p.id}:${p.colour ?? ""}`} className="w-[72vw] shrink-0 snap-start sm:w-auto">
          <ProductCard product={p} />
        </li>
      ))}
    </ul>
  );
}
