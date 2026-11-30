import "server-only";
import { and, asc, desc, eq, gte, ne, sum } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { category, collection, order, orderItem, product, productImage } from "@/db/schema";
import { priceProduct, type PricedPromo } from "@/lib/pricing";
import { loadLivePromotions } from "@/lib/promotions/store";
import { getTheme } from "@/lib/promotions/themes";

// Storefront reads. Cached and tagged "catalog" (+ "promotions" for prices); admin saves call updateTag().
// Prices come from lib/pricing.ts: the same function checkout uses to charge.

export type StoreProduct = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  salePrice: number | null;
  /** What the customer pays now (own sale price or live campaign, whichever is lower) */
  finalPrice: number;
  /** Struck-through original price when reduced */
  compareAt: number | null;
  percentOff: number;
  /** Campaign driving the price, e.g. "Black Friday" */
  promoLabel: string | null;
  categoryId: string | null;
  collectionIds: string[];
  isNewArrival: boolean;
  isFeatured: boolean;
  isLimited: boolean;
  soldOut: boolean;
  categoryName: string | null;
  categorySlug: string | null;
  collectionSlugs: string[];
  images: { url: string; alt: string; colour: string | null; width: number | null; height: number | null }[];
  sizes: string[];
  colours: { name: string; hex: string }[];
  /** Sizes with stock in at least one colour */
  availableSizes: string[];
  availableColours: string[];
  variants: { id: string; size: string; colour: string; stock: number }[];
  totalStock: number;
  publishedAt: string;
};

function mapProduct(p: Awaited<ReturnType<typeof loadActive>>[number], promos: PricedPromo[]): StoreProduct {
  const variants = p.variants.map((v) => ({ id: v.id, size: v.size, colour: v.colour, stock: v.stock }));
  const totalStock = variants.reduce((a, v) => a + v.stock, 0);
  const inStock = variants.filter((v) => v.stock > 0);
  const collectionIds = p.collections.map((c) => c.collectionId);
  const priced = priceProduct({ price: p.price, salePrice: p.salePrice, categoryId: p.categoryId, collectionIds }, promos);
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    price: p.price,
    salePrice: p.salePrice,
    finalPrice: priced.finalPrice,
    compareAt: priced.compareAt,
    percentOff: priced.percentOff,
    promoLabel: priced.promo ? getTheme(priced.promo.theme).label : null,
    categoryId: p.categoryId,
    collectionIds,
    isNewArrival: p.isNewArrival,
    isFeatured: p.isFeatured,
    isLimited: p.isLimited,
    soldOut: p.soldOut || totalStock === 0,
    categoryName: p.category?.name ?? null,
    categorySlug: p.category?.slug ?? null,
    collectionSlugs: p.collections.map((c) => c.collection.slug),
    images: p.images.map((i) => ({ url: i.url, alt: i.alt, colour: i.colour, width: i.width, height: i.height })),
    sizes: p.sizes,
    colours: p.colours,
    availableSizes: p.sizes.filter((s) => inStock.some((v) => v.size === s)),
    availableColours: p.colours.map((c) => c.name).filter((c) => inStock.some((v) => v.colour === c)),
    variants,
    totalStock,
    publishedAt: (p.publishedAt ?? p.createdAt).toISOString(),
  };
}

function loadActive() {
  return db.query.product.findMany({
    where: eq(product.status, "active"),
    with: {
      category: { columns: { name: true, slug: true } },
      images: { orderBy: [asc(productImage.sortOrder)] },
      variants: true,
      collections: { with: { collection: { columns: { slug: true, isVisible: true } } } },
    },
  });
}

export async function getActiveProducts(): Promise<StoreProduct[]> {
  "use cache";
  cacheTag("catalog", "promotions");
  cacheLife("minutes"); // campaigns start/end on the minute
  const [rows, promos] = await Promise.all([loadActive(), loadLivePromotions()]);
  return rows
    .map((r) => mapProduct(r, promos))
    .sort((a, b) => Number(a.soldOut) - Number(b.soldOut) || b.publishedAt.localeCompare(a.publishedAt));
}

