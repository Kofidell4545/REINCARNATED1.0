import type { Metadata } from "next";
import { CollectionForm } from "@/components/admin/collection-form";
import { AdminPage, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

export const metadata: Metadata = { title: "New collection" };

export default async function NewCollectionPage() {
  await requireAdmin();
  return (
    <AdminPage>
      <PageHeader title="New collection" back={{ href: "/admin/collections", label: "Collections" }} />
      <CollectionForm
        initial={{ name: "", description: "", image: null, isFeatured: false, isLimited: false, isVisible: true, dropAt: "" }}
      />
    </AdminPage>
  );
}
