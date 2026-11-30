import type { Metadata } from "next";
import { Listing, ListingHero } from "@/components/store/listing";

export const metadata: Metadata = { title: "New in", description: "The latest Reincarnated pieces." };

export default function NewInPage({ searchParams }: PageProps<"/new-in">) {
  return (
    <>
      <ListingHero eyebrow="Just landed" title="New" outline="In" intro="The latest pieces from the studio. When they’re gone, they’re gone." />
      <Listing searchParams={searchParams} fixed={{ newOnly: true }} showCategoryFilter />
    </>
  );
}
