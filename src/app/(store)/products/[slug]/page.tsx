import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/ui/container";
import { ProductGrid } from "@/components/store/product-card";
import { ProductView } from "@/components/store/product-view";
import { getActiveProducts, getProductBySlug, toCards } from "@/lib/catalog/store";
import { getSettings } from "@/lib/settings-store";

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) notFound(); // runs before streaming, so a real 404 status is sent
  return {
    title: p.name,
    description: p.description.slice(0, 160) || `${p.name} by Reincarnated.`,
    openGraph: { images: p.images[0] ? [{ url: p.images[0].url }] : undefined },
  };
}

export default function ProductPage({ params, searchParams }: PageProps<"/products/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-svh bg-bone" />}>
      <ProductContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ProductContent({ params, searchParams }: Pick<PageProps<"/products/[slug]">, "params" | "searchParams">) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const colour = typeof sp.colour === "string" ? sp.colour : undefined;
  const p = await getProductBySlug(slug);
  if (!p) notFound();

  const [all, settings] = await Promise.all([getActiveProducts(), getSettings()]);
  const related = toCards(all.filter((x) => x.id !== p.id))
    .sort((a, b) => Number(b.categorySlug === p.categorySlug) - Number(a.categorySlug === p.categorySlug) || Number(a.soldOut) - Number(b.soldOut))
    .slice(0, 4);

  return (
    <>
      {/* key: switching colourway via a card link resets the picker */}
      <ProductView key={colour ?? ""} product={p} initialColour={colour} deliveryTimes={{ accra: settings.delivery.accraTime, other: settings.delivery.otherTime }} />
      {related.length > 0 && (
        <section className="border-t border-line py-20">
          <Container>
            <div className="mb-10 flex items-end justify-between border-b border-ink pb-4">
              <h2 className="font-condensed text-4xl font-semibold uppercase sm:text-5xl">You may also like</h2>
            </div>
            <ProductGrid products={related} priorityCount={0} />
          </Container>
        </section>
      )}
    </>
  );
}
