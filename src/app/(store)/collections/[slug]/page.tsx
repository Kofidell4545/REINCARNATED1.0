import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/ui/container";
import { Listing } from "@/components/store/listing";
import { DropCountdown } from "@/components/store/drop-countdown";
import { getCollections } from "@/lib/catalog/store";

export async function generateMetadata({ params }: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = (await getCollections()).find((x) => x.slug === slug);
  if (!c) notFound(); // runs before streaming, so a real 404 status is sent
  return { title: c.name, description: c.description ?? undefined };
}

export default function CollectionPage({ params, searchParams }: PageProps<"/collections/[slug]">) {
  return (
    <Suspense fallback={<div className="h-svh bg-ink" />}>
      <CollectionContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function CollectionContent({ params, searchParams }: Pick<PageProps<"/collections/[slug]">, "params" | "searchParams">) {
  const { slug } = await params;
  const c = (await getCollections()).find((x) => x.slug === slug);
  if (!c) notFound();

  return (
    <>
      <section data-dark-hero className="relative flex min-h-[80svh] items-end overflow-hidden bg-ink text-paper">
        {c.image && (
          <Image src={c.image} alt="" fill priority sizes="100vw" quality={85} className="object-cover opacity-80" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-ink/75" />
        <div aria-hidden className="hero-grain pointer-events-none absolute inset-0" />
        <Container className="relative pt-40 pb-14">
          <span className="eyebrow text-paper/70">
            Collection · {c.count} pieces{c.isLimited && " · Limited edition"}
          </span>
          <h1 className="mt-4 max-w-5xl font-condensed text-[16vw] leading-[0.82] font-semibold uppercase sm:text-[11vw] lg:text-[8vw]">{c.name}</h1>
          {c.description && <p className="mt-6 max-w-xl font-serif text-xl leading-snug text-paper/85 italic sm:text-2xl">{c.description}</p>}
          {c.dropAt && <DropCountdown dropAt={c.dropAt} className="mt-8" />}
        </Container>
      </section>
      <div className="pt-10">
        <Listing searchParams={searchParams} fixed={{ collection: c.slug }} />
      </div>
    </>
  );
}
