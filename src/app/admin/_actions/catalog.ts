"use server";

import { and, eq, ne, notInArray, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { db } from "@/db";
import { category, collection, product, productCollection, productImage, productVariant } from "@/db/schema";
import {
  categoryInput,
  collectionInput,
  productInput,
  variantKeys,
  type ActionResult,
  type CollectionInput,
  type ProductInput,
} from "@/lib/catalog/schemas";
import { requireAdmin } from "@/lib/session";
import { slugify } from "@/lib/slug";

/** Tag used by storefront caches. Any catalogue change refreshes the shop. */
const CATALOG_TAG = "catalog";

function firstIssue(error: { issues: { message: string }[] }) {
  return error.issues[0]?.message ?? "Please check the form";
}

async function uniqueSlug(
  table: typeof product | typeof category | typeof collection,
  base: string,
  excludeId?: string,
) {
  const root = slugify(base) || "item";
  for (let n = 1; n < 200; n++) {
    const candidate = n === 1 ? root : `${root}-${n}`;
    const where = excludeId ? and(eq(table.slug, candidate), ne(table.id, excludeId)) : eq(table.slug, candidate);
    const [hit] = await db.select({ id: table.id }).from(table).where(where).limit(1);
    if (!hit) return candidate;
  }
  return `${root}-${Date.now()}`;
}

/* ─────────────── Products ─────────────── */

export async function saveProduct(raw: ProductInput): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();
  const parsed = productInput.safeParse(raw);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const p = parsed.data;

  const colourNames = p.colours.map((c) => c.name);
  const stockByKey = new Map(p.variants.map((v) => [`${v.size}\u001f${v.colour}`, v]));
  // Rebuild variants from the options so the matrix is always complete and consistent.
  const variants = variantKeys(p.sizes, colourNames).map(({ size, colour }) => {
    const v = stockByKey.get(`${size}\u001f${colour}`);
    return { size, colour, stock: v?.stock ?? 0, sku: v?.sku || null };
  });

  const slug = await uniqueSlug(product, p.slug || p.name, p.id);
  const values = {
    name: p.name,
    slug,
    description: p.description,
    categoryId: p.categoryId,
    status: p.status,
    price: p.price,
    salePrice: p.salePrice,
    sizes: p.sizes,
    colours: p.colours,
    isNewArrival: p.isNewArrival,
    isFeatured: p.isFeatured,
    isLimited: p.isLimited,
    soldOut: p.soldOut,
  };

  try {
    const id = await db.transaction(async (tx) => {
      let id = p.id;
      if (id) {
        const [row] = await tx
          .update(product)
          .set({
            ...values,
            // first time it goes live
            publishedAt: p.status === "active" ? sql`coalesce(${product.publishedAt}, now())` : sql`${product.publishedAt}`,
          })
          .where(eq(product.id, id))
          .returning({ id: product.id });
        if (!row) throw new Error("Product not found");
      } else {
        const [row] = await tx
          .insert(product)
          .values({ ...values, publishedAt: p.status === "active" ? new Date() : null })
          .returning({ id: product.id });
        id = row.id;
      }

      // Images: replace in the given order
      await tx.delete(productImage).where(eq(productImage.productId, id));
      if (p.images.length) {
        await tx.insert(productImage).values(
          p.images.map((img, i) => ({
            productId: id!,
            url: img.url,
            alt: img.alt || p.name,
            colour: img.colour && colourNames.includes(img.colour) ? img.colour : null,
            width: img.width,
            height: img.height,
            sortOrder: i,
          })),
        );
      }

      // Variants: upsert so existing ids survive (orders will reference them), drop removed combos
      for (const v of variants) {
        await tx
          .insert(productVariant)
          .values({ productId: id, ...v })
          .onConflictDoUpdate({
            target: [productVariant.productId, productVariant.size, productVariant.colour],
            set: { stock: v.stock, sku: v.sku },
          });
      }
      const keep = variants.map((v) => `${v.size}\u001f${v.colour}`);
      await tx
        .delete(productVariant)
        .where(
          and(
            eq(productVariant.productId, id),
            notInArray(sql`${productVariant.size} || chr(31) || ${productVariant.colour}`, keep),
          ),
        );

      // Collections
      await tx.delete(productCollection).where(eq(productCollection.productId, id));
      if (p.collectionIds.length) {
        await tx.insert(productCollection).values(p.collectionIds.map((collectionId) => ({ productId: id!, collectionId })));
      }
      return id;
    });

    updateTag(CATALOG_TAG);
    return { ok: true, data: { id } };
  } catch (err) {
    console.error("saveProduct failed", err);
    return { ok: false, error: "Could not save the product. Please try again." };
  }
}

