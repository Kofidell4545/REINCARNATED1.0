import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { AdminPage, Badge, EmptyState, PageHeader } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { getProductCounts, listAdminProducts, listCategories, LOW_STOCK, type ProductStatusFilter } from "@/lib/catalog/admin-queries";
import { cn } from "@/lib/cn";
import { formatMoney, isOnSale } from "@/lib/money";
import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

export const metadata: Metadata = { title: "Products" };

const tabs: { id: ProductStatusFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "draft", label: "Drafts" },
  { id: "archived", label: "Archived" },
  { id: "low-stock", label: "Low stock" },
  { id: "sold-out", label: "Sold out" },
];

export default async function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const status = (tabs.find((t) => t.id === sp.status)?.id ?? "all") as ProductStatusFilter;
  const categoryId = typeof sp.category === "string" && sp.category ? sp.category : undefined;

  const [products, counts, categories] = await Promise.all([
    listAdminProducts({ q, status, categoryId }),
    getProductCounts(),
    listCategories(),
  ]);

  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { q: q || undefined, status: status === "all" ? undefined : status, category: categoryId, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/admin/products?${s}` : "/admin/products";
  };

  return (
    <AdminPage>
      <PageHeader
        eyebrow="Catalogue"
        title="Products"
        actions={
          <Link href="/admin/products/new" className={buttonClasses("solid", "md")}>
            <Plus className="size-4" strokeWidth={1.5} /> New product
          </Link>
        }
      />

      {/* Filters */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <nav className="flex flex-wrap gap-1" aria-label="Filter by status">
          {tabs.map((t) => {
            const n = t.id in counts ? counts[t.id as keyof typeof counts] : null;
            return (
              <Link
                key={t.id}
                href={href({ status: t.id === "all" ? undefined : t.id })}
                aria-current={status === t.id ? "page" : undefined}
                className={cn(
                  "eyebrow inline-flex h-9 items-center gap-2 border px-3 text-[0.62rem] transition-colors",
                  status === t.id ? "border-ink bg-ink text-paper" : "border-transparent hover:border-ink/30",
                )}
              >
                {t.label}
                {n != null && <span className="opacity-50">{n}</span>}
              </Link>
            );
          })}
        </nav>
        <form className="flex gap-2" action="/admin/products">
          {status !== "all" && <input type="hidden" name="status" value={status} />}
          <select name="category" defaultValue={categoryId ?? ""} aria-label="Category" className="h-9 border border-ink/20 bg-paper px-2 text-sm">
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-stone" />
            <input name="q" defaultValue={q} placeholder="Search products" aria-label="Search products" className="h-9 w-56 border border-ink/20 bg-paper pr-3 pl-8 text-sm outline-none focus:border-ink" />
          </div>
          <button className={buttonClasses("outline", "sm")}>Go</button>
        </form>
      </div>

      {products.length === 0 ? (
        counts.all === 0 ? (
          <EmptyState
            title="No products yet"
            body="Add your first piece: photos, sizes, colours, stock and price."
            action={
              <Link href="/admin/products/new" className={buttonClasses("solid", "md")}>
                Add a product
              </Link>
            }
          />
        ) : (
          <EmptyState title="Nothing matches" body="Try a different filter or search." />
        )
      ) : (
        <div className="overflow-x-auto border border-line">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-line text-left">
                <th className="eyebrow py-3 pl-4 text-[0.6rem] text-stone">Product</th>
                <th className="eyebrow py-3 text-[0.6rem] text-stone">Status</th>
                <th className="eyebrow py-3 text-[0.6rem] text-stone">Category</th>
                <th className="eyebrow py-3 text-right text-[0.6rem] text-stone">Stock</th>
                <th className="eyebrow py-3 pr-4 text-right text-[0.6rem] text-stone">Price</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const soldOut = p.soldOut || p.stock === 0;
                return (
                  <tr key={p.id} className="group border-b border-line last:border-b-0 hover:bg-bone/40">
                    <td className="py-3 pl-4">
                      <Link href={`/admin/products/${p.id}`} className="flex items-center gap-4">
                        <span className="relative size-14 shrink-0 border border-line bg-bone/50">
                          {p.image && <Image src={p.image} alt="" fill sizes="56px" className="object-contain" />}
                        </span>
                        <span>
                          <span className="block font-medium group-hover:underline">{p.name}</span>
                          <span className="mt-1 flex flex-wrap gap-1">
                            {p.isNewArrival && <Badge>New</Badge>}
                            {p.isFeatured && <Badge>Featured</Badge>}
                            {p.isLimited && <Badge>Limited</Badge>}
                            {isOnSale(p) && <Badge tone="red">Sale</Badge>}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td>
                      <Badge tone={p.status === "active" ? "green" : p.status === "draft" ? "amber" : "neutral"}>{p.status}</Badge>
                    </td>
                    <td className="text-stone">{p.categoryName ?? "—"}</td>
                    <td className="text-right tabular-nums">
                      {soldOut ? (
                        <Badge tone="red">Sold out</Badge>
                      ) : (
                        <span className={cn(p.stock <= LOW_STOCK && "text-amber-700")}>{p.stock}</span>
                      )}
                    </td>
                    <td className="pr-4 text-right tabular-nums">
                      {isOnSale(p) ? (
                        <>
                          <span className="text-accent">{formatMoney(p.salePrice!)}</span>
                          <span className="ml-2 text-xs text-stone line-through">{formatMoney(p.price)}</span>
                        </>
                      ) : (
                        formatMoney(p.price)
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </AdminPage>
  );
}
