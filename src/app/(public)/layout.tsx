import { PublicFooter } from "@/components/public/PublicFooter";
import { PublicHeader } from "@/components/public/PublicHeader";
import { getServices } from "@/lib/data";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [settings, services] = await Promise.all([
    getSettings(),
    getServices().catch(() => []),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:right-3 focus:z-[100] focus:rounded-[2px] focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-cream"
      >
        رفتن به محتوای اصلی
      </a>
      <PublicHeader logoMediaId={settings.brand.logoMediaId} brandName={settings.brand.nameFa} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <PublicFooter settings={settings} services={services.map((s) => ({ slug: s.slug, title: s.title }))} />
    </div>
  );
}
