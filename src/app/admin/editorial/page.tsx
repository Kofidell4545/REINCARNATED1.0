import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { Megaphone, Plus } from "lucide-react";
import { db } from "@/db";
import { heroSlide } from "@/db/schema";
import { setSlideActive } from "@/app/admin/_actions/content";
import { ActiveSwitch } from "@/components/admin/active-switch";
import { SlideOrder } from "@/components/admin/slide-order";
import { AdminPage, Badge, EmptyState, PageHeader } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

export const metadata: Metadata = { title: "Editorial" };

export default async function EditorialPage() {
  await requireAdmin();
  const slides = await db.select().from(heroSlide).orderBy(asc(heroSlide.sortOrder));

  return (
    <AdminPage>
      <PageHeader
        eyebrow="Homepage"
        title="Editorial"
        actions={
          <Link href="/admin/editorial/new" className={buttonClasses("solid", "md")}>
            <Plus className="size-4" strokeWidth={1.5} /> New slide
          </Link>
        }
      />
      <p className="mb-6 max-w-2xl text-sm text-stone">The homepage slideshow, top to bottom in the order shown. Live campaigns (Black Friday, Christmas…) are added in front automatically.</p>
      <Link href="/admin/campaigns" className="mb-8 inline-flex items-center gap-2 text-sm underline">
        <Megaphone className="size-4" strokeWidth={1.5} /> Manage campaigns
      </Link>
      {slides.length === 0 ? (
        <EmptyState title="No slides" body="The homepage shows the built-in slides until you add your own." />
      ) : (
        <ul className="divide-y divide-line border border-line">
          {slides.map((s, i) => (
            <li key={s.id} className="flex items-center gap-4 px-4 py-3">
              <SlideOrder id={s.id} first={i === 0} last={i === slides.length - 1} />
              <span className="font-condensed text-stone">{String(i + 1).padStart(2, "0")}</span>
              <span className={`relative h-16 w-28 shrink-0 ${s.tone === "light" ? "bg-paper" : "bg-ink"} border border-line`}>
                <Image src={s.image} alt="" fill sizes="112px" className={s.layout === "product" ? "object-contain p-1" : "object-cover"} />
              </span>
              <Link href={`/admin/editorial/${s.id}`} className="min-w-0 flex-1">
                <span className="block font-condensed text-xl font-semibold uppercase hover:underline">
                  {s.title} {s.titleOutline}
                </span>
                <span className="text-xs text-stone">
                  {s.layout === "campaign" ? "Campaign photo" : "Product cut-out"} · {s.ctaLabel} → {s.ctaHref}
                </span>
              </Link>
              {!s.isActive && <Badge>Hidden</Badge>}
              <ActiveSwitch active={s.isActive} label="Show on homepage" action={setSlideActive.bind(null, s.id)} />
            </li>
          ))}
        </ul>
      )}
    </AdminPage>
  );
}
