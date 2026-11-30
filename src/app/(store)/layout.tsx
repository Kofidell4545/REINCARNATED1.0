import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { BagDrawer } from "@/components/store/bag-drawer";
import { PromoBar } from "@/components/promo/promo-bar";
import { getCategories } from "@/lib/catalog/store";
import { getSettings } from "@/lib/settings-store";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [categories, { contact: c }] = await Promise.all([getCategories(), getSettings()]);
  return (
    <>
      <PromoBar />
      <Header
        categories={categories.map(({ name, slug, count }) => ({ name, slug, count }))}
        socials={{ instagram: c.instagramUrl || "https://www.instagram.com/", tiktok: c.tiktokUrl || "https://www.tiktok.com/" }}
      />
      <main className="flex-1">{children}</main>
      <Footer />
      <BagDrawer />
    </>
  );
}
