import type { Metadata } from "next";
import { DiscountForm } from "@/components/admin/discount-form";
import { AdminPage, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

export const metadata: Metadata = { title: "New discount code" };

export default async function NewDiscountPage() {
  await requireAdmin();
  return (
    <AdminPage>
      <PageHeader title="New code" eyebrow="Discounts" back={{ href: "/admin/discounts", label: "Discounts" }} />
      <DiscountForm initial={{ code: "", description: "", type: "percent", value: 10, minSubtotal: null, maxUses: null, startsAt: null, endsAt: null, isActive: true }} />
    </AdminPage>
  );
}
