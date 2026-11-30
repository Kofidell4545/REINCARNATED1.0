import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { AdminPage, Badge, EmptyState, PageHeader } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { listCollections } from "@/lib/catalog/admin-queries";
import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

export const metadata: Metadata = { title: "Collections" };

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const isUpcoming = (d: Date | null) => d != null && d.getTime() > Date.now();

export default async function CollectionsPage() {
  await requireAdmin();
  const rows = await listCollections();

  return (
    <AdminPage>
      <PageHeader
        eyebrow="Catalogue"
        title="Collections"
        actions={
          <Link href="/admin/collections/new" className={buttonClasses("solid", "md")}>
            <Plus className="size-4" strokeWidth={1.5} /> New collection
          </Link>
        }
      />
      {rows.length === 0 ? (
        <EmptyState
          title="No collections yet"
          body="Group products into drops, campaigns and limited editions."
          action={
            <Link href="/admin/collections/new" className={buttonClasses("solid", "md")}>
              Create a collection
            </Link>
          }
        />
      ) : (
        <ul className="grid gap-px border border-line bg-line sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((c) => {
            const upcoming = isUpcoming(c.dropAt);
            return (
              <li key={c.id} className="bg-paper">
                <Link href={`/admin/collections/${c.id}`} className="group block">
                  <div className="relative aspect-[16/9] bg-bone">
                    {c.image && <Image src={c.image} alt="" fill sizes="400px" className="object-cover" />}
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-serif text-2xl group-hover:underline">{c.name}</p>
                      <span className="text-xs text-stone">{c.productCount} items</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {!c.isVisible && <Badge tone="amber">Hidden</Badge>}
                      {c.isFeatured && <Badge>Featured</Badge>}
                      {c.isLimited && <Badge>Limited</Badge>}
                      {c.dropAt && <Badge tone={upcoming ? "dark" : "neutral"}>{upcoming ? "Drops" : "Dropped"} {dateFmt.format(c.dropAt)}</Badge>}
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </AdminPage>
  );
}
