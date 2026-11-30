import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";
import { listCategories, listCollections } from "@/lib/catalog/admin-queries";
import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

export const metadata: Metadata = { title: "New product" };

export default async function NewProductPage() {
  await requireAdmin();
  const [categories, collections] = await Promise.all([listCategories(), listCollections()]);

  return (
    <AdminPage className="pt-0">
      <ProductForm
        categories={categories}
        collections={collections}
        initial={{
          name: "",
          slug: "",
          description: "",
          categoryId: null,
          collectionIds: [],
          status: "draft",
          price: null,
          salePrice: null,
          sizes: ["S", "M", "L", "XL", "XXL"],
          colours: [],
          isNewArrival: true,
          isFeatured: false,
          isLimited: false,
          soldOut: false,
          images: [],
          variants: [],
        }}
      />
    </AdminPage>
  );
}
