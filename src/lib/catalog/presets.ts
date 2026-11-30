// Starting points for product options. The admin can edit sizes freely after picking one.

export const sizePresets = [
  { id: "tops", label: "Tops — S to XXL", sizes: ["S", "M", "L", "XL", "XXL"] },
  { id: "tops-extended", label: "Tops — XS to 3XL", sizes: ["XS", "S", "M", "L", "XL", "XXL", "3XL"] },
  { id: "waist", label: "Waist — 28 to 38", sizes: ["28", "30", "32", "34", "36", "38"] },
  { id: "ladies", label: "Ladies — 6 to 16", sizes: ["6", "8", "10", "12", "14", "16"] },
  { id: "one-size", label: "One size", sizes: ["One size"] },
] as const;

export const colourPresets = [
  { name: "Black", hex: "#0a0a0a" },
  { name: "White", hex: "#f7f7f5" },
  { name: "Red", hex: "#b3261e" },
  { name: "Orange Camo", hex: "#e8742a" },
  { name: "Urban Camo", hex: "#9a9a9a" },
  { name: "Denim", hex: "#4a6280" },
  { name: "Grey", hex: "#6b6b6b" },
  { name: "Cream", hex: "#ece4d4" },
];

export const defaultCategories = [
  "T-Shirts",
  "Jerseys",
  "Shorts",
  "Jorts",
  "Trousers",
  "Ladies",
  "Accessories",
];
