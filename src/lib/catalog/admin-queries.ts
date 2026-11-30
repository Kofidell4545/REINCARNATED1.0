import "server-only";
import { and, asc, count, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { category, collection, product, productImage, productVariant } from "@/db/schema";

export type ProductStatusFilter = "all" | "active" | "draft" | "archived" | "low-stock" | "sold-out";

export const LOW_STOCK = 3;

/** Products table for the admin list. */
export async function listAdminProducts({ q, status, categoryId }: { q?: string; status: ProductStatusFilter; categoryId?: string }) {
  const stock = sql<number>`coalesce((select sum(${productVariant.stock}) from ${productVariant} where ${productVariant.productId} = ${product.id}), 0)`;
  const image = sql<string | null>`(select ${productImage.url} from ${productImage} where ${productImage.productId} = ${product.id} order by ${productImage.sortOrder} limit 1)`;

  const where: SQL[] = [];
  if (q) where.push(or(ilike(product.name, `%${q}%`), ilike(product.slug, `%${q}%`))!);
  if (categoryId) where.push(eq(product.categoryId, categoryId));
  if (status === "active" || status === "draft" || status === "archived") where.push(eq(product.status, status));
  if (status === "low-stock") where.push(sql`${stock} between 1 and ${LOW_STOCK}`);
  if (status === "sold-out") where.push(or(eq(product.soldOut, true), sql`${stock} = 0`)!);

  return db
    .select({
      id: product.id,
      name: product.name,
      slug: product.slug,
      status: product.status,
      price: product.price,
      salePrice: product.salePrice,
      soldOut: product.soldOut,
      isNewArrival: product.isNewArrival,
      isFeatured: product.isFeatured,
      isLimited: product.isLimited,
      categoryName: category.name,
      stock: stock.mapWith(Number),
      image,
      updatedAt: product.updatedAt,
    })
    .from(product)
    .leftJoin(category, eq(category.id, product.categoryId))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(product.updatedAt));
}

export async function getProductCounts() {
  const rows = await db.select({ status: product.status, n: count() }).from(product).groupBy(product.status);
  const by = Object.fromEntries(rows.map((r) => [r.status, r.n])) as Record<string, number>;
  return { all: rows.reduce((a, r) => a + r.n, 0), active: by.active ?? 0, draft: by.draft ?? 0, archived: by.archived ?? 0 };
}

export async function getAdminProduct(id: string) {
  return db.query.product.findFirst({
    where: eq(product.id, id),
    with: {
      images: { orderBy: [asc(productImage.sortOrder)] },
      variants: true,
      collections: { columns: { collectionId: true } },
    },
  });
}

export async function listCategories() {
  return db
    .select({
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      sortOrder: category.sortOrder,
      // table names spelled out: in a single-table select Drizzle leaves columns unqualified
      productCount: sql<number>`(select count(*) from "product" p where p."category_id" = "category"."id")`.mapWith(Number),
    })
    .from(category)
    .orderBy(asc(category.sortOrder), asc(category.name));
}

export async function listCollections() {
  return db
    .select({
      id: collection.id,
      name: collection.name,
      slug: collection.slug,
      description: collection.description,
      image: collection.image,
      isFeatured: collection.isFeatured,
      isLimited: collection.isLimited,
      isVisible: collection.isVisible,
      dropAt: collection.dropAt,
      productCount: sql<number>`(select count(*) from "product_collection" pc where pc."collection_id" = "collection"."id")`.mapWith(Number),
    })
    .from(collection)
    .orderBy(asc(collection.sortOrder), desc(collection.createdAt));
}

export async function getCollection(id: string) {
  const [row] = await db.select().from(collection).where(eq(collection.id, id)).limit(1);
  return row ?? null;
}
