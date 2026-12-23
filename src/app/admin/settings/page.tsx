import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";
import { SettingsForm, TeamPanel } from "@/components/admin/settings-form";
import { AdminPage, PageHeader, Panel } from "@/components/admin/ui";
import { emailEnabled } from "@/lib/email/send";
import { moolreMissing } from "@/lib/moolre";
import { paymentProvider } from "@/lib/payment-provider";
import { loadSettings } from "@/lib/settings-store";
import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { user: me } = await requireAdmin();
  const [settings, admins] = await Promise.all([
    loadSettings(),
    db.select({ id: user.id, name: user.name, email: user.email }).from(user).where(eq(user.role, "admin")).orderBy(asc(user.createdAt)),
  ]);
  const notify = settings.notifications.orderEmails || process.env.ADMIN_NOTIFICATION_EMAIL;

  return (
    <AdminPage className="max-w-5xl">
      <PageHeader eyebrow="Store" title="Settings" />
      <div className="space-y-6">
        <SettingsForm initial={settings} />
        <TeamPanel admins={admins} meId={me.id} />
        <Panel title="Connections" description="Set by your developer in the hosting settings (secret keys never appear here).">
          <ul className="space-y-2 text-sm">
            <Status ok={paymentProvider() !== null} label="Online payments" detail={paymentsDetail()} />
            <Status ok={emailEnabled()} label="Order emails" detail={emailEnabled() ? `Sending from ${process.env.EMAIL_FROM}` : "Not connected: emails are only logged"} />
            <Status ok={Boolean(notify)} label="New-order emails go to" detail={notify || "Not set"} />
          </ul>
        </Panel>
      </div>
    </AdminPage>
  );
}

function paymentsDetail() {
  const provider = paymentProvider();
  const missing = moolreMissing();
  if (provider === "moolre") return missing.length ? "Moolre · add MOOLRE_WALLET_SECRET so payments confirm even if the customer closes the tab" : "Moolre";
  const moolre = missing.length < 4 ? ` · Moolre still needs ${missing.join(", ")}` : "";
  if (!provider) return `Not connected${moolre}`;
  return `Paystack, ${process.env.PAYSTACK_SECRET_KEY?.startsWith("sk_live_") ? "live" : "test"} mode${moolre}`;
}

function Status({ ok, label, detail }: { ok: boolean; label: string; detail: string }) {
  return (
    <li className="flex items-center gap-3">
      <span className={`size-2 rounded-full ${ok ? "bg-emerald-600" : "bg-amber-500"}`} />
      <span className="font-medium">{label}</span>
      <span className="text-stone">· {detail}</span>
    </li>
  );
}