export async function getProductBySlug(slug: string) {
  const all = await getActiveProducts();
  return all.find((p) => p.slug === slug) ?? null;
}

export type StoreCategory = { id: string; name: string; slug: string; description: string | null; count: number; image: string | null };

export async function getCategories(): Promise<StoreCategory[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const [cats, products] = await Promise.all([
    db.select().from(category).orderBy(asc(category.sortOrder), asc(category.name)),
    getActiveProducts(),
  ]);
  return cats.map((c) => {
    const inCat = products.filter((p) => p.categorySlug === c.slug);
    return {
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      count: inCat.length,
      image: inCat.find((p) => p.images[0])?.images[0]?.url ?? null,
    };
  });
}

export type StoreCollection = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  isFeatured: boolean;
  isLimited: boolean;
  dropAt: string | null;
  count: number;
};

export async function getCollections(): Promise<StoreCollection[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const [rows, products] = await Promise.all([
    db.select().from(collection).where(eq(collection.isVisible, true)).orderBy(asc(collection.sortOrder), asc(collection.createdAt)),
    getActiveProducts(),
  ]);
  return rows.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    image: c.image ?? products.find((p) => p.collectionSlugs.includes(c.slug))?.images[0]?.url ?? null,
    isFeatured: c.isFeatured,
    isLimited: c.isLimited,
    dropAt: c.dropAt?.toISOString() ?? null,
    count: products.filter((p) => p.collectionSlugs.includes(c.slug)).length,
  }));
}

/* ───────── Filtering (done in memory: the catalogue is small and cached) ───────── */

export type Filters = {
  q?: string;
  category?: string;
  collection?: string;
  sizes: string[];
  colours: string[];
  min?: number;
  max?: number;
  sale: boolean;
  newOnly: boolean;
  inStock: boolean;
  sort: "featured" | "new" | "price-asc" | "price-desc";
};

type SP = Record<string, string | string[] | undefined>;
const list = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? v.split(",") : []).filter(Boolean);
const num = (v: string | string[] | undefined) => {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : undefined;
};

export function parseFilters(sp: SP, fixed: Partial<Filters> = {}): Filters {
  const sort = typeof sp.sort === "string" && ["featured", "new", "price-asc", "price-desc"].includes(sp.sort) ? (sp.sort as Filters["sort"]) : "featured";
  return {
    q: typeof sp.q === "string" && sp.q.trim() ? sp.q.trim() : undefined,
    category: typeof sp.category === "string" ? sp.category : undefined,
    sizes: list(sp.size),
    colours: list(sp.colour),
    min: num(sp.min),
    max: num(sp.max),
    sale: sp.sale === "1",
    newOnly: false,
    inStock: sp.stock === "1",
    sort,
    ...fixed,
  };
}

export function applyFilters(products: StoreProduct[], f: Filters) {
  const q = f.q?.toLowerCase();
  const out = products.filter((p) => {
    if (q && !`${p.name} ${p.description} ${p.categoryName ?? ""} ${p.colours.map((c) => c.name).join(" ")}`.toLowerCase().includes(q)) return false;
    if (f.category && p.categorySlug !== f.category) return false;
    if (f.collection && !p.collectionSlugs.includes(f.collection)) return false;
    if (f.sizes.length && !f.sizes.some((s) => p.availableSizes.includes(s))) return false;
    if (f.colours.length && !f.colours.some((c) => p.colours.some((pc) => pc.name === c))) return false;
    if (f.min != null && p.finalPrice < f.min) return false;
    if (f.max != null && p.finalPrice > f.max) return false;
    if (f.sale && p.compareAt == null) return false;
    if (f.newOnly && !p.isNewArrival) return false;
    if (f.inStock && p.soldOut) return false;
    return true;
  });
  const sorted = [...out];
  if (f.sort === "price-asc") sorted.sort((a, b) => a.finalPrice - b.finalPrice);
  else if (f.sort === "price-desc") sorted.sort((a, b) => b.finalPrice - a.finalPrice);
  else if (f.sort === "new") sorted.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  else sorted.sort((a, b) => Number(a.soldOut) - Number(b.soldOut) || Number(b.isFeatured) - Number(a.isFeatured) || b.publishedAt.localeCompare(a.publishedAt));
  return sorted;
}

