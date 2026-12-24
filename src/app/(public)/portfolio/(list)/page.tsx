import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PageHero } from "@/components/public/PageHero";
import { CtaBand } from "@/components/public/CtaBand";
import { PortfolioFilters } from "@/components/public/PortfolioFilters";
import { PortfolioCard } from "@/components/public/PortfolioCard";
import { Reveal } from "@/components/ui/Reveal";
import { getIndustries, getPublishedProducts } from "@/lib/data";
import { PRODUCT_ORIGINS, PRODUCT_TYPES } from "@/lib/constants";
import { toFa } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "نمونه‌کارها",
  description: "گالری محصولات دیجیتال همیار: وب‌سایت، فروشگاه اینترنتی، داشبورد، کاتالوگ دیجیتال، کارت ویزیت دیجیتال، اتوماسیون و هوش مصنوعی.",
  alternates: { canonical: "/portfolio" },
};

type SP = Record<string, string | string[] | undefined>;

const SPANS = ["md:col-span-7", "md:col-span-5", "md:col-span-5", "md:col-span-7", "md:col-span-6", "md:col-span-6"];

export default async function PortfolioPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const pick = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).slice(0, 100) : "");

  const q = pick("q").trim().slice(0, 80);
  const type = PRODUCT_TYPES.some((t) => t.value === pick("type")) ? pick("type") : "";
  const origin = PRODUCT_ORIGINS.some((o) => o.value === pick("origin")) ? pick("origin") : "";
  const industry = pick("industry").replace(/[^\p{L}\p{N}-]/gu, "");
  const sortRaw = pick("sort");
  const sort = sortRaw === "newest" || sortRaw === "title" ? sortRaw : "featured";
  const pageNum = Math.max(1, Math.min(999, Number.parseInt(pick("page"), 10) || 1));

  const [industries, result] = await Promise.all([
    getIndustries().catch(() => []),
    getPublishedProducts({ q, type, industry, origin, sort, page: pageNum }).catch(() => ({
      items: [] as Awaited<ReturnType<typeof getPublishedProducts>>["items"],
      total: 0,
      page: 1,
      pageSize: 9,
      pages: 1,
    })),
  ]);

  const page = Math.min(pageNum, result.pages);
  const hrefFor = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (type) params.set("type", type);
    if (industry) params.set("industry", industry);
    if (origin) params.set("origin", origin);
    if (sort !== "featured") params.set("sort", sort);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `/portfolio?${qs}` : "/portfolio";
  };

  return (
    <>
      <PageHero
        eyebrow="نمونه‌کارها"
        title="محصولات دیجیتال، با تصویر واقعی از خود محصول."
        description="هر پروژه با تصاویر واقعی از رابط کاربری، نسخه دسکتاپ و موبایل، صفحه‌های داخلی و جزئیات طراحی ارائه می‌شود. نوع و منشأ هر پروژه شفاف مشخص است."
        crumbs={[{ label: "نمونه‌کارها" }]}
      />

      <section className="py-8 md:py-10">
        <div className="container-x">
          <PortfolioFilters
            q={q}
            type={type}
            industry={industry}
            origin={origin}
            sort={sort}
            industries={industries.map((i) => ({ slug: i.slug, name: i.name }))}
            total={result.total}
          />
        </div>
      </section>

      <section className="pb-16 md:pb-24">
        <div className="container-x">
          {result.items.length === 0 ? (
            <div className="card-surface px-6 py-16 text-center">
              <p className="font-display text-2xl font-bold">پروژه‌ای با این مشخصات پیدا نشد.</p>
              <p className="mx-auto mt-3 max-w-md text-sm leading-8 text-muted">
                فیلترها را تغییر دهید یا عبارت دیگری را جست‌وجو کنید. اگر به دنبال نمونه‌کار در حوزه خاصی هستید، با ما تماس بگیرید.
              </p>
              <Link href="/portfolio" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-ink underline decoration-signal underline-offset-4">
                نمایش همه پروژه‌ها
              </Link>
            </div>
          ) : (
            <div className="grid gap-x-8 gap-y-12 md:grid-cols-12">
              <h2 className="sr-only">فهرست نمونه‌کارها</h2>
              {result.items.map((product, i) => (
                <Reveal key={product.id} delay={(i % 3) * 60} className={SPANS[i % SPANS.length]}>
                  <PortfolioCard product={product} index={(page - 1) * result.pageSize + i} />
                </Reveal>
              ))}
            </div>
          )}

          {result.pages > 1 && (
            <nav aria-label="صفحه‌بندی نمونه‌کارها" className="mt-14 flex items-center justify-center gap-2">
              {page > 1 ? (
                <Link href={hrefFor(page - 1)} className="inline-flex min-h-10 items-center gap-1 rounded-[2px] border border-line bg-cream px-4 text-xs font-semibold hover:border-ink" rel="prev">
                  <ChevronRight className="size-4" aria-hidden="true" />
                  قبلی
                </Link>
              ) : (
                <span className="inline-flex min-h-10 items-center gap-1 rounded-[2px] border border-line px-4 text-xs text-muted opacity-50">
                  <ChevronRight className="size-4" aria-hidden="true" />
                  قبلی
                </span>
              )}
              <div className="flex items-center gap-1">
                {Array.from({ length: result.pages }, (_, idx) => idx + 1).map((p) => (
                  <Link
                    key={p}
                    href={hrefFor(p)}
                    aria-current={p === page ? "page" : undefined}
                    className={`grid size-10 place-items-center rounded-[2px] text-xs font-semibold ${
                      p === page ? "bg-ink text-cream" : "border border-line bg-cream text-ink hover:border-ink"
                    }`}
                  >
                    {toFa(p)}
                  </Link>
                ))}
              </div>
              {page < result.pages ? (
                <Link href={hrefFor(page + 1)} className="inline-flex min-h-10 items-center gap-1 rounded-[2px] border border-line bg-cream px-4 text-xs font-semibold hover:border-ink" rel="next">
                  بعدی
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </Link>
              ) : (
                <span className="inline-flex min-h-10 items-center gap-1 rounded-[2px] border border-line px-4 text-xs text-muted opacity-50">
                  بعدی
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </span>
              )}
            </nav>
          )}
        </div>
      </section>

      <CtaBand secondaryHref="/services" secondaryLabel="مشاهده خدمات" />
    </>
  );
}
