"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, Shuffle, Trash2 } from "lucide-react";
import { deleteDiscount, saveDiscount } from "@/app/admin/_actions/content";
import { Field, MoneyInput, Panel, Select, TextInput, Toggle } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { formatMoney, parseCedis, toCedisInput } from "@/lib/money";

export type DiscountFormValue = {
  id?: string;
  code: string;
  description: string;
  type: "percent" | "fixed";
  value: number;
  minSubtotal: number | null;
  maxUses: number | null;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  usedCount?: number;
};

const toLocal = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

export function DiscountForm({ initial }: { initial: DiscountFormValue }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [v, setV] = useState(initial);
  const [value, setValue] = useState(initial.type === "percent" ? String(initial.value || "") : toCedisInput(initial.value || null));
  const [min, setMin] = useState(toCedisInput(initial.minSubtotal));
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof DiscountFormValue>(k: K, x: DiscountFormValue[K]) => setV((p) => ({ ...p, [k]: x }));

  const numericValue = v.type === "percent" ? Number(value.replace(/[^\d]/g, "")) || 0 : (parseCedis(value) ?? 0);
  const summary = numericValue ? (v.type === "percent" ? `${numericValue}% off` : `${formatMoney(numericValue)} off`) : "—";

  function submit() {
    setError(null);
    const minSubtotal = min.trim() ? parseCedis(min) : null;
    if (min.trim() && minSubtotal == null) return setError("Minimum spend isn’t a valid amount");
    start(async () => {
      const res = await saveDiscount({ ...v, value: numericValue, minSubtotal });
      if (!res.ok) return setError(res.error);
      router.push("/admin/discounts");
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
    >
      <div className="space-y-6">
        {error && <p role="alert" className="border-l-2 border-accent bg-red-50/60 px-4 py-3 text-sm text-accent">{error}</p>}
        <Panel title="Code">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Code customers type" hint="Letters and numbers, e.g. REBORN10">
              <div className="flex gap-2">
                <TextInput value={v.code} onChange={(e) => set("code", e.target.value.toUpperCase().replace(/\s/g, ""))} className="font-mono tracking-[0.15em]" required />
                <button
                  type="button"
                  title="Generate a code"
                  aria-label="Generate a code"
                  onClick={() => set("code", `RC${Math.random().toString(36).slice(2, 8).toUpperCase()}`)}
                  className="grid size-11 shrink-0 place-items-center border border-ink/20 hover:border-ink"
                >
                  <Shuffle className="size-4" strokeWidth={1.5} />
                </button>
              </div>
            </Field>
            <Field label="Note (only you see this)">
              <TextInput value={v.description} onChange={(e) => set("description", e.target.value)} placeholder="e.g. Instagram giveaway" />
            </Field>
          </div>
        </Panel>
        <Panel title="Discount">
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Type">
              <Select
                value={v.type}
                onChange={(e) => {
                  set("type", e.target.value as "percent" | "fixed");
                  setValue("");
                }}
              >
                <option value="percent">Percentage off</option>
                <option value="fixed">Fixed amount off (GH₵)</option>
              </Select>
            </Field>
            <Field label={v.type === "percent" ? "Percent" : "Amount"}>
              {v.type === "percent" ? (
                <div className="relative">
                  <TextInput inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, ""))} placeholder="10" className="pr-8" required />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-stone">%</span>
                </div>
              ) : (
                <MoneyInput value={value} onChange={(e) => setValue(e.target.value)} placeholder="50.00" required />
              )}
            </Field>
            <Field label="Minimum spend" hint="Optional">
              <MoneyInput value={min} onChange={(e) => setMin(e.target.value)} placeholder="—" />
            </Field>
          </div>
          <p className="mt-4 font-condensed text-3xl font-semibold uppercase">{summary}</p>
        </Panel>
      </div>
      <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
        <Panel title="Limits">
          <div className="space-y-5">
            <Field label="Total uses allowed" hint={initial.usedCount != null ? `Used ${initial.usedCount} times so far` : "Leave empty for unlimited"}>
              <TextInput inputMode="numeric" value={v.maxUses ?? ""} onChange={(e) => set("maxUses", e.target.value ? Number(e.target.value.replace(/[^\d]/g, "")) || null : null)} placeholder="Unlimited" />
            </Field>
            <Field label="Starts (optional)">
              <TextInput type="datetime-local" suppressHydrationWarning value={toLocal(v.startsAt)} onChange={(e) => set("startsAt", e.target.value ? new Date(e.target.value).toISOString() : null)} />
            </Field>
            <Field label="Ends (optional)">
              <TextInput type="datetime-local" suppressHydrationWarning value={toLocal(v.endsAt)} onChange={(e) => set("endsAt", e.target.value ? new Date(e.target.value).toISOString() : null)} />
            </Field>
            <div className="-my-3">
              <Toggle label="Code is on" checked={v.isActive} onChange={(x) => set("isActive", x)} />
            </div>
          </div>
        </Panel>
        <div className="flex gap-3">
          <button disabled={pending} className={buttonClasses("solid", "md")}>
            {pending && <Loader2 className="size-4 animate-spin" />} Save code
          </button>
          <Link href="/admin/discounts" className={buttonClasses("ghost", "md")}>
            Cancel
          </Link>
        </div>
        {v.id && (
          <button
            type="button"
            onClick={() =>
              confirm(`Delete ${v.code}? Past orders keep their discount.`) &&
              start(async () => {
                await deleteDiscount(v.id!);
                router.push("/admin/discounts");
                router.refresh();
              })
            }
            className="eyebrow flex items-center gap-2 text-accent hover:underline"
          >
            <Trash2 className="size-3.5" /> Delete code
          </button>
        )}
      </div>
    </form>
  );
}
