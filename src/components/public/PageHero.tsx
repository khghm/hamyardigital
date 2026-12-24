import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

export function Breadcrumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="مسیر صفحه" className="text-xs text-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        <li>
          <Link href="/" className="transition-colors hover:text-ink">خانه</Link>
        </li>
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`} className="flex items-center gap-1.5">
            <ChevronLeft className="size-3 text-muted/60" aria-hidden="true" />
            {item.href ? (
              <Link href={item.href} className="transition-colors hover:text-ink">{item.label}</Link>
            ) : (
              <span className="text-ink-3" aria-current="page">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHero({
  eyebrow,
  title,
  description,
  crumbs,
  children,
  aside,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: string;
  crumbs?: { href?: string; label: string }[];
  children?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden border-b border-line">
      <div className="absolute inset-0 bg-grid-paper opacity-50" aria-hidden="true" />
      <div className="container-x relative pb-12 pt-8 md:pb-16 md:pt-10">
        {crumbs && <Breadcrumbs items={crumbs} />}
        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="eyebrow">{eyebrow}</p>
            <h1 className="display-2 mt-4 max-w-3xl">{title}</h1>
            {description && <p className="mt-5 max-w-2xl text-[0.95rem] leading-8 text-muted md:text-base">{description}</p>}
            {children}
          </div>
          {aside && <div className="lg:col-span-4">{aside}</div>}
        </div>
      </div>
    </section>
  );
}
