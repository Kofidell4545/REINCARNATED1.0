"use server";

import { asc, eq, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { discountCode, heroSlide, storeSettings, user } from "@/db/schema";
import { normaliseCode } from "@/lib/discounts";
import { settingsSchema, type StoreSettingsInput } from "@/lib/settings";
import { requireAdmin } from "@/lib/session";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const first = (e: z.ZodError) => e.issues[0]?.message ?? "Please check the form";

/* ───────────── Settings ───────────── */

export async function saveSettings(raw: StoreSettingsInput): Promise<Result> {
  await requireAdmin();
  const parsed = settingsSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: first(parsed.error) };
  await db
    .insert(storeSettings)
    .values({ id: 1, data: parsed.data })
    .onConflictDoUpdate({ target: storeSettings.id, set: { data: parsed.data, updatedAt: new Date() } });
  updateTag("settings");
  return { ok: true };
}

/* ───────────── Team (admins) ───────────── */

export async function addAdmin(email: string): Promise<Result> {
  await requireAdmin();
  const e = z.email("Enter a valid email").safeParse(email.trim().toLowerCase());
  if (!e.success) return { ok: false, error: first(e.error) };
  const updated = await db
    .update(user)
    .set({ role: "admin" })
    .where(eq(sql`lower(${user.email})`, e.data))
    .returning({ id: user.id });
  if (!updated.length) return { ok: false, error: "No account with that email. Ask them to create an account on the site first, then add them here." };
  return { ok: true };
}

export async function removeAdmin(userId: string): Promise<Result> {
  const { user: me } = await requireAdmin();
  if (me.id === userId) return { ok: false, error: "You can’t remove yourself" };
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(user).where(eq(user.role, "admin"));
  if (n <= 1) return { ok: false, error: "There must be at least one admin" };
  await db.update(user).set({ role: "user" }).where(eq(user.id, userId));
  return { ok: true };
}

/* ───────────── Discount codes ───────────── */

const discountInput = z
  .object({
    id: z.uuid().optional(),
    code: z
      .string()
      .transform(normaliseCode)
      .pipe(z.string().regex(/^[A-Z0-9_-]{3,24}$/, "Code: 3–24 letters, numbers, - or _ (e.g. REBORN10)")),
    description: z.string().trim().max(120).default(""),
    type: z.enum(["percent", "fixed"]),
    value: z.number().int().positive("Enter the discount amount"),
    minSubtotal: z.number().int().min(0).nullable(),
    maxUses: z.number().int().positive().nullable(),
    startsAt: z.iso.datetime({ offset: true }).nullable(),
    endsAt: z.iso.datetime({ offset: true }).nullable(),
    isActive: z.boolean(),
  })
  .refine((d) => d.type !== "percent" || d.value <= 90, { message: "Percentage can’t be more than 90%", path: ["value"] })
  .refine((d) => !d.startsAt || !d.endsAt || new Date(d.endsAt) > new Date(d.startsAt), { message: "The end must be after the start", path: ["endsAt"] });

export type DiscountInput = z.input<typeof discountInput>;

export async function saveDiscount(raw: DiscountInput): Promise<Result<{ id: string }>> {
  await requireAdmin();
  const parsed = discountInput.safeParse(raw);
  if (!parsed.success) return { ok: false, error: first(parsed.error) };
  const d = parsed.data;
  const values = {
    code: d.code,
    description: d.description,
    type: d.type,
    value: d.value,
    minSubtotal: d.minSubtotal,
    maxUses: d.maxUses,
    startsAt: d.startsAt ? new Date(d.startsAt) : null,
    endsAt: d.endsAt ? new Date(d.endsAt) : null,
    isActive: d.isActive,
  };
  try {
    if (d.id) {
      await db.update(discountCode).set(values).where(eq(discountCode.id, d.id));
      return { ok: true, id: d.id };
    }
    const [row] = await db.insert(discountCode).values(values).returning({ id: discountCode.id });
    return { ok: true, id: row.id };
  } catch (err) {
    if ((err as { code?: string }).code === "23505" || String((err as Error).message).includes("unique")) {
      return { ok: false, error: `The code ${d.code} already exists` };
    }
    console.error("saveDiscount failed", err);
    return { ok: false, error: "Could not save the code" };
  }
}

