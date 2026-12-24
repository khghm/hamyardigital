export type Palette = {
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  line: string;
  accent: string;
  accentInk: string;
  dark?: boolean;
  art: [string, string, string];
};

export type Offering = { name: string; desc: string };
export type ProductItem = { name: string; price: string; desc: string };
export type Stat = { value: string; label: string };

export type InternalPage = {
  slug: string;
  label: string;
  kicker: string;
  title: string;
  lead: string;
  kind: "list" | "grid" | "about" | "contact";
};

export type SeedContent = {
  summary: string;
  brief: string;
  challenge: string;
  strategy: string;
  designApproach: string;
  solution: string;
  features: string[];
  technologies: string[];
  results: string[];
  accent: string;
  featured?: boolean;
};

export type WebsiteProject = {
  slug: string;
  industry: string;
  title: string;
  brand: string;
  brandEn: string;
  monogram: string;
  tagline: string;
  heroKicker: string;
  heroTitle: string;
  heroLead: string;
  ctaPrimary: string;
  nav: string[];
  archetype: "A" | "B" | "C";
  display: "serif" | "sans";
  palette: Palette;
  stats: Stat[];
  offeringsTitle: string;
  offerings: Offering[];
  productsTitle: string;
  products: ProductItem[];
  storyTitle: string;
  storyBody: string;
  storyPoints: string[];
  quote: string;
  quoteBy: string;
  ctaTitle: string;
  ctaText: string;
  contact: { phone: string; email: string; address: string; hours: string };
  pages: InternalPage[];
  seed: SeedContent;
};

export type CatalogProject = {
  slug: string;
  industry: string;
  title: string;
  brand: string;
  brandEn: string;
  palette: Palette;
  pages: { title: string; kicker: string; heading: string; body: string; items: string[] }[];
  seed: SeedContent;
};

export type CardProject = {
  slug: string;
  industry: string;
  title: string;
  ownerName: string;
  ownerRole: string;
  brand: string;
  monogram: string;
  palette: Palette;
  phone: string;
  email: string;
  website: string;
  address: string;
  socials: { label: string; handle: string }[];
  bio: string;
  seed: SeedContent;
};

export type DashboardProject = {
  slug: string;
  industry: string;
  title: string;
  productName: string;
  brand: string;
  tagline: string;
  palette: Palette;
  dark: boolean;
  kpis: Stat[];
  rowsTitle: string;
  columns: string[];
  rows: string[][];
  nav: string[];
  pages: { slug: string; label: string; title: string; lead: string }[];
  seed: SeedContent;
};
