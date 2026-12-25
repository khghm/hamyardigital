"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, ArrowLeft } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { buttonClasses } from "@/components/ui/Button";

const NAV = [
  { href: "/", label: "خانه" },
  { href: "/portfolio", label: "نمونه‌کارها" },
  { href: "/services", label: "خدمات" },
  { href: "/industries", label: "صنایع" },
  { href: "/process", label: "فرایند همکاری" },
  { href: "/blog", label: "وبلاگ" },
  { href: "/about", label: "درباره همیار" },
  { href: "/contact", label: "تماس" },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

export function PublicHeader({ logoMediaId = null, brandName = "همیار" }: { logoMediaId?: string | null; brandName?: string } = {}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-colors duration-300 ${
        scrolled ? "border-line bg-paper/92 backdrop-blur-md" : "border-transparent bg-paper"
      }`}
    >
      <div className="container-x flex h-[var(--header-h)] items-center justify-between gap-4">
        <Logo logoMediaId={logoMediaId} brandName={brandName} />

        <nav aria-label="ناوبری اصلی" className="hidden items-center gap-1 lg:flex">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative px-3 py-2 text-[0.84rem] font-medium transition-colors ${
                  active ? "text-ink" : "text-muted hover:text-ink"
                }`}
              >
                {item.label}
                {active && <span className="absolute inset-x-3 -bottom-[1px] h-[2px] bg-signal" aria-hidden="true" />}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/consultation" className={buttonClasses("primary", "sm", "hidden sm:inline-flex")}>
            شروع یک پروژه تازه
            <ArrowLeft className="size-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="grid size-11 place-items-center rounded-[2px] border border-line bg-cream text-ink lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "بستن منو" : "باز کردن منو"}
          >
            {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-menu" className="fixed inset-x-0 top-[var(--header-h)] bottom-0 z-40 flex flex-col bg-paper lg:hidden">
          <nav aria-label="ناوبری موبایل" className="container-x flex-1 overflow-y-auto py-6">
            <ul className="divide-y divide-line border-y border-line">
              {NAV.map((item, i) => {
                const active = isActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center justify-between py-4 text-lg font-semibold ${active ? "text-signal" : "text-ink"}`}
                    >
                      <span>{item.label}</span>
                      <span className="text-xs font-normal text-muted">{String(i + 1).padStart(2, "0")}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-6 grid gap-2">
              <Link href="/consultation" className={buttonClasses("primary", "lg", "w-full")}>
                شروع یک پروژه تازه
              </Link>
              <Link href="/contact" className={buttonClasses("outline", "lg", "w-full")}>
                تماس با همیار
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
