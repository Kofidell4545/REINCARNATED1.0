import { z } from "zod";

// Store settings edited in Admin → Settings. Shared shape + defaults (safe in the browser);
// loading/saving lives in settings-store.ts (server only).

const pesewas = z.number().int().min(0).max(10_000_000);

export const settingsSchema = z.object({
  contact: z.object({
    /** International format without "+", e.g. 233241234567. Empty = hidden. */
    whatsapp: z.string().trim().regex(/^(\d{9,15})?$/, "WhatsApp number: digits only, e.g. 233241234567").default(""),
    email: z.union([z.literal(""), z.email("Enter a valid email")]).default(""),
    instagramHandle: z.string().trim().max(40).default("@reincarnated"),
    instagramUrl: z.union([z.literal(""), z.url("Instagram link must be a full URL")]).default("https://www.instagram.com/"),
    tiktokHandle: z.string().trim().max(40).default("@reincarnated"),
    tiktokUrl: z.union([z.literal(""), z.url("TikTok link must be a full URL")]).default("https://www.tiktok.com/"),
  }),
  notifications: z.object({
    /** Where "new paid order" emails go. Comma-separate several addresses. */
    orderEmails: z
      .string()
      .trim()
      .default("reincarnatedtribe@gmail.com")
      .refine((v) => v === "" || v.split(",").every((e) => z.email().safeParse(e.trim()).success), "Enter valid email addresses, separated by commas"),
  }),
  delivery: z.object({
    /** Greater Accra delivery fee (pesewas) */
    accraFee: pesewas.default(0),
    /** All other regions (pesewas) */
    otherFee: pesewas.default(0),
    /** Free delivery when the basket (after discounts) reaches this (pesewas); null = never */
    freeOver: pesewas.nullable().default(null),
    accraTime: z.string().trim().max(60).default("1–2 working days"),
    otherTime: z.string().trim().max(60).default("2–5 working days"),
    /** Shown at checkout when fees are 0, e.g. "Confirmed on WhatsApp" */
    unsetLabel: z.string().trim().max(60).default("Confirmed on WhatsApp"),
  }),
});

export type StoreSettings = z.infer<typeof settingsSchema>;
export type StoreSettingsInput = z.input<typeof settingsSchema>;

export const defaultSettings: StoreSettings = settingsSchema.parse({ contact: {}, notifications: {}, delivery: {} });

/** Deep-merge saved JSON over the defaults, ignoring anything invalid. */
export function parseSettings(raw: unknown): StoreSettings {
  const r = (raw ?? {}) as Partial<StoreSettingsInput>;
  const parsed = settingsSchema.safeParse({ contact: { ...r.contact }, notifications: { ...r.notifications }, delivery: { ...r.delivery } });
  return parsed.success ? parsed.data : defaultSettings;
}

/** Delivery fee for a region and basket. The one rule used by the bag, checkout and the server. */
export function deliveryFeeFor(s: StoreSettings["delivery"], region: string, basketAfterDiscount: number) {
  if (s.freeOver != null && basketAfterDiscount >= s.freeOver) return 0;
  return region === "Greater Accra" ? s.accraFee : s.otherFee;
}

/** True when the admin hasn't set any fees: delivery is arranged with the customer instead. */
export function deliveryUnpriced(s: StoreSettings["delivery"]) {
  return s.accraFee === 0 && s.otherFee === 0 && s.freeOver == null;
}