export async function setProductStatus(id: string, status: "draft" | "active" | "archived"): Promise<ActionResult> {
  await requireAdmin();
  await db
    .update(product)
    .set({ status, publishedAt: status === "active" ? sql`coalesce(${product.publishedAt}, now())` : sql`${product.publishedAt}` })
    .where(eq(product.id, id));
  updateTag(CATALOG_TAG);
  return { ok: true };
}

export async function setProductSoldOut(id: string, soldOut: boolean): Promise<ActionResult> {
  await requireAdmin();
  await db.update(product).set({ soldOut }).where(eq(product.id, id));
  updateTag(CATALOG_TAG);
  return { ok: true };
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  await requireAdmin();
  await db.delete(product).where(eq(product.id, id));
  updateTag(CATALOG_TAG);
  return { ok: true };
}

/* ─────────────── Categories ─────────────── */

export async function saveCategory(raw: { id?: string; name: string; description?: string }): Promise<ActionResult> {
  await requireAdmin();
  const parsed = categoryInput.safeParse(raw);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const c = parsed.data;
  const slug = await uniqueSlug(category, c.name, c.id);
  if (c.id) {
    await db.update(category).set({ name: c.name, slug, description: c.description }).where(eq(category.id, c.id));
  } else {
    const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${category.sortOrder}), 0)` }).from(category);
    await db.insert(category).values({ name: c.name, slug, description: c.description, sortOrder: Number(max) + 1 });
  }
  updateTag(CATALOG_TAG);
  return { ok: true };
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  await requireAdmin();
  await db.delete(category).where(eq(category.id, id)); // products keep existing, uncategorised
  updateTag(CATALOG_TAG);
  return { ok: true };
}

export async function moveCategory(id: string, direction: "up" | "down"): Promise<ActionResult> {
  await requireAdmin();
  const rows = await db.select({ id: category.id }).from(category).orderBy(category.sortOrder, category.name);
  const i = rows.findIndex((r) => r.id === id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= rows.length) return { ok: true };
  [rows[i], rows[j]] = [rows[j], rows[i]];
  await db.transaction(async (tx) => {
    for (const [n, r] of rows.entries()) await tx.update(category).set({ sortOrder: n }).where(eq(category.id, r.id));
  });
  updateTag(CATALOG_TAG);
  return { ok: true };
}

/* ─────────────── Collections ─────────────── */

export async function saveCollection(raw: CollectionInput): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();
  const parsed = collectionInput.safeParse(raw);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const c = parsed.data;
  const dropAt = c.dropAt ? new Date(c.dropAt) : null;
  if (dropAt && Number.isNaN(dropAt.getTime())) return { ok: false, error: "Drop date is not valid" };

  const slug = await uniqueSlug(collection, c.name, c.id);
  const values = {
    name: c.name,
    slug,
    description: c.description,
    image: c.image,
    isFeatured: c.isFeatured,
    isLimited: c.isLimited,
    isVisible: c.isVisible,
    dropAt,
  };
  let id = c.id;
  if (id) {
    await db.update(collection).set(values).where(eq(collection.id, id));
  } else {
    const [row] = await db.insert(collection).values(values).returning({ id: collection.id });
    id = row.id;
  }
  updateTag(CATALOG_TAG);
  return { ok: true, data: { id } };
}

export async function deleteCollection(id: string): Promise<ActionResult> {
  await requireAdmin();
  await db.delete(collection).where(eq(collection.id, id)); // products stay, just leave the collection
  updateTag(CATALOG_TAG);
  return { ok: true };
}
