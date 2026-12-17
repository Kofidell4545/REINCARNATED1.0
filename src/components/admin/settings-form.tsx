"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, Trash2, UserPlus } from "lucide-react";
import { addAdmin, removeAdmin, saveSettings } from "@/app/admin/_actions/content";
import { Field, MoneyInput, Panel, TextInput } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { parseCedis, toCedisInput } from "@/lib/money";
import type { StoreSettings } from "@/lib/settings";

export function SettingsForm({ initial }: { initial: StoreSettings }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [c, setC] = useState(initial.contact);
  const [orderEmails, setOrderEmails] = useState(initial.notifications.orderEmails);
  const [d, setD] = useState({
    accraFee: toCedisInput(initial.delivery.accraFee),
    otherFee: toCedisInput(initial.delivery.otherFee),
    freeOver: toCedisInput(initial.delivery.freeOver),
    accraTime: initial.delivery.accraTime,
    otherTime: initial.delivery.otherTime,
    unsetLabel: initial.delivery.unsetLabel,
  });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function submit() {
    setMsg(null);
    const money = (v: string, label: string) => {
      if (!v.trim()) return 0;
      const n = parseCedis(v);
      if (n == null) throw new Error(`${label} isn’t a valid amount`);
      return n;
    };
    let delivery;
    try {
      delivery = {
        accraFee: money(d.accraFee, "Greater Accra fee"),
        otherFee: money(d.otherFee, "Other regions fee"),
        freeOver: d.freeOver.trim() ? money(d.freeOver, "Free delivery amount") : null,
        accraTime: d.accraTime,
        otherTime: d.otherTime,
        unsetLabel: d.unsetLabel,
      };
    } catch (e) {
      return setMsg({ ok: false, text: (e as Error).message });
    }
    start(async () => {
      const res = await saveSettings({ contact: { ...c, whatsapp: c.whatsapp.replace(/[^\d]/g, "") }, notifications: { orderEmails }, delivery });
      setMsg(res.ok ? { ok: true, text: "Saved. The shop is updated." } : { ok: false, text: res.error });
      if (res.ok) router.refresh();
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="space-y-6"
    >
      <Panel title="New-order notifications" description="When a payment goes through, the full order (customer, items, address, WhatsApp button) is emailed here.">
        <Field label="Send order emails to" hint="Separate several addresses with commas">
          <TextInput value={orderEmails} onChange={(e) => setOrderEmails(e.target.value)} placeholder="reincarnatedtribe@gmail.com" />
        </Field>
      </Panel>

      <Panel title="Contact & social" description="Shown on the Contact page, in the footer and the menu.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="WhatsApp number" hint="With country code, e.g. 233241234567">
            <TextInput value={c.whatsapp} onChange={(e) => setC({ ...c, whatsapp: e.target.value })} inputMode="tel" placeholder="233241234567" />
          </Field>
          <Field label="Customer email">
            <TextInput type="email" value={c.email} onChange={(e) => setC({ ...c, email: e.target.value })} placeholder="hello@yourdomain.com" />
          </Field>
          <Field label="Instagram handle">
            <TextInput value={c.instagramHandle} onChange={(e) => setC({ ...c, instagramHandle: e.target.value })} />
          </Field>
          <Field label="Instagram link">
            <TextInput value={c.instagramUrl} onChange={(e) => setC({ ...c, instagramUrl: e.target.value })} placeholder="https://www.instagram.com/…" />
          </Field>
          <Field label="TikTok handle">
            <TextInput value={c.tiktokHandle} onChange={(e) => setC({ ...c, tiktokHandle: e.target.value })} />
          </Field>
          <Field label="TikTok link">
            <TextInput value={c.tiktokUrl} onChange={(e) => setC({ ...c, tiktokUrl: e.target.value })} placeholder="https://www.tiktok.com/@…" />
          </Field>
        </div>
      </Panel>

      <Panel title="Delivery" description="Fees are added at checkout and included in the online payment. Leave both fees empty to arrange delivery with each customer instead.">
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Greater Accra fee">
            <MoneyInput value={d.accraFee} onChange={(e) => setD({ ...d, accraFee: e.target.value })} placeholder="0.00" />
          </Field>
          <Field label="Other regions fee">
            <MoneyInput value={d.otherFee} onChange={(e) => setD({ ...d, otherFee: e.target.value })} placeholder="0.00" />
          </Field>
          <Field label="Free delivery over" hint="Optional">
            <MoneyInput value={d.freeOver} onChange={(e) => setD({ ...d, freeOver: e.target.value })} placeholder="—" />
          </Field>
          <Field label="Greater Accra delivery time">
            <TextInput value={d.accraTime} onChange={(e) => setD({ ...d, accraTime: e.target.value })} />
          </Field>
          <Field label="Other regions delivery time">
            <TextInput value={d.otherTime} onChange={(e) => setD({ ...d, otherTime: e.target.value })} />
          </Field>
        </div>
      </Panel>

      <div className="flex items-center gap-4">
        <button disabled={pending} className={buttonClasses("solid", "md")}>
          {pending && <Loader2 className="size-4 animate-spin" />} Save settings
        </button>
        {msg && (
          <span role="status" className={msg.ok ? "text-sm text-emerald-700" : "text-sm text-accent"}>
            {msg.text}
          </span>
        )}
      </div>
    </form>
  );
}

export function TeamPanel({ admins, meId }: { admins: { id: string; name: string; email: string }[]; meId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, okText: string) =>
    start(async () => {
      setMsg(null);
      const r = await fn();
      setMsg(r.ok ? { ok: true, text: okText } : { ok: false, text: r.error ?? "Something went wrong" });
      if (r.ok) router.refresh();
    });

  return (
    <Panel title="Team" description="People who can sign in to this dashboard. They create an account on the site first, then you add their email here.">
      <ul className="mb-5 divide-y divide-line border border-line">
        {admins.map((a) => (
          <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <span>
              <span className="font-medium">{a.name}</span> <span className="text-stone">· {a.email}</span>
              {a.id === meId && <span className="ml-2 text-xs text-stone">(you)</span>}
            </span>
            {a.id !== meId && (
              <button
                type="button"
                disabled={pending}
                onClick={() => confirm(`Remove ${a.email} as an admin?`) && run(() => removeAdmin(a.id), "Removed")}
                className="text-stone hover:text-accent"
                aria-label={`Remove ${a.email}`}
              >
                <Trash2 className="size-4" />
              </button>
            )}
          </li>
        ))}
      </ul>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => addAdmin(email), `${email} is now an admin`);
          setEmail("");
        }}
      >
        <TextInput type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="their@email.com" className="max-w-xs" required aria-label="Email of the person to add" />
        <button disabled={pending} className={buttonClasses("outline", "md")}>
          <UserPlus className="size-4" strokeWidth={1.5} /> Add admin
        </button>
      </form>
      {msg && <p className={msg.ok ? "mt-3 text-sm text-emerald-700" : "mt-3 text-sm text-accent"}>{msg.text}</p>}
    </Panel>
  );
}
