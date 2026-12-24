import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpLeft, Check } from "lucide-react";
import { PageHero } from "@/components/public/PageHero";
import { CtaBand } from "@/components/public/CtaBand";
import { ButtonLink } from "@/components/ui/Button";
import { MediaImage } from "@/components/ui/MediaImage";
import { Icon } from "@/components/ui/Icon";
import { getServiceBySlug, getServices } from "@/lib/data";
import { parseJson, toStringArray } from "@/lib/json";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const service = await getServiceBySlug(slug).catch(() => null);
  if (!service) return { title: "خدمت پیدا نشد" };
  return {
    title: service.seoTitle || service.title,
    description: service.seoDescription || service.summary,
    alternates: { canonical: `/services/${service.slug}` },
  };
}

type ProcessStep = { title: string; description: string };

export default async function ServiceDetailPage({ params }: Props) {
  const { slug } = await params;
  const service = await getServiceBySlug(slug).catch(() => null);
  if (!service) notFound();
  const all = await getServices().catch(() => []);
  const others = all.filter((s) => s.id !== service.id).slice(0, 4);
  const features = toStringArray(service.features);
  const deliverables = toStringArray(service.deliverables);
  const process = parseJson<ProcessStep[]>(service.process, []).filter((p) => p && p.title);

  return (
    <>
      <PageHero
        eyebrow={service.category || "خدمات همیار"}
        title={service.title}
        description={service.summary}
        crumbs={[{ href: "/services", label: "خدمات" }, { label: service.title }]}
      >
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <span className="chip">
            <Icon name={service.icon} className="size-3.5" />
            {service.tagline}
          </span>
        </div>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href={`/consultation?service=${encodeURIComponent(service.title)}`} size="lg">
            درخواست مشاوره برای این خدمت
            <ArrowLeft className="size-4" aria-hidden="true" />
          </ButtonLink>
          <ButtonLink href="/portfolio" variant="outline" size="lg">
            نمونه‌کارهای مرتبط
          </ButtonLink>
        </div>
      </PageHero>

      <section className="section">
        <div className="container-x grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="grid gap-8">
              <div>
                <p className="eyebrow">مسئله</p>
                <h2 className="display-3 mt-3">چه چیزی شما را به این راهکار می‌رساند؟</h2>
                <p className="mt-4 whitespace-pre-line text-[0.95rem] leading-9 text-ink-3">
                  {service.problem || "هر پروژه با شناخت مسئله شروع می‌شود. در جلسه اول، اهداف، محدودیت‌ها و معیار موفقیت را روشن می‌کنیم."}
                </p>
              </div>
              <div>
                <p className="eyebrow">راهکار همیار</p>
                <h2 className="display-3 mt-3">چه چیزی می‌سازیم و چگونه کار می‌کند؟</h2>
                <p className="mt-4 whitespace-pre-line text-[0.95rem] leading-9 text-ink-3">
                  {service.solution || "راهکار بر اساس نیاز واقعی شکل می‌گیرد: طراحی تجربه، معماری محتوا، پیاده‌سازی تمیز و پنل مدیریتی که تیم شما بتواند از آن استفاده کند."}
                </p>
              </div>
            </div>

            {features.length > 0 && (
              <div className="mt-12">
                <p className="eyebrow">قابلیت‌ها</p>
                <h2 className="display-3 mt-3">آنچه در این خدمت وجود دارد.</h2>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  {features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 rounded-[3px] border border-line bg-cream px-4 py-3 text-sm leading-7 text-ink-3">
                      <Check className="mt-1 size-4 shrink-0 text-signal" aria-hidden="true" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {deliverables.length > 0 && (
              <div className="mt-12">
                <p className="eyebrow">خروجی‌ها</p>
                <h2 className="display-3 mt-3">در پایان چه چیزی تحویل می‌گیرید؟</h2>
                <ol className="mt-6 divide-y divide-line border-y border-line">
                  {deliverables.map((d, i) => (
                    <li key={d} className="flex items-start gap-4 py-4 text-sm leading-8 text-ink-3">
                      <span className="font-display text-sm text-signal">{String(i + 1).padStart(2, "0")}</span>
                      {d}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>

          <aside className="lg:col-span-4 lg:col-start-9">
            <div className="sticky top-24 space-y-5">
              {service.cover && (
                <div className="overflow-hidden rounded-[4px] border border-line bg-paper-2">
                  <MediaImage mediaId={service.cover.id} alt={service.cover.alt || `تصویر خدمت ${service.title}`} width={service.cover.width} height={service.cover.height} className="aspect-[4/3] w-full object-cover" sizes="(max-width: 1024px) 100vw, 30vw" />
                </div>
              )}
              {process.length > 0 && (
                <div className="card-surface p-5">
                  <h2 className="text-sm font-bold">فرایند اجرا</h2>
                  <ol className="mt-4 space-y-4">
                    {process.map((p, i) => (
                      <li key={`${p.title}-${i}`} className="flex gap-3">
                        <span className="font-display text-sm text-signal">{String(i + 1).padStart(2, "0")}</span>
                        <span>
                          <span className="block text-sm font-semibold">{p.title}</span>
                          <span className="mt-1 block text-xs leading-6 text-muted">{p.description}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              <div className="rounded-[4px] bg-ink p-5 text-cream">
                <h2 className="font-display text-lg font-bold">درباره این خدمت سؤال دارید؟</h2>
                <p className="mt-2 text-xs leading-7 text-cream/70">در یک گفت‌وگوی کوتاه، تناسب این راهکار را با وضعیت کسب‌وکار شما بررسی می‌کنیم.</p>
                <Link href="/contact" className="link-underline mt-4 text-xs font-semibold text-cream">
                  تماس با همیار
                  <ArrowUpLeft className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {others.length > 0 && (
        <section className="border-t border-line bg-cream/60">
          <div className="container-x section">
            <p className="eyebrow">سایر خدمات</p>
            <h2 className="display-2 mt-4">شاید این خدمات هم مرتبط باشند.</h2>
            <ul className="mt-8 grid gap-px overflow-hidden rounded-[4px] border border-line bg-line md:grid-cols-2 lg:grid-cols-4">
              {others.map((s) => (
                <li key={s.id} className="bg-cream">
                  <Link href={`/services/${s.slug}`} className="group flex h-full flex-col p-5">
                    <Icon name={s.icon} className="size-5 text-muted transition-colors group-hover:text-signal" />
                    <span className="mt-4 font-display text-lg font-bold transition-colors group-hover:text-signal">{s.title}</span>
                    <span className="mt-2 flex-1 text-xs leading-6 text-muted">{s.tagline}</span>
                    <ArrowUpLeft className="mt-4 size-4 text-muted transition-all group-hover:-translate-x-1 group-hover:-translate-y-1 group-hover:text-signal" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <CtaBand primaryHref={`/consultation?service=${encodeURIComponent(service.title)}`} />
    </>
  );
}
