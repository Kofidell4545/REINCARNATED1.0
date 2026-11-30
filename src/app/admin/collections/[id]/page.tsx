import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CollectionForm } from "@/components/admin/collection-form";
import { AdminPage, PageHeader } from "@/components/admin/ui";
import { listCollections } from "@/lib/catalog/admin-queries";
import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

export const metadata: Metadata = { title: "Edit collection" };

/** Date → "YYYY-MM-DDTHH:mm" in Ghana time (GMT, no DST) for datetime-local inputs. */
function toLocalInput(d: Date | null) {
  return d ? d.toISOString().slice(0, 16) : "";
}

export default async function EditCollectionPage({ params }: PageProps<"/admin/collections/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const c = (await listCollections()).find((x) => x.id === id);
  if (!c) notFound();

  return (
    <AdminPage>
      <PageHeader title={c.name} eyebrow="Collection" back={{ href: "/admin/collections", label: "Collections" }} />
      <CollectionForm
        initial={{
          id: c.id,
          name: c.name,
          description: c.description ?? "",
          image: c.image,
          isFeatured: c.isFeatured,
          isLimited: c.isLimited,
          isVisible: c.isVisible,
          dropAt: toLocalInput(c.dropAt),
          productCount: c.productCount,
        }}
      />
    </AdminPage>
  );
}
