import type { Metadata } from "next";
import { SlideForm } from "@/components/admin/slide-form";
import { AdminPage, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

export const metadata: Metadata = { title: "New slide" };

export default async function NewSlidePage() {
  await requireAdmin();
  return (
    <AdminPage>
      <PageHeader title="New slide" eyebrow="Editorial" back={{ href: "/admin/editorial", label: "Editorial" }} />
      <SlideForm
        initial={{ isActive: true, layout: "campaign", tone: "dark", image: "", alt: "", focus: "", eyebrow: "", title: "", titleOutline: "", backdropWord: "", name: "", tagline: "", ctaLabel: "Shop now", ctaHref: "/shop", badge: "" }}
      />
    </AdminPage>
  );
}