export async function setDiscountActive(id: string, isActive: boolean): Promise<Result> {
  await requireAdmin();
  await db.update(discountCode).set({ isActive }).where(eq(discountCode.id, id));
  return { ok: true };
}

export async function deleteDiscount(id: string): Promise<Result> {
  await requireAdmin();
  await db.delete(discountCode).where(eq(discountCode.id, id)); // past orders keep the code text
  return { ok: true };
}

/* ───────────── Homepage slides (Editorial) ───────────── */

const slideInput = z.object({
  id: z.uuid().optional(),
  isActive: z.boolean(),
  layout: z.enum(["campaign", "product"]),
  tone: z.enum(["dark", "light"]),
  image: z.string().min(1, "Add an image").max(500),
  alt: z.string().trim().max(200).default(""),
  focus: z.string().trim().max(40).nullable(),
  eyebrow: z.string().trim().max(60).default(""),
  title: z.string().trim().min(1, "Add a headline").max(40),
  titleOutline: z.string().trim().max(40).nullable(),
  backdropWord: z.string().trim().max(16).nullable(),
  name: z.string().trim().max(80).nullable(),
  tagline: z.string().trim().max(120).nullable(),
  ctaLabel: z.string().trim().min(1).max(30),
  ctaHref: z.string().trim().regex(/^\/[^\s]*$/, "Button link must be a page on this site, e.g. /shop"),
  badge: z.string().trim().max(40).nullable(),
});

export type SlideInput = z.input<typeof slideInput>;

export async function saveSlide(raw: SlideInput): Promise<Result<{ id: string }>> {
  await requireAdmin();
  const parsed = slideInput.safeParse(raw);
  if (!parsed.success) return { ok: false, error: first(parsed.error) };
  const { id, ...v } = parsed.data;
  const clean = { ...v, titleOutline: v.titleOutline || null, backdropWord: v.backdropWord || null, name: v.name || null, tagline: v.tagline || null, badge: v.badge || null, focus: v.focus || null };
  let slideId = id;
  if (slideId) {
    await db.update(heroSlide).set(clean).where(eq(heroSlide.id, slideId));
  } else {
    const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${heroSlide.sortOrder}), -1)::int` }).from(heroSlide);
    [{ id: slideId }] = await db.insert(heroSlide).values({ ...clean, sortOrder: max + 1 }).returning({ id: heroSlide.id });
  }
  updateTag("editorial");
  return { ok: true, id: slideId! };
}

export async function setSlideActive(id: string, isActive: boolean): Promise<Result> {
  await requireAdmin();
  await db.update(heroSlide).set({ isActive }).where(eq(heroSlide.id, id));
  updateTag("editorial");
  return { ok: true };
}

export async function moveSlide(id: string, direction: "up" | "down"): Promise<Result> {
  await requireAdmin();
  const rows = await db.select({ id: heroSlide.id }).from(heroSlide).orderBy(asc(heroSlide.sortOrder));
  const i = rows.findIndex((r) => r.id === id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= rows.length) return { ok: true };
  [rows[i], rows[j]] = [rows[j], rows[i]];
  await db.transaction(async (tx) => {
    for (const [n, r] of rows.entries()) await tx.update(heroSlide).set({ sortOrder: n }).where(eq(heroSlide.id, r.id));
  });
  updateTag("editorial");
  return { ok: true };
}

export async function deleteSlide(id: string): Promise<Result> {
  await requireAdmin();
  await db.delete(heroSlide).where(eq(heroSlide.id, id));
  updateTag("editorial");
  return { ok: true };
}
