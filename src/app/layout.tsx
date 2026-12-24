import type { Metadata, Viewport } from "next";
import { Noto_Naskh_Arabic, Vazirmatn } from "next/font/google";
import "./globals.css";
import { getSettings } from "@/lib/settings";
import { SITE } from "@/lib/constants";

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  variable: "--font-vazir",
  display: "swap",
});

const serifFa = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  variable: "--font-serif-fa",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings().catch(() => null);
  const title = settings?.seo.defaultTitle || "استودیوی توسعه کسب‌وکار همیار";
  const description =
    settings?.seo.defaultDescription ||
    "همیار استودیوی طراحی و توسعه تجربه‌های دیجیتال است.";
  const base = process.env.APP_URL || SITE.defaultUrl;
  return {
    metadataBase: new URL(base),
    title: { default: title, template: settings?.seo.titleTemplate || "%s | همیار" },
    description,
    keywords: settings?.seo.keywords || undefined,
    applicationName: settings?.brand.nameFa || SITE.nameFa,
    authors: [{ name: settings?.brand.nameFa || SITE.nameFa }],
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      locale: "fa_IR",
      siteName: settings?.brand.nameFa || SITE.nameFa,
      title,
      description,
      url: base,
    },
    twitter: { card: "summary_large_image", title, description },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f3efe6",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" className={`${vazirmatn.variable} ${serifFa.variable}`}>
      <head>
        {/* Marks JS as available before first paint so scroll-reveal styles never hide content for no-JS users. */}
        <script dangerouslySetInnerHTML={{ __html: "try{if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){var s=document.createElement('style');s.textContent='.reveal-init{opacity:0;transform:translateY(18px);transition:opacity .7s cubic-bezier(.22,1,.36,1),transform .7s cubic-bezier(.22,1,.36,1);transition-delay:var(--reveal-delay,0ms)}.reveal-init.is-visible{opacity:1;transform:none}';document.head.appendChild(s);}}catch(e){}" }} />
      </head>
      <body className="min-h-screen bg-paper font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
