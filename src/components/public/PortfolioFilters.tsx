import Link from "next/link";
import { Search, SlidersHorizontal } from "lucide-react";
import { PRODUCT_ORIGINS, PRODUCT_TYPES } from "@/lib/constants";

type Props = {
  q: string;
  type: string;
  industry: string;
  origin: string;
  sort: string;
  industries: { slug: string; name: string }[];
  total: number;
};

export function PortfolioFilters({ q, type, industry, origin, sort, industries, total }: Props) {
  const hasFilter = Boolean(q || type || industry || origin || (sort && sort !== "featured"));
  return (
    <form method="get" action="/portfolio" className="rounded-[4px] border border-line bg-cream p-4 md:p-5" role="search" aria-label="جست‌وجو و فیلتر نمونه‌کارها">
      <div className="grid gap-3 md:grid-cols-12">
        <div className="relative md:col-span-4">
          <label htmlFor="filter-q" className="sr-only">جست‌وجو در نمونه‌کارها</label>
          <Search className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input id="filter-q" name="q" type="search" defaultValue={q} placeholder="جست‌وجو: عنوان، صنعت، خلاصه…" className="input-base pe-9" />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="filter-type" className="sr-only">نوع محصول</label>
          <select id="filter-type" name="type" defaultValue={type} className="input-base">
            <option value="">همه انواع</option>
            {PRODUCT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label htmlFor="filter-industry" className="sr-only">صنعت</label>
          <select id="filter-industry" name="industry" defaultValue={industry} className="input-base">
            <option value="">همه صنایع</option>
            {industries.map((ind) => (
              <option key={ind.slug} value={ind.slug}>{ind.name}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label htmlFor="filter-origin" className="sr-only">منشأ پروژه</label>
          <select id="filter-origin" name="origin" defaultValue={origin} className="input-base">
            <option value="">همه منشأها</option>
            {PRODUCT_ORIGINS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label htmlFor="filter-sort" className="sr-only">مرتب‌سازی</label>
          <select id="filter-sort" name="sort" defaultValue={sort} className="input-base">
            <option value="featured">منتخب و ترتیب</option>
            <option value="newest">جدیدترین</option>
            <option value="title">بر اساس عنوان</option>
          </select>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted" role="status" aria-live="polite">
          <SlidersHorizontal className="me-1 inline size-3.5" aria-hidden="true" />
          {total.toLocaleString("fa-IR")} پروژه منتشرشده
        </p>
        <div className="flex items-center gap-2">
          {hasFilter && (
            <Link href="/portfolio" className="px-2 text-xs font-medium text-muted hover:text-ink">
              پاک کردن فیلترها
            </Link>
          )}
          <button type="submit" className="inline-flex min-h-10 items-center gap-2 rounded-[2px] bg-ink px-5 text-xs font-semibold text-cream transition-colors hover:bg-signal">
            اعمال فیلتر
          </button>
        </div>
      </div>
    </form>
  );
}
