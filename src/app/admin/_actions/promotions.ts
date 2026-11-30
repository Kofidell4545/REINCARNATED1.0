"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { promotion } from "@/db/schema";
import { themes } from "@/lib/promotions/themes";
import { requireAdmin } from "@/lib/session";

const input = z
  .object({
    id: z.uuid().optional(),
    name: z.string().trim().min(1, "Give the campaign a name").max(80),
    theme: z.enum(Object.keys(themes) as [string, ...string[]]),
    headline: z.string().trim().min(1, "Add a headline").max(80),
    subheadline: z.string().trim().max(160).default(""),
    discountPercent: z.number().int().min(1, "Discount must be at least 1%").max(90, "Discount can’t be more than 90%").nullable(),
    scope: z.enum(["all", "category", "collection"]),
    targetId: z.uuid().nullable(),
    startsAt: z.iso.datetime({ offset: true }),
    endsAt: z.iso.datetime({ offset: true }),
    isActive: z.boolean(),
    showInHero: z.boolean(),
    showBar: z.boolean(),
    barMessage: z.string().trim().max(120).nullable(),
    ctaLabel: z.string().trim().min(1).max(30),
    ctaHref: z
      .string()
      .trim()
      .regex(/^\/[^\s]*$/, "Button link must be a page on this site, e.g. /shop"),
  })
  .refine((v) => new Date(v.endsAt) > new Date(v.startsAt), { message: "The end must be after the start", path: ["endsAt"] })
  .refine((v) => v.scope === "all" || v.targetId, { message: "Choose which category or collection the discount applies to", path: ["targetId"] });

export type PromotionInput = z.input<typeof input>;
type Result = { ok: true; id: string } | { ok: false; error: string };

function refresh() {
  updateTag("promotions"); // hero slides, bar, and product prices
}

export async function savePromotion(raw: PromotionInput): Promise<Result> {
  await requireAdmin();
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form" };
  const v = parsed.data;
  const values = {
    name: v.name,
    theme: v.theme,
    headline: v.headline,
    subheadline: v.subheadline,
    discountPercent: v.discountPercent,
    scope: v.scope,
    targetId: v.scope === "all" ? null : v.targetId,
    startsAt: new Date(v.startsAt),
    endsAt: new Date(v.endsAt),
    isActive: v.isActive,
    showInHero: v.showInHero,
    showBar: v.showBar,
    barMessage: v.barMessage || null,
    ctaLabel: v.ctaLabel,
    ctaHref: v.ctaHref,
  };
  try {
    let id = v.id;
    if (id) {
      await db.update(promotion).set(values).where(eq(promotion.id, id));
    } else {
      [{ id }] = await db.insert(promotion).values(values).returning({ id: promotion.id });
    }
    refresh();
    return { ok: true, id: id! };
  } catch (err) {
    console.error("savePromotion failed", err);
    return { ok: false, error: "Could not save the campaign. Please try again." };
  }
}

export async function setPromotionActive(id: string, isActive: boolean) {
  await requireAdmin();
  await db.update(promotion).set({ isActive }).where(eq(promotion.id, id));
  refresh();
  return { ok: true as const };
}

export async function deletePromotion(id: string) {
  await requireAdmin();
  await db.delete(promotion).where(eq(promotion.id, id));
  refresh();
  return { ok: true as const };
}
