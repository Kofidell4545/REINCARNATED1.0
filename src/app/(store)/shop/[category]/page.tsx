import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/ui/container";
import { Listing, ListingHero } from "@/components/store/listing";
import { getCategories } from "@/lib/catalog/store";
import { cn } from "@/lib/cn";

export async function generateMetadata({ params }: PageProps<"/shop/[category]">): Promise<Metadata> {
  const { category } = await params;
  const c = (await getCategories()).find((x) => x.slug === category);
  if (!c) notFound(); // runs before streaming, so a real 404 status is sent
  return { title: c.name };
}

export default function CategoryPage({ params, searchParams }: PageProps<"/shop/[category]">) {
  return (
    <Suspense fallback={<Container className="min-h-svh pt-40" />}>
      <CategoryContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function CategoryContent({ params, searchParams }: Pick<PageProps<"/shop/[category]">, "params" | "searchParams">) {
  const { category } = await params;
  const categories = await getCategories();
  const c = categories.find((x) => x.slug === category);
  if (!c) notFound();

  return (
    <>
      <ListingHero eyebrow={`Shop — ${String(categories.indexOf(c) + 1).padStart(2, "0")}`} title={c.name} intro={c.description}>
        <nav aria-label="Categories" className="mt-10 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <Link href="/shop" className="eyebrow inline-flex h-9 shrink-0 items-center border border-ink/20 px-4 hover:border-ink">
            All
          </Link>
          {categories.map((x) => (
            <Link
              key={x.slug}
              href={`/shop/${x.slug}`}
              aria-current={x.slug === c.slug ? "page" : undefined}
              className={cn("eyebrow inline-flex h-9 shrink-0 items-center border px-4", x.slug === c.slug ? "border-ink bg-ink text-paper" : "border-ink/20 hover:border-ink")}
            >
              {x.name}
            </Link>
          ))}
        </nav>
      </ListingHero>
      <Listing searchParams={searchParams} fixed={{ category: c.slug }} />
    </>
  );
}
