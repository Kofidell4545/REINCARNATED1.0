import type { Metadata } from "next";
import { Listing, ListingHero } from "@/components/store/listing";

export const metadata: Metadata = { title: "Shop", description: "Shop every Reincarnated piece — jerseys, tees, shorts, jorts and more." };

export default function ShopPage({ searchParams }: PageProps<"/shop">) {
  return (
    <>
      <ListingHero eyebrow="Reincarnated — All pieces" title="Shop" outline="Everything" />
      <Listing searchParams={searchParams} showCategoryFilter />
    </>
  );
}
