import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { BagPageContent } from "@/components/store/bag-page";

export const metadata: Metadata = { title: "Your bag", robots: { index: false } };

export default function BagPage() {
  return (
    <Container className="pt-28 pb-24 sm:pt-32">
      <span className="eyebrow text-stone">Review</span>
      <h1 className="mt-3 mb-12 font-condensed text-6xl font-semibold uppercase sm:text-7xl">Your bag</h1>
      <BagPageContent />
    </Container>
  );
}
