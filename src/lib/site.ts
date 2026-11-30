// Brand-wide settings. Fill in the TODOs with the client's real details.

export const site = {
  name: "Reincarnated",
  motto: "Never the same twice",
  established: 2025,
  country: "Ghana",
  // TODO(client): exact handles
  instagram: { label: "Instagram", handle: "@reincarnated", url: "https://www.instagram.com/" },
  tiktok: { label: "TikTok", handle: "@reincarnated", url: "https://www.tiktok.com/" },
  // TODO(client): real contact details
  whatsapp: null as string | null, // e.g. "233240000000"
  email: null as string | null, // e.g. "hello@reincarnated.com"
  // TODO(client): confirm delivery promises
  delivery: {
    accra: "1–2 working days",
    regions: "2–5 working days",
  },
};

export const primaryNav = [
  { label: "New In", href: "/new-in" },
  { label: "Shop", href: "/shop" },
  { label: "Collections", href: "/collections" },
];

export const secondaryNav = [{ label: "About", href: "/about" }];

export const helpLinks = [
  { label: "FAQs", href: "/faq" },
  { label: "Delivery", href: "/delivery" },
  { label: "Returns & exchanges", href: "/returns" },
  { label: "Contact", href: "/contact" },
];
