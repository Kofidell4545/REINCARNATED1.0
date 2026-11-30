import { z } from "zod";

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Colour must be a hex value like #0a0a0a");
const pesewas = z.number().int().min(0).max(100_000_000);

export const productInput = z
  .object({
    id: z.uuid().optional(),
    name: z.string().trim().min(1, "Name is required").max(120),
    slug: z.string().trim().max(80).optional().default(""),
    description: z.string().trim().max(5000).default(""),
    categoryId: z.uuid().nullable(),
    collectionIds: z.array(z.uuid()).default([]),
    status: z.enum(["draft", "active", "archived"]),
    price: pesewas,
    salePrice: pesewas.nullable(),
    sizes: z.array(z.string().trim().min(1).max(20)).max(30),
    colours: z.array(z.object({ name: z.string().trim().min(1).max(40), hex })).max(20),
    isNewArrival: z.boolean(),
    isFeatured: z.boolean(),
    isLimited: z.boolean(),
    soldOut: z.boolean(),
    images: z
      .array(
        z.object({
          url: z.string().min(1).max(500),
          alt: z.string().max(200).default(""),
          colour: z.string().nullable(),
          width: z.number().int().nullable(),
          height: z.number().int().nullable(),
        }),
      )
      .max(30),
    variants: z.array(
      z.object({
        size: z.string(),
        colour: z.string(),
        stock: z.number().int().min(0).max(1_000_000),
        sku: z.string().trim().max(60).nullable(),
      }),
    ),
  })
  .refine((p) => p.salePrice == null || p.salePrice < p.price, {
    message: "Sale price must be lower than the regular price",
    path: ["salePrice"],
  })
  .refine((p) => new Set(p.sizes.map((s) => s.toLowerCase())).size === p.sizes.length, {
    message: "Each size can only be added once",
    path: ["sizes"],
  })
  .refine((p) => new Set(p.colours.map((c) => c.name.toLowerCase())).size === p.colours.length, {
    message: "Each colour can only be added once",
    path: ["colours"],
  });

export type ProductInput = z.input<typeof productInput>;

export const categoryInput = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(1, "Name is required").max(60),
  description: z.string().trim().max(500).default(""),
});

export const collectionInput = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(1, "Name is required").max(80),
  description: z.string().trim().max(2000).default(""),
  image: z.string().max(500).nullable(),
  isFeatured: z.boolean(),
  isLimited: z.boolean(),
  isVisible: z.boolean(),
  /** ISO date-time string or null */
  dropAt: z.string().nullable(),
});

export type CollectionInput = z.input<typeof collectionInput>;

export type ActionResult<T = undefined> =
  | ({ ok: true } & (T extends undefined ? object : { data: T }))
  | { ok: false; error: string };

/** Combinations of sizes × colours. A missing option becomes "". */
export function variantKeys(sizes: string[], colourNames: string[]) {
  const s = sizes.length ? sizes : [""];
  const c = colourNames.length ? colourNames : [""];
  return s.flatMap((size) => c.map((colour) => ({ size, colour })));
}
