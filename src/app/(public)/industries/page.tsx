import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpLeft } from "lucide-react";
import { PageHero } from "@/components/public/PageHero";
import { CtaBand } from "@/components/public/CtaBand";
import { Reveal } from "@/components/ui/Reveal";
import { getIndustries, getPublishedProducts } from "@/lib/data";
import { toStringArray } from "@/lib/json";
import { toFa } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "صنایع",
  description: "حوزه‌های تخصصی همیار برای طراحی تجربه‌های دیجیتال: معماری، طلا و جواهر، صنعت، سلامت، گردشگری، املاک، پوشاک، رستوران، آموزش، مالی، فناوری و محصولات طبیعی.",
  alternates: { canonical: "/industries" },
};

export default async function IndustriesPage() {
  const [industries, products] = await Promise.all([
    getIndustries().catch(() => []),
    getPublishedProducts({ pageSize: 48 }).catch(() => ({ items: [] as Awaited<ReturnType<typeof getPublishedProducts>>["items"] })),
  ]);

  return (
    <>
      <PageHero
        eyebrow="صنایع هدف"
        title="هر صنعت، منطق تجربه خودش را دارد."
        description="ما حوزه‌های فعالیت خود را شفاف اعلام می‌کنیم. این فهرست به معنای سابقه اجرای پروژه در هر حوزه نیست؛ پروژه‌های واقعی با برچسب «پروژه مشتری» و پروژه‌های نمایشی با برچسب «مفهومی» مشخص می‌شوند."
        crumbs={[{ label: "صنایع" }]}
      />

      <section className="section">
        <div className="container-x">
          <div className="grid gap-5 lg:grid-cols-2">
            {industries.map((ind, i) => {
              const challenges = toStringArray(ind.challenges);
              const solutions = toStringArray(ind.solutions);
              const related = products.items.filter((p) => p.industryId === ind.id).slice(0, 3);
              return (
                <Reveal key={ind.id} delay={(i % 2) * 60}>
                  <article id={ind.slug} className="card-surface flex h-full scroll-mt-28 flex-col p-6 md:p-8">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="font-display text-sm text-signal">{String(i + 1).padStart(2, "0")}</span>
                        <h2 className="mt-2 font-display text-2xl font-bold">{ind.name}</h2>
                      </div>
                      <span className="chip shrink-0">{ind._count.products > 0 ? `${toFa(ind._count.products)} پروژه منتشرشده` : "در حال تکمیل نمونه‌کار"}</span>
                    </div>
                    <p className="mt-3 text-sm leading-8 text-ink-3">{ind.description}</p>
                    {ind.intro && <p className="mt-3 text-sm leading-8 text-muted">{ind.intro}</p>}

                    {(challenges.length > 0 || solutions.length > 0) && (
                      <div className="mt-6 grid gap-5 border-t border-line pt-5 sm:grid-cols-2">
                        {challenges.length > 0 && (
                          <div>
                            <h3 className="text-xs font-bold text-ink-3">چالش‌های رایج</h3>
                            <ul className="mt-2 space-y-1.5 text-xs leading-6 text-muted">
                              {challenges.map((c) => <li key={c}>— {c}</li>)}
                            </ul>
                          </div>
                        )}
                        {solutions.length > 0 && (
                          <div>
                            <h3 className="text-xs font-bold text-ink-3">رویکرد همیار</h3>
                            <ul className="mt-2 space-y-1.5 text-xs leading-6 text-muted">
                              {solutions.map((s) => <li key={s}>— {s}</li>)}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}

                    {related.length > 0 && (
                      <div className="mt-6 border-t border-line pt-4">
                        <h3 className="text-xs font-bold text-ink-3">نمونه‌کارهای مرتبط</h3>
                        <ul className="mt-2 space-y-1.5">
                          {related.map((p) => (
                            <li key={p.id}>
                              <Link href={`/portfolio/${p.slug}`} className="inline-flex items-center gap-1.5 text-xs font-medium text-ink hover:text-signal">
                                <ArrowUpLeft className="size-3.5" aria-hidden="true" />
                                {p.title}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </article>
                </Reveal>
              );
            })}
          </div>

          {industries.length === 0 && (
            <div className="card-surface p-8 text-sm text-muted">هنوز صنعتی ثبت نشده است. از پنل مدیریت صنایع را اضافه کنید.</div>
          )}
        </div>
      </section>
      <CtaBand />
    </>
  );
}
