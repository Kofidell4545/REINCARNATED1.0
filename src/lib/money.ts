// Money is stored as integer pesewas. GH₵ 1.00 = 100 pesewas.

const formatter = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
  currencyDisplay: "narrowSymbol",
  minimumFractionDigits: 2,
});

/** 35000 → "GH₵350.00" */
export function formatMoney(pesewas: number) {
  return formatter.format(pesewas / 100).replace("GH₵", "GH₵ ");
}

/** "350" | "350.5" | "1,200.00" → 35000 | 35050 | 120000. Returns null if invalid. */
export function parseCedis(input: string): number | null {
  const cleaned = input.replace(/[,\s]|GH₵|GHS|₵/gi, "");
  if (cleaned === "") return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  return Math.round(Number(cleaned) * 100);
}

/** 35000 → "350.00" (for input fields) */
export function toCedisInput(pesewas: number | null | undefined) {
  return pesewas == null ? "" : (pesewas / 100).toFixed(2);
}

export function isOnSale(p: { price: number; salePrice: number | null }) {
  return p.salePrice != null && p.salePrice < p.price;
}

export function effectivePrice(p: { price: number; salePrice: number | null }) {
  return isOnSale(p) ? p.salePrice! : p.price;
}