/** Options to show in the filter panel, from the products in view. */
export function facetsFor(products: StoreProduct[]) {
  const sizeOrder = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];
  const sizes = [...new Set(products.flatMap((p) => p.sizes))].sort((a, b) => {
    const ia = sizeOrder.indexOf(a), ib = sizeOrder.indexOf(b);
    if (ia >= 0 && ib >= 0) return ia - ib;
    if (ia >= 0) return -1;
    if (ib >= 0) return 1;
    return a.localeCompare(b, undefined, { numeric: true });
  });
  const colourMap = new Map<string, string>();
  for (const p of products) for (const c of p.colours) if (!colourMap.has(c.name)) colourMap.set(c.name, c.hex);
  const prices = products.map((p) => p.finalPrice);
  return {
    sizes,
    colours: [...colourMap].map(([name, hex]) => ({ name, hex })),
    minPrice: prices.length ? Math.min(...prices) : 0,
    maxPrice: prices.length ? Math.max(...prices) : 0,
  };
}

/** Best sellers by units sold (last 90 days). Falls back to featured pieces until there are sales. */
export async function getBestSellers(limit = 4): Promise<StoreProduct[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const since = new Date(Date.now() - 90 * 24 * 3600 * 1000);
  const [rows, all] = await Promise.all([
    db
      .select({ productId: orderItem.productId, units: sum(orderItem.quantity).mapWith(Number) })
      .from(orderItem)
      .innerJoin(order, eq(order.id, orderItem.orderId))
      .where(and(gte(order.createdAt, since), ne(order.status, "cancelled")))
      .groupBy(orderItem.productId)
      .orderBy(desc(sum(orderItem.quantity))),
    getActiveProducts(),
  ]);
  const ranked = rows.map((r) => all.find((p) => p.id === r.productId)).filter((p): p is StoreProduct => !!p && !p.soldOut);
  const fill = all.filter((p) => !ranked.includes(p) && !p.soldOut).sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
  return [...ranked, ...fill].slice(0, limit);
}

/* ───────── One card per colourway ───────── */

/** A product as shown on a card. `colour` is set when the card shows one specific colourway. */
export type StoreCard = StoreProduct & { colour?: string };

/**
 * Splits products into one card per colour that has its own photos (e.g. P.U.S.H. Tee — White, — Pink),
 * so every colourway is visible in listings. Products without colour-tagged photos stay as one card.
 * If `onlyColours` is given, only those colourways are kept.
 */
export function toCards(products: StoreProduct[], onlyColours: string[] = []): StoreCard[] {
  return products.flatMap((p) => {
    const withPhotos = p.colours.filter((c) => p.images.some((i) => i.colour === c.name));
    if (withPhotos.length < 2) return [p];
    const general = p.images.filter((i) => !i.colour);
    return withPhotos
      .filter((c) => onlyColours.length === 0 || onlyColours.includes(c.name))
      .map((c): StoreCard => {
        const inStock = p.variants.filter((v) => v.colour === c.name && v.stock > 0);
        return {
          ...p,
          colour: c.name,
          images: [...p.images.filter((i) => i.colour === c.name), ...general],
          availableSizes: p.sizes.filter((s) => inStock.some((v) => v.size === s)),
          soldOut: p.soldOut || inStock.length === 0,
        };
      });
  });
}
