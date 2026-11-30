"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, Monitor, Smartphone, Trash2 } from "lucide-react";
import { deletePromotion, savePromotion } from "@/app/admin/_actions/promotions";
import { Field, Panel, Select, TextInput, Toggle } from "@/components/admin/ui";
import { PromoSlide } from "@/components/promo/promo-slide";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { suggestedDates } from "@/lib/promotions/suggest";
import { getTheme, themeList, type ThemeId } from "@/lib/promotions/themes";

export type PromotionFormValue = {
  id?: string;
  name: string;
  theme: ThemeId;
  headline: string;
  subheadline: string;
  discountPercent: number | null;
  scope: "all" | "category" | "collection";
  targetId: string | null;
  /** ISO strings */
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  showInHero: boolean;
  showBar: boolean;
  barMessage: string | null;
  ctaLabel: string;
  ctaHref: string;
};

/** ISO → "YYYY-MM-DDTHH:mm" in the admin's own time zone, for datetime-local inputs. */
function toLocalInput(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function PromotionForm({
  initial,
  categories,
  collections,
}: {
  initial: PromotionFormValue;
  categories: { id: string; name: string }[];
  collections: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [v, setV] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  const set = <K extends keyof PromotionFormValue>(k: K, val: PromotionFormValue[K]) => setV((x) => ({ ...x, [k]: val }));
  const theme = getTheme(v.theme);

  function pickTheme(id: ThemeId) {
    const t = getTheme(id);
    const prev = getTheme(v.theme);
    setV((x) => {
      const next = { ...x, theme: id };
      // Swap in the new theme's wording unless the admin already wrote their own
      if (!x.headline || x.headline === prev.defaultHeadline) next.headline = t.defaultHeadline;
      if (!x.subheadline || x.subheadline === prev.defaultSubheadline) next.subheadline = t.defaultSubheadline;
      if (!x.id && (!x.name || x.name.startsWith(prev.label))) next.name = `${t.label} ${new Date(suggestedDates(id).start).getFullYear()}`;
      if (!x.id) {
        const d = suggestedDates(id);
        next.startsAt = d.start.toISOString();
        next.endsAt = d.end.toISOString();
      }
      return next;
    });
  }

  function submit() {
    setError(null);
    start(async () => {
      const res = await savePromotion({ ...v, barMessage: v.barMessage || null });
      if (!res.ok) return setError(res.error);
      router.push("/admin/campaigns");
      router.refresh();
    });
  }

  const preview = {
    id: "preview",
    theme: v.theme,
    headline: v.headline || theme.defaultHeadline,
    subheadline: v.subheadline,
    discountPercent: v.discountPercent,
    scope: v.scope,
    targetId: v.targetId,
    scopeLabel:
      v.scope === "all"
        ? "on everything"
        : `on ${(v.scope === "category" ? categories : collections).find((x) => x.id === v.targetId)?.name ?? "selected pieces"}`,
    endsAt: v.endsAt,
    showInHero: v.showInHero,
    showBar: v.showBar,
    barMessage: v.barMessage,
    ctaLabel: v.ctaLabel,
    ctaHref: v.ctaHref,
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="space-y-8"
    >
      {/* Theme picker */}
      <Panel title="1 · Choose a design" description="Each theme has its own look for the homepage slide and the announcement bar.">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
          {themeList.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={v.theme === t.id}
              onClick={() => pickTheme(t.id)}
              className={cn("group relative overflow-hidden border p-3 text-left transition-all", v.theme === t.id ? "border-ink ring-1 ring-ink" : "border-line hover:border-ink/40")}
              style={{ background: t.bg, color: t.fg }}
            >
              <span className="flex gap-1">
                <span className="size-3 rounded-full" style={{ background: t.accent }} />
                <span className="size-3 rounded-full" style={{ background: t.accent2 }} />
              </span>
              <span className="mt-6 block font-condensed text-xl font-semibold uppercase">{t.label}</span>
              <span className="mt-0.5 block text-[0.65rem] opacity-70">{t.when}</span>
            </button>
          ))}
        </div>
      </Panel>

      {/* Live preview */}
      <Panel
        title="Preview"
        description="Exactly how the homepage slide will look."
        aside={
          <div className="flex border border-line">
            {(["desktop", "phone"] as const).map((d) => (
              <button key={d} type="button" aria-pressed={device === d} onClick={() => setDevice(d)} className={cn("grid size-9 place-items-center", device === d ? "bg-ink text-paper" : "hover:bg-bone")} aria-label={`${d} preview`}>
                {d === "desktop" ? <Monitor className="size-4" strokeWidth={1.5} /> : <Smartphone className="size-4" strokeWidth={1.5} />}
              </button>
            ))}
          </div>
        }
      >
        <div className={cn("mx-auto overflow-hidden border border-line shadow-sm", device === "desktop" ? "aspect-[16/9] w-full" : "aspect-[9/19] w-[300px] rounded-[28px] border-[6px] border-ink")}>
          <PromoSlide promo={preview} preview />
        </div>
      </Panel>

      {error && (
        <p role="alert" className="border-l-2 border-accent bg-red-50/60 px-4 py-3 text-sm text-accent">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Panel title="2 · Message">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Campaign name (only you see this)" className="sm:col-span-2">
                <TextInput value={v.name} onChange={(e) => set("name", e.target.value)} placeholder="Black Friday 2026" required />
              </Field>
              <Field label="Headline" className="sm:col-span-2">
                <TextInput value={v.headline} onChange={(e) => set("headline", e.target.value)} required />
              </Field>
              <Field label="Supporting line" className="sm:col-span-2">
                <TextInput value={v.subheadline} onChange={(e) => set("subheadline", e.target.value)} />
              </Field>
              <Field label="Button text">
                <TextInput value={v.ctaLabel} onChange={(e) => set("ctaLabel", e.target.value)} required />
              </Field>
              <Field label="Button goes to" hint="A page on this site, e.g. /shop or /collections/rebirth-drop-01">
                <TextInput value={v.ctaHref} onChange={(e) => set("ctaHref", e.target.value)} required />
              </Field>
              <Field label="Announcement bar text (optional)" hint="Leave empty to use “Black Friday — 30% off everything”" className="sm:col-span-2">
                <TextInput value={v.barMessage ?? ""} onChange={(e) => set("barMessage", e.target.value)} />
              </Field>
            </div>
          </Panel>

          <Panel title="3 · Offer" description="Leave the discount empty for a greeting only (e.g. Merry Christmas) without changing prices.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Discount (%)" hint={v.discountPercent ? `Prices drop by ${v.discountPercent}% while the campaign is live` : "No price change"}>
                <div className="relative">
                  <TextInput
                    inputMode="numeric"
                    value={v.discountPercent ?? ""}
                    onChange={(e) => {
                      const n = e.target.value.replace(/[^\d]/g, "");
                      set("discountPercent", n ? Math.min(90, Number(n)) : null);
                    }}
                    placeholder="e.g. 30"
                    className="pr-8"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-stone">%</span>
                </div>
              </Field>
              <div className="flex flex-wrap items-end gap-2">
                {[10, 20, 30, 40, 50].map((n) => (
                  <button key={n} type="button" onClick={() => set("discountPercent", n)} className={cn("h-11 border px-3 text-sm", v.discountPercent === n ? "border-ink bg-ink text-paper" : "border-ink/20 hover:border-ink")}>
                    {n}%
                  </button>
                ))}
              </div>
              <Field label="Applies to">
                <Select value={v.scope} onChange={(e) => setV((x) => ({ ...x, scope: e.target.value as PromotionFormValue["scope"], targetId: null }))}>
                  <option value="all">Everything in the shop</option>
                  <option value="category">One category</option>
                  <option value="collection">One collection</option>
                </Select>
              </Field>
              {v.scope !== "all" && (
                <Field label={v.scope === "category" ? "Category" : "Collection"}>
                  <Select value={v.targetId ?? ""} onChange={(e) => set("targetId", e.target.value || null)} required>
                    <option value="">Choose…</option>
                    {(v.scope === "category" ? categories : collections).map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}
            </div>
            <p className="mt-4 text-xs text-stone">If a piece already has its own sale price, customers get whichever is lower. Checkout always charges the live campaign price.</p>
          </Panel>
        </div>

        <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
          <Panel title="4 · When">
            <div className="space-y-5">
              <Field label="Starts">
                <TextInput
                  type="datetime-local"
                  suppressHydrationWarning
                  value={toLocalInput(v.startsAt)}
                  onChange={(e) => e.target.value && set("startsAt", new Date(e.target.value).toISOString())}
                  required
                />
              </Field>
              <Field label="Ends">
                <TextInput
                  type="datetime-local"
                  suppressHydrationWarning
                  value={toLocalInput(v.endsAt)}
                  onChange={(e) => e.target.value && set("endsAt", new Date(e.target.value).toISOString())}
                  required
                />
              </Field>
              <p className="text-xs text-stone">It switches on and off by itself at these times.</p>
            </div>
          </Panel>
          <Panel title="5 · Show it">
            <div className="-my-3 divide-y divide-line">
              <Toggle label="Campaign on" description="Switch off to pause it without deleting" checked={v.isActive} onChange={(x) => set("isActive", x)} />
              <Toggle label="Homepage slide" description="Leads the slideshow while live" checked={v.showInHero} onChange={(x) => set("showInHero", x)} />
              <Toggle label="Announcement bar" description="Thin bar across the top of every page" checked={v.showBar} onChange={(x) => set("showBar", x)} />
            </div>
          </Panel>
          <div className="flex flex-wrap gap-3">
            <button disabled={pending} className={buttonClasses("solid", "md")}>
              {pending && <Loader2 className="size-4 animate-spin" />} Save campaign
            </button>
            <Link href="/admin/campaigns" className={buttonClasses("ghost", "md")}>
              Cancel
            </Link>
          </div>
          {v.id && (
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                if (confirm(`Delete "${v.name}"? This can’t be undone.`))
                  start(async () => {
                    await deletePromotion(v.id!);
                    router.push("/admin/campaigns");
                    router.refresh();
                  });
              }}
              className="eyebrow flex items-center gap-2 text-accent hover:underline"
            >
              <Trash2 className="size-3.5" /> Delete campaign
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
