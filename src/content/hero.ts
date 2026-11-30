// Landing page hero slides.
// Photos live in /public/hero/. Later this moves into the admin dashboard (Editorial).

import type { PromoView } from "@/lib/promotions/themes";

export type HeroLayout =
  /** Lifestyle / campaign photo. Desktop: framed panel over a blurred copy. Mobile: full-bleed. */
  | "campaign"
  /** Product shot on a solid background, with a giant word behind it. */
  | "product"
  /** Seasonal campaign (Black Friday, Christmas…) from Admin → Campaigns. */
  | "promo";

export type HeroSlide = {
  id: string;
  layout: HeroLayout;
  /** Background tone. Product shots should be cut-outs (transparent background PNG/WebP). */
  tone: "dark" | "light";
  image: string;
  /** Describes the photo for screen readers. */
  alt: string;
  /** Where the subject sits, so cropping keeps them in frame (CSS object-position). */
  focus?: string;
  eyebrow: string;
  title: string;
  /** Second headline line, drawn as outlined type. */
  titleOutline?: string;
  /** Giant word behind the product (product layout). */
  backdropWord?: string;
  /** Product or look name. */
  name?: string;
  tagline?: string;
  cta: { label: string; href: string };
  /** Small rotating badge text. */
  badge?: string;
  /** Set for layout "promo" */
  promo?: PromoView;
};

export const heroSlides: HeroSlide[] = [
  {
    id: "crew",
    layout: "campaign",
    tone: "dark",
    image: "/hero/crew-camo-jersey.jpg",
    alt: "Four models in orange and green camo Reincarnated jerseys standing on a red car lift in a garage",
    focus: "50% 62%",
    eyebrow: "Reincarnated — Est. 2025",
    title: "Born",
    titleOutline: "Again.",
    name: "The Camo Jersey — No. 08",
    tagline: "Worn by the crew. Made for the street.",
    cta: { label: "Shop the jersey", href: "/products/camo-jersey-no-08" },
    badge: "New drop · New drop · ",
  },
  {
    id: "push",
    layout: "product",
    tone: "dark",
    image: "/hero/push-tee-white.webp",
    alt: "White Reincarnated tee, front with vertical script logo and back with red 'Pray Until Something Happens' print",
    eyebrow: "Graphic tee",
    title: "Pray until",
    titleOutline: "something happens",
    backdropWord: "P.U.S.H",
    name: "P.U.S.H. Tee — White",
    cta: { label: "Shop the tee", href: "/products/p-u-s-h-tee" },
    badge: "Front & back · Print · ",
  },
  {
    id: "push-pink",
    layout: "product",
    tone: "light",
    image: "/hero/push-tee-pink.webp",
    alt: "Pink Reincarnated P.U.S.H. tee, front with vertical script logo and back with red 'Pray Until Something Happens' print",
    eyebrow: "New colourway",
    title: "P.U.S.H.",
    titleOutline: "in pink",
    backdropWord: "PINK",
    name: "P.U.S.H. Tee — Pink",
    cta: { label: "Shop pink", href: "/products/p-u-s-h-tee?colour=Pink" },
    badge: "New colourway · Pink · ",
  },
  {
    id: "est",
    layout: "product",
    tone: "light",
    image: "/hero/est-2025-layered-longsleeve.webp",
    alt: "Black Reincarnated tee with white blackletter logo layered over grey camo long sleeves",
    eyebrow: "Layered long sleeve",
    title: "Est.",
    titleOutline: "2025",
    backdropWord: "2025",
    name: "Est. 2025 Layered Tee — Black / Urban Camo",
    cta: { label: "Shop now", href: "/products/est-2025-layered-tee" },
    badge: "Est. 2025 · Reincarnated · ",
  },
];
