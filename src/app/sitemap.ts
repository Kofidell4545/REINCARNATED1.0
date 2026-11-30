import type { MetadataRoute } from "next";
import { getActiveProducts, getCategories, getCollections } from "@/lib/catalog/store";

const base = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:4000").replace(/\/$/, "");

// Every public page Google should know about. Built from the cached catalogue.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories, collections] = await Promise.all([getActiveProducts(), getCategories(), getCollections()]);
  const page = (path: string, priority: number, changeFrequency: "daily" | "weekly" | "monthly" = "weekly") => ({
    url: `${base}${path}`,
    changeFrequency,
    priority,
  });
  return [
    page("/", 1, "daily"),
    page("/shop", 0.9, "daily"),
    page("/new-in", 0.9, "daily"),
    page("/collections", 0.8),
    ...collections.map((c) => page(`/collections/${c.slug}`, 0.8)),
    ...categories.filter((c) => c.count > 0).map((c) => page(`/shop/${c.slug}`, 0.7)),
    ...products.map((p) => ({ ...page(`/products/${p.slug}`, 0.8), lastModified: p.publishedAt, images: p.images.slice(0, 3).map((i) => `${base}${i.url}`) })),
    page("/about", 0.6, "monthly"),
    ...["/faq", "/delivery", "/returns", "/contact"].map((p) => page(p, 0.4, "monthly")),
  ];
}
