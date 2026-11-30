import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminSidebar, SidebarNav } from "@/components/admin/sidebar";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { requireAdmin } from "@/lib/session";

// Every admin page depends on the signed-in user, so pages render on the server per request
// rather than from a prerendered shell. (Next.js Cache Components "blocking route".)
export const instant = false;

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s — Admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[240px_1fr]">
      <aside className="flex flex-col gap-8 bg-ink py-6 text-paper lg:sticky lg:top-0 lg:h-svh">
        <div className="flex flex-col gap-1 px-4">
          <Link href="/admin" className="flex items-center gap-2 font-serif text-2xl tracking-tight">
            {/* eslint-disable-next-line @next/next/no-img-element -- tiny static mark */}
            <img src="/brand/phoenix-mark-sm.webp" alt="" width={135} height={96} className="h-7 w-auto" />
            REINCARNATED
          </Link>
          <span className="eyebrow pl-9 text-[0.6rem] text-paper/40">Admin</span>
        </div>
        <Suspense fallback={<SidebarNav pathname={null} />}>
          <AdminSidebar />
        </Suspense>
        <div className="mt-auto hidden flex-col gap-3 border-t border-paper/15 px-4 pt-6 lg:flex">
          <Suspense fallback={<span className="eyebrow text-paper/40">…</span>}>
            <AdminIdentity />
          </Suspense>
          <Link href="/" className="eyebrow link-sharp self-start text-paper/60">
            View store
          </Link>
          <SignOutButton className="self-start text-paper/60" />
        </div>
      </aside>

      <div className="min-w-0">
        <Suspense fallback={<div className="p-8"><div className="h-32 animate-pulse bg-bone" /></div>}>
          <AdminGate>{children}</AdminGate>
        </Suspense>
      </div>
    </div>
  );
}

async function AdminGate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return children;
}

async function AdminIdentity() {
  const { user } = await requireAdmin();
  return <span className="truncate text-xs text-paper/60">{user.email}</span>;
}
