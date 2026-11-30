import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { discountCode } from "@/db/schema";
import { DiscountForm } from "@/components/admin/discount-form";
import { AdminPage, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

export const metadata: Metadata = { title: "Edit discount code" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditDiscountPage({ params }: PageProps<"/admin/discounts/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [d] = await db.select().from(discountCode).where(eq(discountCode.id, id)).limit(1);
  if (!d) notFound();
  return (
    <AdminPage>
      <PageHeader title={d.code} eyebrow="Discount code" back={{ href: "/admin/discounts", label: "Discounts" }} />
      <DiscountForm
        initial={{ ...d, startsAt: d.startsAt?.toISOString() ?? null, endsAt: d.endsAt?.toISOString() ?? null }}
      />
    </AdminPage>
  );
}
