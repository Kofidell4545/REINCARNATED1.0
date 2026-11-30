import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { heroSlide } from "@/db/schema";
import { SlideForm } from "@/components/admin/slide-form";
import { AdminPage, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

export const metadata: Metadata = { title: "Edit slide" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditSlidePage({ params }: PageProps<"/admin/editorial/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [s] = await db.select().from(heroSlide).where(eq(heroSlide.id, id)).limit(1);
  if (!s) notFound();
  return (
    <AdminPage>
      <PageHeader title={`${s.title} ${s.titleOutline ?? ""}`.trim()} eyebrow="Editorial · slide" back={{ href: "/admin/editorial", label: "Editorial" }} />
      <SlideForm
        initial={{
          id: s.id,
          isActive: s.isActive,
          layout: s.layout,
          tone: s.tone === "light" ? "light" : "dark",
          image: s.image,
          alt: s.alt,
          focus: s.focus ?? "",
          eyebrow: s.eyebrow,
          title: s.title,
          titleOutline: s.titleOutline ?? "",
          backdropWord: s.backdropWord ?? "",
          name: s.name ?? "",
          tagline: s.tagline ?? "",
          ctaLabel: s.ctaLabel,
          ctaHref: s.ctaHref,
          badge: s.badge ?? "",
        }}
      />
    </AdminPage>
  );
}
