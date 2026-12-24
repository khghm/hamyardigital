import Link from "next/link";
import { ArrowLeft, ArrowUpLeft, Check } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { MediaImage } from "@/components/ui/MediaImage";
import { PortfolioCard, pickCardImage } from "@/components/public/PortfolioCard";
import { CtaBand } from "@/components/public/CtaBand";
import { Icon } from "@/components/ui/Icon";
import { getFeaturedProducts, getIndustries, getPublishedProducts, getServices } from "@/lib/data";
import { ADVANTAGES, CAPABILITIES, HERO, PROCESS_STEPS } from "@/lib/content";
import { getProductTypeLabel, getOriginLabel } from "@/lib/portfolio";
import { toFa } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [featured, services, industries, publishedCount] = await Promise.all([
    getFeaturedProducts(4).catch(() => []),
    getServices().catch(() => []),
    getIndustries().catch(() => []),
    getPublishedProducts({ pageSize: 1 }).catch(() => ({ total: 0 })),
  ]);

  const heroProduct = featured[0];
  const heroImage = heroProduct ? heroProduct.images.find((i) => i.role === "responsive_composition") || pickCardImage(heroProduct) : null;
  const secondary = featured.slice(1, 4);

  return (
    <>
      {/* ------------------------------- HERO ------------------------------- */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="absolute inset-0 bg-grid-paper opacity-40" aria-hidden="true" />
        <div className="container-x relative grid gap-10 pb-14 pt-10 md:pb-20 md:pt-16 lg:grid-cols-12 lg:gap-8 lg:pb-24">
          <div className="lg:col-span-7 lg:pe-8">
            <p className="eyebrow">استودیوی توسعه کسب‌وکار همیار</p>
            <h1 className="display-1 mt-5">
              تجربه‌های دیجیتال،
              <br />
              <span className="relative inline-block text-signal">
                {HERO.emphasis}
                <svg className="absolute -bottom-2 start-0 h-3 w-full text-signal/50 md:-bottom-3" viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M2 9 C 70 1, 170 1, 298 7" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
            <p className="mt-7 max-w-xl text-[0.98rem] leading-8 text-ink-3 md:text-[1.05rem] md:leading-9">
              {HERO.description}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/consultation" size="lg">
                شروع یک پروژه تازه
                <ArrowLeft className="size-4" aria-hidden="true" />
              </ButtonLink>
              <ButtonLink href="/portfolio" variant="outline" size="lg">
                مشاهده پروژه‌های منتخب
                <ArrowUpLeft className="size-4" aria-hidden="true" />
              </ButtonLink>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-line pt-6">
              <div>
                <dt className="text-xs text-muted">نمونه‌کار منتشرشده</dt>
                <dd className="mt-1 font-display text-2xl font-bold">{toFa(publishedCount.total)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">حوزه خدمت</dt>
                <dd className="mt-1 font-display text-2xl font-bold">{toFa(services.length)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">صنعت هدف</dt>
                <dd className="mt-1 font-display text-2xl font-bold">{toFa(industries.length)}</dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-5">
            <Reveal className="relative">
              <div className="relative overflow-hidden rounded-[6px] border border-line bg-paper-2 p-4 md:p-6">
                <div className="absolute inset-0 bg-dots opacity-40" aria-hidden="true" />
                {heroProduct && heroImage ? (
                  <figure className="relative">
                    <div className="mb-3 flex items-center justify-between gap-2 text-[0.7rem] text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-signal" aria-hidden="true" />
                        {getOriginLabel(heroProduct.origin)} · {getProductTypeLabel(heroProduct.type)}
                      </span>
                      <span className="font-mono tracking-wider" dir="ltr">001 / SELECTED</span>
                    </div>
                    <Link href={`/portfolio/${heroProduct.slug}`} className="group block overflow-hidden rounded-[3px] border border-ink/10 shadow-[var(--shadow-frame)]">
                      <MediaImage
                        mediaId={heroImage.media.id}
                        alt={heroImage.alt || `ترکیب نمایشی پروژه ${heroProduct.title}`}
                        width={heroImage.media.width}
                        height={heroImage.media.height}
                        priority
                        className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
                        sizes="(max-width: 1024px) 100vw, 40vw"
                      />
                    </Link>
                    <figcaption className="mt-4 flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <p className="font-display text-lg font-bold leading-snug">{heroProduct.title}</p>
                        <p className="mt-1 text-xs text-muted">{heroProduct.industry?.name || "پروژه استودیو"}</p>
                      </div>
                      <Link href={`/portfolio/${heroProduct.slug}`} className="link-underline text-xs font-semibold">
                        مطالعه پروژه
                        <ArrowUpLeft className="size-3.5" aria-hidden="true" />
                      </Link>
                    </figcaption>
                  </figure>
                ) : (
                  <div className="relative grid aspect-[4/3] place-items-center">
                    <div className="text-center">
                      <p className="font-display text-3xl font-bold text-ink/70">همیار</p>
                      <p className="mt-2 text-xs text-muted">نمونه‌کارها پس از انتشار اینجا نمایش داده می‌شوند.</p>
                    </div>
                  </div>
                )}
                <span className="absolute -bottom-2 -start-2 hidden size-16 border-b border-s border-signal md:block" aria-hidden="true" />
              </div>
              <div className="mt-4 flex items-center justify-between gap-3 text-xs text-muted">
                <span>هر تصویر، اسکرین‌شات واقعی از رابط پروژه است.</span>
                <span className="font-mono" dir="ltr">EST. 2026</span>
              </div>
            </Reveal>
          </div>
        </div>

        {/* Capability marquee */}
        <div className="marquee relative overflow-hidden border-t border-line bg-paper-2/70 py-3.5" aria-label="توانمندی‌ها">
          <div className="marquee-track">
            {[0, 1].map((dup) => (
              <ul key={dup} className="flex items-center gap-8 pe-8" aria-hidden={dup === 1 ? "true" : undefined}>
                {CAPABILITIES.map((cap) => (
                  <li key={cap} className="flex items-center gap-8 whitespace-nowrap text-xs font-semibold text-ink-3">
                    <span>{cap}</span>
                    <span className="size-1.5 rotate-45 bg-signal" aria-hidden="true" />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </section>

      {/* ----------------------------- INTRO ----------------------------- */}
      <section className="section">
        <div className="container-x grid gap-10 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <p className="eyebrow">استودیو</p>
            <h2 className="display-2 mt-4">
              طراحی دقیق،
              <br />
              مهندسی تمیز،
              <br />
              نتیجه‌ای که می‌ماند.
            </h2>
          </Reveal>
          <Reveal delay={100} className="lg:col-span-6 lg:col-start-7">
            <p className="text-base leading-9 text-ink-3">
              همیار یک آژانس عمومی نیست. ما روی پروژه‌هایی تمرکز می‌کنیم که در آن‌ها طراحی، محتوا و فناوری باید با هم کار کنند:
              وب‌سایت شرکتی، فروشگاه اینترنتی، سامانه اختصاصی یا داشبوردی که هر روز توسط تیم شما استفاده می‌شود.
            </p>
            <ul className="mt-7 divide-y divide-line border-y border-line">
              {[
                "پیش از هر طراحی، مسئله کسب‌وکار را روشن می‌کنیم.",
                "هر صفحه از موبایل شروع می‌شود و در دسکتاپ کامل می‌شود.",
                "خروجی، کد قابل نگهداری و پنل مدیریت واقعی است.",
              ].map((line) => (
                <li key={line} className="flex items-start gap-3 py-3.5 text-sm leading-7 text-ink-3">
                  <Check className="mt-1 size-4 shrink-0 text-signal" aria-hidden="true" />
                  {line}
                </li>
              ))}
            </ul>
            <Link href="/about" className="link-underline mt-6 text-sm font-semibold">
              بیشتر درباره همیار
              <ArrowUpLeft className="size-4" aria-hidden="true" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* --------------------------- FEATURED WORK --------------------------- */}
      {featured.length > 0 && (
        <section className="border-y border-line bg-cream/60">
          <div className="container-x section">
            <Reveal className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <p className="eyebrow">پروژه‌های منتخب</p>
                <h2 className="display-2 mt-4">کارهایی که نشان‌دهنده استاندارد ما هستند.</h2>
              </div>
              <Link href="/portfolio" className="link-underline shrink-0 text-sm font-semibold">
                همه نمونه‌کارها
                <ArrowUpLeft className="size-4" aria-hidden="true" />
              </Link>
            </Reveal>

            <div className="mt-10 grid gap-x-8 gap-y-12 md:grid-cols-12">
              {heroProduct && (
                <Reveal className="md:col-span-7">
                  <PortfolioCard product={heroProduct} variant="feature" index={0} />
                </Reveal>
              )}
              <div className="flex flex-col gap-10 md:col-span-5">
                {secondary.map((p, i) => (
                  <Reveal key={p.id} delay={80 * (i + 1)}>
                    <PortfolioCard product={p} variant="grid" index={i + 1} />
                  </Reveal>
                ))}
                {secondary.length === 0 && (
                  <div className="card-surface p-6 text-sm leading-7 text-muted">
                    پروژه‌های منتخب بیشتری به‌زودی منتشر می‌شود.
                    <Link href="/portfolio" className="link-underline mt-3 block text-xs font-semibold text-ink">رفتن به نمونه‌کارها</Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ----------------------------- SERVICES ----------------------------- */}
      <section className="section">
        <div className="container-x">
          <Reveal className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="eyebrow">خدمات</p>
              <h2 className="display-2 mt-4">از یک وب‌سایت ممتاز تا سامانه‌ای که کسب‌وکار شما را اداره می‌کند.</h2>
            </div>
            <p className="text-sm leading-8 text-muted lg:col-span-4 lg:col-start-9">
              هر خدمت بر اساس مسئله‌ای که حل می‌کند تعریف شده است، نه بر اساس فهرست فناوری‌ها.
            </p>
          </Reveal>

          <div className="mt-10">
            <ul className="border-t border-line">
              {services.slice(0, 7).map((service, i) => (
                <Reveal as="li" key={service.id} delay={i * 40} className="border-b border-line">
                  <Link
                    href={`/services/${service.slug}`}
                    className="group grid items-start gap-3 py-6 transition-colors md:grid-cols-12 md:items-center md:gap-6"
                  >
                    <span className="font-display text-sm text-muted md:col-span-1">{String(i + 1).padStart(2, "0")}</span>
                    <span className="flex items-start gap-4 md:col-span-4">
                      <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-[3px] border border-line bg-cream text-ink transition-colors group-hover:border-signal group-hover:bg-signal group-hover:text-white">
                        <Icon name={service.icon} className="size-5" />
                      </span>
                      <span className="font-display text-xl font-bold leading-snug transition-colors group-hover:text-signal md:text-[1.35rem]">
                        {service.title}
                      </span>
                    </span>
                    <span className="block text-sm leading-7 text-muted md:col-span-6">{service.tagline}</span>
                    <span className="hidden justify-end md:col-span-1 md:flex">
                      <ArrowUpLeft className="size-5 text-muted transition-all group-hover:-translate-x-1 group-hover:-translate-y-1 group-hover:text-signal" aria-hidden="true" />
                    </span>
                  </Link>
                </Reveal>
              ))}
            </ul>
            <div className="mt-7">
              <Link href="/services" className="link-underline text-sm font-semibold">
                مشاهده همه خدمات
                <ArrowUpLeft className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------- ADVANTAGES ----------------------------- */}
      <section className="border-y border-line bg-ink text-cream">
        <div className="container-x section relative">
          <div className="absolute inset-0 bg-grid-dark opacity-50" aria-hidden="true" />
          <div className="relative">
            <Reveal className="max-w-2xl">
              <p className="eyebrow text-cream/60">چرا همیار</p>
              <h2 className="display-2 mt-4">لوکس بودن را با ظرافت، دقت و مهندسی نشان می‌دهیم.</h2>
            </Reveal>
            <div className="mt-12 grid gap-x-10 gap-y-10 md:grid-cols-2">
              {ADVANTAGES.map((adv, i) => (
                <Reveal key={adv.n} delay={i * 70} className="border-t border-white/15 pt-5">
                  <span className="font-display text-sm text-signal">{adv.n}</span>
                  <h3 className="mt-2 font-display text-xl font-bold leading-snug md:text-2xl">{adv.title}</h3>
                  <p className="mt-3 text-sm leading-8 text-cream/65">{adv.description}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------ PROCESS ------------------------------ */}
      <section className="section">
        <div className="container-x">
          <Reveal className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="eyebrow">فرایند طراحی و مهندسی</p>
              <h2 className="display-2 mt-4">پنج مرحله روشن، از شناخت تا مراقبت.</h2>
            </div>
            <Link href="/process" className="link-underline shrink-0 text-sm font-semibold">
              جزئیات فرایند همکاری
              <ArrowUpLeft className="size-4" aria-hidden="true" />
            </Link>
          </Reveal>
          <ol className="mt-10 grid gap-px overflow-hidden rounded-[4px] border border-line bg-line md:grid-cols-5">
            {PROCESS_STEPS.map((step, i) => (
              <Reveal as="li" key={step.n} delay={i * 60} className="bg-cream p-5 lg:p-6">
                <span className="font-display text-3xl font-bold text-signal/80">{step.n}</span>
                <h3 className="mt-4 text-base font-bold">{step.title}</h3>
                <p className="mt-2 text-[0.82rem] leading-7 text-muted">{step.description}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ----------------------------- INDUSTRIES ----------------------------- */}
      <section className="border-t border-line bg-paper-2/50">
        <div className="container-x section">
          <Reveal className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-6">
              <p className="eyebrow">صنایع هدف</p>
              <h2 className="display-2 mt-4">زبان هر صنعت را جداگانه یاد می‌گیریم.</h2>
            </div>
            <p className="text-sm leading-8 text-muted lg:col-span-5 lg:col-start-8">
              حوزه‌های فعالیت ما گسترده است؛ اما سابقه اجرای هر پروژه را شفاف و جدا از حوزه فعالیت اعلام می‌کنیم.
            </p>
          </Reveal>
          <ul className="mt-9 flex flex-wrap gap-2.5">
            {industries.map((ind, i) => (
              <Reveal as="li" key={ind.id} delay={i * 30}>
                <Link
                  href={`/industries#${ind.slug}`}
                  className="inline-flex items-center gap-2 rounded-full border border-line bg-cream px-4 py-2.5 text-sm text-ink-3 transition-colors hover:border-ink hover:bg-ink hover:text-cream"
                >
                  <Icon name={ind.slug === "architecture" ? "building" : undefined} className="hidden" />
                  {ind.name}
                </Link>
              </Reveal>
            ))}
          </ul>
          <div className="mt-7">
            <Link href="/industries" className="link-underline text-sm font-semibold">
              درباره تخصص ما در صنایع
              <ArrowUpLeft className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
