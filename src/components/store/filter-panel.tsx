"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/cn";

type Facets = {
  sizes: string[];
  colours: { name: string; hex: string }[];
  categories?: { name: string; slug: string }[];
};

const sorts = [
  { id: "featured", label: "Featured" },
  { id: "new", label: "Newest" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
];

/** Filter bar + slide-in filter panel. All state lives in the URL, so filtered pages can be shared. */
export function FilterBar({ facets, total }: { facets: Facets; total: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  const get = (k: string) => params.get(k)?.split(",").filter(Boolean) ?? [];
  const activeCount = ["size", "colour", "category"].reduce((a, k) => a + get(k).length, 0) + (params.get("min") ? 1 : 0) + (params.get("max") ? 1 : 0) + (params.get("sale") ? 1 : 0) + (params.get("stock") ? 1 : 0);

  function update(patch: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v == null || v === "") next.delete(k);
      else next.set(k, v);
    }
    const qs = next.toString();
    start(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  function toggle(key: string, value: string) {
    const cur = get(key);
    const nextVals = cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value];
    update({ [key]: nextVals.join(",") || null });
  }

  useEffect(() => {
    if (!open) return;
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <div className="under-header sticky top-16 z-30 -mx-4 mb-8 flex items-center justify-between gap-4 border-y border-line bg-paper/90 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12">
        <button type="button" onClick={() => setOpen(true)} className="eyebrow inline-flex items-center gap-2">
          <SlidersHorizontal className="size-3.5" strokeWidth={1.5} /> Filter {activeCount > 0 && <span className="grid size-5 place-items-center bg-ink text-[0.6rem] text-paper">{activeCount}</span>}
        </button>
        <span className={cn("text-xs text-stone transition-opacity", pending && "opacity-40")}>
          {total} {total === 1 ? "piece" : "pieces"}
        </span>
        <label className="flex items-center gap-2">
          <span className="eyebrow hidden text-stone sm:inline">Sort</span>
          <select
            value={params.get("sort") ?? "featured"}
            onChange={(e) => update({ sort: e.target.value === "featured" ? null : e.target.value })}
            className="eyebrow cursor-pointer bg-transparent text-right outline-none [field-sizing:content]"
            aria-label="Sort by"
          >
            {sorts.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Panel */}
      <div className={cn("fixed inset-0 z-[70]", open ? "" : "pointer-events-none")} aria-hidden={!open}>
        <div onClick={() => setOpen(false)} className={cn("absolute inset-0 bg-ink/40 transition-opacity duration-500", open ? "opacity-100" : "opacity-0")} />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Filters"
          inert={!open}
          className={cn("absolute inset-y-0 left-0 flex w-full max-w-sm flex-col bg-paper transition-transform duration-500 ease-sharp", open ? "translate-x-0" : "-translate-x-full")}
        >
          <header className="flex items-center justify-between border-b border-line px-5 py-5">
            <h2 className="font-condensed text-2xl font-semibold uppercase">Filter</h2>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close filters" className="grid size-10 place-items-center hover:bg-bone">
              <X className="size-5" strokeWidth={1.25} />
            </button>
          </header>
          <div className="flex-1 space-y-8 overflow-y-auto px-5 py-6">
            {facets.categories && facets.categories.length > 0 && (
              <FilterGroup title="Category">
                <div className="flex flex-wrap gap-2">
                  {facets.categories.map((c) => (
                    <Chip key={c.slug} on={get("category").includes(c.slug)} onClick={() => update({ category: get("category").includes(c.slug) ? null : c.slug })}>
                      {c.name}
                    </Chip>
                  ))}
                </div>
              </FilterGroup>
            )}
            {facets.sizes.length > 0 && (
              <FilterGroup title="Size">
                <div className="grid grid-cols-4 gap-2">
                  {facets.sizes.map((s) => (
                    <Chip key={s} on={get("size").includes(s)} onClick={() => toggle("size", s)}>
                      {s}
                    </Chip>
                  ))}
                </div>
              </FilterGroup>
            )}
            {facets.colours.length > 0 && (
              <FilterGroup title="Colour">
                <div className="flex flex-wrap gap-2">
                  {facets.colours.map((c) => (
                    <Chip key={c.name} on={get("colour").includes(c.name)} onClick={() => toggle("colour", c.name)}>
                      <span className="size-3 border border-ink/20" style={{ background: c.hex }} />
                      {c.name}
                    </Chip>
                  ))}
                </div>
              </FilterGroup>
            )}
            <FilterGroup title="Price (GH₵)">
              <PriceRange min={params.get("min") ?? ""} max={params.get("max") ?? ""} onApply={(min, max) => update({ min, max })} />
            </FilterGroup>
            <FilterGroup title="Only show">
              <div className="flex flex-wrap gap-2">
                <Chip on={params.get("sale") === "1"} onClick={() => update({ sale: params.get("sale") === "1" ? null : "1" })}>
                  On sale
                </Chip>
                <Chip on={params.get("stock") === "1"} onClick={() => update({ stock: params.get("stock") === "1" ? null : "1" })}>
                  In stock
                </Chip>
              </div>
            </FilterGroup>
          </div>
          <footer className="grid grid-cols-2 gap-2 border-t border-line px-5 py-4">
            <button
              type="button"
              onClick={() => update({ size: null, colour: null, category: null, min: null, max: null, sale: null, stock: null })}
              className={buttonClasses("outline", "md")}
            >
              Clear all
            </button>
            <button type="button" onClick={() => setOpen(false)} className={buttonClasses("solid", "md")}>
              Show {total}
            </button>
          </footer>
        </aside>
      </div>
    </>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="eyebrow mb-3 text-stone">{title}</legend>
      {children}
    </fieldset>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 border px-3 text-sm transition-colors duration-200",
        on ? "border-ink bg-ink text-paper" : "border-ink/20 hover:border-ink",
      )}
    >
      {children}
    </button>
  );
}

function PriceRange({ min, max, onApply }: { min: string; max: string; onApply: (min: string | null, max: string | null) => void }) {
  const [lo, setLo] = useState(min);
  const [hi, setHi] = useState(max);
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onApply(lo.trim() || null, hi.trim() || null);
      }}
    >
      <input value={lo} onChange={(e) => setLo(e.target.value.replace(/[^\d.]/g, ""))} inputMode="decimal" placeholder="Min" aria-label="Minimum price" className="h-10 w-full border border-ink/20 bg-paper px-3 text-sm outline-none focus:border-ink" />
      <span className="text-stone">–</span>
      <input value={hi} onChange={(e) => setHi(e.target.value.replace(/[^\d.]/g, ""))} inputMode="decimal" placeholder="Max" aria-label="Maximum price" className="h-10 w-full border border-ink/20 bg-paper px-3 text-sm outline-none focus:border-ink" />
      <button className={buttonClasses("outline", "sm", "h-10")}>Go</button>
    </form>
  );
}
