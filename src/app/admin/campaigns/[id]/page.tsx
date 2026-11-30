import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { promotion } from "@/db/schema";
import { PromotionForm } from "@/components/admin/promotion-form";
import { AdminPage, PageHeader } from "@/components/admin/ui";
import { listCategories, listCollections } from "@/lib/catalog/admin-queries";
import { getTheme } from "@/lib/promotions/themes";
import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

export const metadata: Metadata = { title: "Edit campaign" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditCampaignPage({ params }: PageProps<"/admin/campaigns/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [[p], categories, collections] = await Promise.all([
    db.select().from(promotion).where(eq(promotion.id, id)).limit(1),
    listCategories(),
    listCollections(),
  ]);
  if (!p) notFound();

  return (
    <AdminPage>
      <PageHeader title={p.name} eyebrow="Campaign" back={{ href: "/admin/campaigns", label: "Campaigns" }} />
      <PromotionForm
        categories={categories}
        collections={collections}
        initial={{
          id: p.id,
          name: p.name,
          theme: getTheme(p.theme).id,
          headline: p.headline,
          subheadline: p.subheadline,
          discountPercent: p.discountPercent,
          scope: p.scope,
          targetId: p.targetId,
          startsAt: p.startsAt.toISOString(),
          endsAt: p.endsAt.toISOString(),
          isActive: p.isActive,
          showInHero: p.showInHero,
          showBar: p.showBar,
          barMessage: p.barMessage,
          ctaLabel: p.ctaLabel,
          ctaHref: p.ctaHref,
        }}
      />
    </AdminPage>
  );
}
