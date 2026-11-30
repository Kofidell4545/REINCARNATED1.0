// Campaign design themes. Each one drives the hero slide, the announcement bar and the admin preview.
// Pure data: safe to use on the server and in the browser.

export type ThemeId =
  | "black-friday"
  | "christmas"
  | "new-year"
  | "easter"
  | "valentines"
  | "independence"
  | "eid"
  | "anniversary"
  | "sale";

export type PromoTheme = {
  id: ThemeId;
  label: string;
  /** Short line shown above the headline */
  eyebrow: string;
  defaultHeadline: string;
  defaultSubheadline: string;
  /** Whether text on the slide is light (dark background) or dark */
  tone: "dark" | "light";
  bg: string;
  fg: string;
  accent: string;
  accent2: string;
  /** When it usually runs, as a hint in the admin */
  when: string;
};

export const themes: Record<ThemeId, PromoTheme> = {
  "black-friday": {
    id: "black-friday",
    label: "Black Friday",
    eyebrow: "Black Friday",
    defaultHeadline: "Black Friday",
    defaultSubheadline: "The biggest drop of the year. While stock lasts.",
    tone: "dark",
    bg: "#050505",
    fg: "#f5f3ef",
    accent: "#e0241b",
    accent2: "#f5f3ef",
    when: "Last Friday of November",
  },
  christmas: {
    id: "christmas",
    label: "Christmas",
    eyebrow: "Season’s greetings",
    defaultHeadline: "Merry Christmas",
    defaultSubheadline: "Gifts for the ones who keep becoming.",
    tone: "dark",
    bg: "#0d2a1f",
    fg: "#f7f1e6",
    accent: "#c8302a",
    accent2: "#d9b45b",
    when: "December",
  },
  "new-year": {
    id: "new-year",
    label: "New Year",
    eyebrow: "New year, new you",
    defaultHeadline: "Happy New Year",
    defaultSubheadline: "Start the year reborn.",
    tone: "dark",
    bg: "#0a0a0a",
    fg: "#f5efe0",
    accent: "#d6b25e",
    accent2: "#f5efe0",
    when: "31 Dec – early January",
  },
  easter: {
    id: "easter",
    label: "Easter",
    eyebrow: "He is risen",
    defaultHeadline: "Happy Easter",
    defaultSubheadline: "Risen. Reborn. Never the same twice.",
    tone: "light",
    bg: "#f3ead8",
    fg: "#1c140c",
    accent: "#c98a1b",
    accent2: "#8a5a12",
    when: "March / April",
  },
  valentines: {
    id: "valentines",
    label: "Valentine’s",
    eyebrow: "14 February",
    defaultHeadline: "Love, reincarnated",
    defaultSubheadline: "Matching fits for you and yours.",
    tone: "dark",
    bg: "#5c0c18",
    fg: "#fbe8ec",
    accent: "#f2a7b8",
    accent2: "#fbe8ec",
    when: "14 February",
  },
  independence: {
    id: "independence",
    label: "Independence Day",
    eyebrow: "6th March",
    defaultHeadline: "Happy Independence Day, Ghana",
    defaultSubheadline: "Freedom is our birthright.",
    tone: "dark",
    bg: "#0a0a0a",
    fg: "#f5f3ef",
    accent: "#fcd116",
    accent2: "#ce1126",
    when: "6 March",
  },
  eid: {
    id: "eid",
    label: "Eid",
    eyebrow: "Eid Mubarak",
    defaultHeadline: "Eid Mubarak",
    defaultSubheadline: "Peace, joy and new beginnings.",
    tone: "dark",
    bg: "#062a2a",
    fg: "#f3efe2",
    accent: "#d4b46a",
    accent2: "#f3efe2",
    when: "Eid al-Fitr / Eid al-Adha",
  },
  anniversary: {
    id: "anniversary",
    label: "Brand anniversary",
    eyebrow: "Reincarnated turns one",
    defaultHeadline: "Happy birthday to us",
    defaultSubheadline: "One year of rising. Thank you for every piece.",
    tone: "dark",
    bg: "#0a0a0a",
    fg: "#f5f3ef",
    accent: "#f26a1b",
    accent2: "#ffb347",
    when: "Brand birthday",
  },
  sale: {
    id: "sale",
    label: "Sale",
    eyebrow: "Limited time",
    defaultHeadline: "The Sale",
    defaultSubheadline: "Selected pieces, reduced. Never the same twice.",
    tone: "light",
    bg: "#f5f3ef",
    fg: "#0a0a0a",
    accent: "#b3261e",
    accent2: "#0a0a0a",
    when: "Any time",
  },
};

export const themeList = Object.values(themes);

export function getTheme(id: string): PromoTheme {
  return themes[id as ThemeId] ?? themes.sale;
}

/** A campaign as the storefront and preview need it. */
export type PromoView = {
  id: string;
  theme: ThemeId;
  headline: string;
  subheadline: string;
  discountPercent: number | null;
  scope: "all" | "category" | "collection";
  targetId: string | null;
  /** e.g. "on everything", "on Jerseys" */
  scopeLabel: string;
  endsAt: string;
  showInHero: boolean;
  showBar: boolean;
  barMessage: string | null;
  ctaLabel: string;
  ctaHref: string;
};
