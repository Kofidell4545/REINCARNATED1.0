// The one place prices are worked out. Used by the shop (display) and checkout (charging),
// so what a customer sees is always what they pay.

export type PricedPromo = {
  id: string;
  theme: string;
  headline: string;
  discountPercent: number | null;
  scope: "all" | "category" | "collection";
  targetId: string | null;
};

type ProductForPricing = {
  price: number;
  salePrice: number | null;
  categoryId: string | null;
  collectionIds: string[];
};

export function promoApplies(p: Pick<ProductForPricing, "categoryId" | "collectionIds">, promo: PricedPromo) {
  if (!promo.discountPercent) return false;
  if (promo.scope === "all") return true;
  if (promo.scope === "category") return promo.targetId != null && p.categoryId === promo.targetId;
  return promo.targetId != null && p.collectionIds.includes(promo.targetId);
}

/**
 * Final price = the lowest of: regular price, the product's own sale price, and the best live campaign discount.
 * Amounts are integer pesewas.
 */
export function priceProduct(p: ProductForPricing, livePromos: PricedPromo[]) {
  const own = p.salePrice != null && p.salePrice < p.price ? p.salePrice : p.price;
  let best: { promo: PricedPromo; price: number } | null = null;
  for (const promo of livePromos) {
    if (!promoApplies(p, promo)) continue;
    const discounted = Math.round((p.price * (100 - promo.discountPercent!)) / 100);
    if (!best || discounted < best.price) best = { promo, price: discounted };
  }
  const finalPrice = best && best.price < own ? best.price : own;
  const promo = best && best.price < own ? best.promo : null;
  return {
    finalPrice,
    /** Struck-through price, when there's a reduction */
    compareAt: finalPrice < p.price ? p.price : null,
    promo,
    percentOff: finalPrice < p.price ? Math.round((1 - finalPrice / p.price) * 100) : 0,
  };
}
