import Link from "next/link";
import { ArrowUpLeft, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import type { SiteSettings } from "@/lib/settings";

const QUICK = [
  { href: "/portfolio", label: "نمونه‌کارها" },
  { href: "/services", label: "خدمات" },
  { href: "/industries", label: "صنایع" },
  { href: "/process", label: "فرایند همکاری" },
  { href: "/blog", label: "وبلاگ" },
  { href: "/faq", label: "پرسش‌های متداول" },
];

const LEGAL = [
  { href: "/privacy", label: "حریم خصوصی" },
  { href: "/terms", label: "شرایط استفاده" },
];

export function PublicFooter({ settings, services }: { settings: SiteSettings; services: { slug: string; title: string }[] }) {
  const socials = Object.entries(settings.socials).filter(([, url]) => Boolean(url));
  const year = new Intl.DateTimeFormat("fa-IR", { year: "numeric" }).format(new Date());

  return (
    <footer className="relative overflow-hidden bg-ink text-cream">
      <div className="absolute inset-0 bg-grid-dark opacity-60" aria-hidden="true" />
      <div className="container-x relative py-14 md:py-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo tone="light" logoMediaId={settings.brand.logoMediaId} brandName={settings.brand.nameFa} />
            <p className="mt-5 max-w-sm text-sm leading-7 text-cream/70">{settings.footer.about}</p>
            {socials.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-2">
                {socials.map(([key, url]) => (
                  <li key={key}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="chip chip-dark hover:border-cream/50 hover:text-cream"
                    >
                      {key === "instagram" ? "اینستاگرام" : key === "linkedin" ? "لینکدین" : key === "telegram" ? "تلگرام" : "ایکس"}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <nav aria-label="دسترسی سریع" className="lg:col-span-2">
            <h2 className="text-xs font-semibold tracking-wider text-cream/50">دسترسی سریع</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {QUICK.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-cream/80 transition-colors hover:text-signal">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="خدمات" className="lg:col-span-3">
            <h2 className="text-xs font-semibold tracking-wider text-cream/50">خدمات همیار</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {services.slice(0, 6).map((s) => (
                <li key={s.slug}>
                  <Link href={`/services/${s.slug}`} className="text-cream/80 transition-colors hover:text-signal">
                    {s.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="lg:col-span-3">
            <h2 className="text-xs font-semibold tracking-wider text-cream/50">تماس</h2>
            <ul className="mt-4 space-y-3 text-sm text-cream/80">
              <li className="flex items-start gap-2.5">
                <Phone className="mt-1 size-4 shrink-0 text-signal" aria-hidden="true" />
                <span dir="ltr" className="text-start">{settings.contact.phone}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="mt-1 size-4 shrink-0 text-signal" aria-hidden="true" />
                <span dir="ltr" className="text-start break-all">{settings.contact.email}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-1 size-4 shrink-0 text-signal" aria-hidden="true" />
                <span>{settings.contact.address}</span>
              </li>
            </ul>
            <Link href="/consultation" className="link-underline mt-6 text-sm font-semibold text-cream">
              شروع گفت‌وگو درباره پروژه
              <ArrowUpLeft className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-6 text-xs text-cream/50 md:flex-row md:items-center md:justify-between">
          <p>© {year} {settings.brand.nameFa}. تمام حقوق محفوظ است.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {LEGAL.map((l) => (
              <Link key={l.href} href={l.href} className="transition-colors hover:text-cream">
                {l.label}
              </Link>
            ))}
            <Link href="/admin" className="transition-colors hover:text-cream" rel="nofollow">
              ورود مدیریت
            </Link>
          </div>
        </div>
        <p className="mt-3 text-[0.68rem] leading-5 text-cream/35">{settings.footer.note}</p>
      </div>
    </footer>
  );
}
