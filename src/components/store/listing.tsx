import Link from "next/link";
import { Suspense } from "react";
import { Container } from "@/components/ui/container";
import { FilterBar } from "@/components/store/filter-panel";
import { ProductGrid } from "@/components/store/product-card";
import { buttonClasses } from "@/components/ui/button";
import { applyFilters, facetsFor, getActiveProducts, getCategories, parseFilters, toCards, type Filters } from "@/lib/catalog/store";

type SP = Promise<Record<string, string | string[] | undefined>>;

/** Page header used by every listing page. */
export function ListingHero({ eyebrow, title, outline, intro, children }: { eyebrow: string; title: string; outline?: string; intro?: string | null; children?: React.ReactNode }) {
  return (
    <Container className="pt-32 pb-10 sm:pt-40">
      <span className="eyebrow text-stone">{eyebrow}</span>
      <h1 className="mt-4 font-condensed text-[17vw] leading-[0.82] font-semibold uppercase sm:text-[12vw] lg:text-[8vw]">
        {title}
        {outline && <span className="text-outline-ink block font-light">{outline}</span>}
      </h1>
      {intro && <p className="mt-6 max-w-xl text-base leading-relaxed text-ink/70">{intro}</p>}
      {children}
    </Container>
  );
}

/** Filterable product listing. `fixed` pins filters for the page (e.g. a category). */
export function Listing({ searchParams, fixed, showCategoryFilter }: { searchParams: SP; fixed?: Partial<Filters>; showCategoryFilter?: boolean }) {
  return (
    <Container className="pb-24">
      <Suspense fallback={<ListingSkeleton />}>
        <ListingResults searchParams={searchParams} fixed={fixed} showCategoryFilter={showCategoryFilter} />
      </Suspense>
    </Container>
  );
}

async function ListingResults({ searchParams, fixed, showCategoryFilter }: { searchParams: SP; fixed?: Partial<Filters>; showCategoryFilter?: boolean }) {
  const [sp, all, categories] = await Promise.all([searchParams, getActiveProducts(), getCategories()]);
  const filters = parseFilters(sp, fixed);
  // facets come from the page's base set (ignoring the user's own size/colour picks)
  const base = applyFilters(all, { ...filters, sizes: [], colours: [], min: undefined, max: undefined, sale: false, inStock: false, q: filters.q, category: fixed?.category ?? undefined });
  const results = toCards(applyFilters(all, filters), filters.colours);
  const facets = {
    ...facetsFor(base),
    categories: showCategoryFilter ? categories.filter((c) => c.count > 0).map((c) => ({ name: c.name, slug: c.slug })) : undefined,
  };

  return (
    <>
      {filters.q && (
        <p className="mb-6 text-sm text-stone">
          Results for <span className="text-ink">“{filters.q}”</span> ·{" "}
          <Link href="/shop" className="underline">
            clear search
          </Link>
        </p>
      )}
      <FilterBar facets={facets} total={results.length} />
      {results.length > 0 ? (
        <ProductGrid products={results} />
      ) : (
        <div className="grid place-items-center border border-dashed border-ink/20 px-6 py-24 text-center">
          <p className="display text-5xl">Nothing here yet.</p>
          <p className="mt-3 max-w-sm text-sm text-stone">
            {base.length === 0 ? "New pieces are on the way. Check the latest drop in the meantime." : "No pieces match these filters. Try removing one."}
          </p>
          <Link href="/shop" className={buttonClasses("solid", "md", "mt-8")}>
            Shop everything
          </Link>
        </div>
      )}
    </>
  );
}

function ListingSkeleton() {
  return (
    <div>
      <div className="mb-8 h-12 border-y border-line" />
      <div className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i}>
            <div className="aspect-[4/5] animate-pulse bg-bone" />
            <div className="mt-3 h-4 w-2/3 animate-pulse bg-bone" />
          </div>
        ))}
      </div>
    </div>
  );
}
