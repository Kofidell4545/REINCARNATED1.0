import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPage } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";
import { getAdminProduct, listCategories, listCollections } from "@/lib/catalog/admin-queries";
import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

export const metadata: Metadata = { title: "Edit product" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditProductPage({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const { created } = await searchParams;
  if (!UUID.test(id)) notFound();

  const [p, categories, collections] = await Promise.all([getAdminProduct(id), listCategories(), listCollections()]);
  if (!p) notFound();

  return (
    <AdminPage className="pt-0">
      <ProductForm
        justCreated={created === "1"}
        categories={categories}
        collections={collections}
        initial={{
          id: p.id,
          name: p.name,
          slug: p.slug,
          description: p.description,
          categoryId: p.categoryId,
          collectionIds: p.collections.map((c) => c.collectionId),
          status: p.status,
          price: p.price,
          salePrice: p.salePrice,
          sizes: p.sizes,
          colours: p.colours,
          isNewArrival: p.isNewArrival,
          isFeatured: p.isFeatured,
          isLimited: p.isLimited,
          soldOut: p.soldOut,
          images: p.images.map((i) => ({ url: i.url, alt: i.alt, colour: i.colour, width: i.width, height: i.height })),
          variants: p.variants.map((v) => ({ size: v.size, colour: v.colour, stock: v.stock, sku: v.sku })),
        }}
      />
    </AdminPage>
  );
}
