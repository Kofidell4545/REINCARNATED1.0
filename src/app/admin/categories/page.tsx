import type { Metadata } from "next";
import { CategoryManager } from "@/components/admin/category-manager";
import { AdminPage, PageHeader } from "@/components/admin/ui";
import { listCategories } from "@/lib/catalog/admin-queries";
import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  await requireAdmin();
  const rows = await listCategories();
  return (
    <AdminPage className="max-w-4xl">
      <PageHeader eyebrow="Catalogue" title="Categories" />
      <p className="mb-6 max-w-xl text-sm text-stone">
        Categories are the main shop sections customers browse, like T-Shirts or Jorts. The order here is the order in the
        shop menu.
      </p>
      <CategoryManager rows={rows} />
    </AdminPage>
  );
}
