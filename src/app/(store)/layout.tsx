import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { BagDrawer } from "@/components/store/bag-drawer";
import { PromoBar } from "@/components/promo/promo-bar";
import { getCategories } from "@/lib/catalog/store";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const categories = await getCategories();
  return (
    <>
      <PromoBar />
      <Header categories={categories.map(({ name, slug, count }) => ({ name, slug, count }))} />
      <main className="flex-1">{children}</main>
      <Footer />
      <BagDrawer />
    </>
  );
}
