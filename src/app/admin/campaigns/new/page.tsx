import type { Metadata } from "next";
import { PromotionForm } from "@/components/admin/promotion-form";
import { AdminPage, PageHeader } from "@/components/admin/ui";
import { listCategories, listCollections } from "@/lib/catalog/admin-queries";
import { suggestedDates } from "@/lib/promotions/suggest";
import { getTheme } from "@/lib/promotions/themes";
import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

export const metadata: Metadata = { title: "New campaign" };

export default async function NewCampaignPage({ searchParams }: PageProps<"/admin/campaigns/new">) {
  await requireAdmin();
  const { theme: requested } = await searchParams;
  const t = getTheme(typeof requested === "string" ? requested : "black-friday");
  const dates = suggestedDates(t.id);
  const [categories, collections] = await Promise.all([listCategories(), listCollections()]);

  return (
    <AdminPage>
      <PageHeader title="New campaign" eyebrow="Marketing" back={{ href: "/admin/campaigns", label: "Campaigns" }} />
      <PromotionForm
        categories={categories}
        collections={collections}
        initial={{
          name: `${t.label} ${dates.start.getFullYear()}`,
          theme: t.id,
          headline: t.defaultHeadline,
          subheadline: t.defaultSubheadline,
          discountPercent: t.id === "black-friday" ? 30 : null,
          scope: "all",
          targetId: null,
          startsAt: dates.start.toISOString(),
          endsAt: dates.end.toISOString(),
          isActive: true,
          showInHero: true,
          showBar: true,
          barMessage: null,
          ctaLabel: "Shop now",
          ctaHref: "/shop",
        }}
      />
    </AdminPage>
  );
}
