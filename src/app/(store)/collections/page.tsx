import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { ListingHero } from "@/components/store/listing";
import { getCollections } from "@/lib/catalog/store";

export const metadata: Metadata = { title: "Collections", description: "Drops, campaigns and limited editions from Reincarnated." };

const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default async function CollectionsPage() {
  const collections = await getCollections();

  return (
    <>
      <ListingHero eyebrow="Drops & campaigns" title="Collections" intro="Each collection is a chapter. Every drop, a new life." />
      <Container className="pb-24">
        {collections.length === 0 ? (
          <p className="border border-dashed border-ink/20 px-6 py-24 text-center text-sm text-stone">The first collection is on its way.</p>
        ) : (
          <ul className="grid gap-x-5 gap-y-16 md:grid-cols-2">
            {collections.map((c, i) => (
              <li key={c.id} className={i === 0 ? "md:col-span-2" : undefined}>
                <Link href={`/collections/${c.slug}`} className="group block">
                  <div className={`relative overflow-hidden bg-ink ${i === 0 ? "aspect-[4/5] sm:aspect-[16/8]" : "aspect-[4/5]"}`}>
                    {c.image && (
                      <Image
                        src={c.image}
                        alt=""
                        fill
                        priority={i === 0}
                        sizes={i === 0 ? "100vw" : "50vw"}
                        className="object-cover transition-transform duration-[1.2s] ease-sharp group-hover:scale-[1.04]"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-6 p-5 text-paper sm:p-8">
                      <div>
                        <span className="eyebrow text-paper/70">
                          {String(i + 1).padStart(2, "0")} · {c.count} pieces
                          {c.isLimited && " · Limited"}
                        </span>
                        <h2 className="mt-3 font-condensed text-5xl leading-[0.9] font-semibold uppercase sm:text-7xl">{c.name}</h2>
                        {c.dropAt && <p className="mt-3 text-sm text-paper/70">Dropped {fmt.format(new Date(c.dropAt))}</p>}
                      </div>
                      <span className="grid size-14 shrink-0 place-items-center rounded-full border border-paper/50 transition-colors duration-500 group-hover:bg-paper group-hover:text-ink">
                        <ArrowUpRight className="size-5" strokeWidth={1.25} />
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Container>
    </>
  );
}
