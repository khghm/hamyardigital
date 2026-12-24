import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpLeft, Check, ExternalLink, Info, Monitor, Smartphone } from "lucide-react";
import { Breadcrumbs } from "@/components/public/PageHero";
import { CtaBand } from "@/components/public/CtaBand";
import { OriginBadge, PortfolioCard } from "@/components/public/PortfolioCard";
import { ProjectGallery, type GalleryImage } from "@/components/public/ProjectGallery";
import { MediaImage } from "@/components/ui/MediaImage";
import { Reveal } from "@/components/ui/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { getProductBySlug, getRelatedProducts } from "@/lib/data";
import {
  GALLERY_ROLE_ORDER,
  getImageRoleLabel,
  getOriginLabel,
  getProductTypeLabel,
  parseProductContent,
} from "@/lib/portfolio";
import { mediaUrl, toFa } from "@/lib/format";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug).catch(() => null);
  if (!product) return { title: "پروژه پیدا نشد" };
  const cover = product.images.find((i) => i.role === "cover" || i.role === "catalog_cover") || product.images[0];
  const url = process.env.APP_URL || "http://127.0.0.1:3000";
  return {
    title: product.seoTitle || product.title,
    description: product.seoDescription || product.summary,
    alternates: { canonical: `/portfolio/${product.slug}` },
    openGraph: {
      title: product.seoTitle || product.title,
      description: product.seoDescription || product.summary,
      type: "article",
      url: `${url}/portfolio/${product.slug}`,
      images: cover ? [{ url: `${url}${mediaUrl(cover.mediaId)}`, width: cover.media.width || 1600, height: cover.media.height || 1000, alt: product.title }] : undefined,
    },
  };
}

const listOrEmpty = (v: string | string[] | number | undefined): string[] => (Array.isArray(v) ? v : []);

export default async function CaseStudyPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProductBySlug(slug).catch(() => null);
  if (!product) notFound();

  const content = parseProductContent(product.content);
  const related = await getRelatedProducts(product.id, product.industryId, product.type, 3).catch(() => []);
  const typeLabel = getProductTypeLabel(product.type);
  const isConcept = product.origin !== "client";

  const cover = product.images.find((i) => i.role === "cover" || i.role === "catalog_cover") || product.images[0];
  const desktop = product.images.find((i) => i.role === "desktop_preview");
  const mobile = product.images.find((i) => i.role === "mobile_preview");

  const gallerySource = product.images
    .filter((i) => i.role !== "cover" && i.role !== "catalog_cover")
    .sort((a, b) => {
      const order = GALLERY_ROLE_ORDER.indexOf(a.role) - GALLERY_ROLE_ORDER.indexOf(b.role);
      return order !== 0 ? order : a.sortOrder - b.sortOrder;
    });

  const gallery: GalleryImage[] = gallerySource.map((i) => ({
    id: i.id,
    url: mediaUrl(i.mediaId),
    role: i.role,
    roleLabel: getImageRoleLabel(i.role),
    title: i.title || i.media.title,
    caption: i.caption,
    alt: i.alt || i.media.alt || `${product.title} — ${getImageRoleLabel(i.role)}`,
    width: i.media.width,
    height: i.media.height,
    mimeType: i.media.mimeType,
  }));

  const story = [
    { key: "brief", label: "بریف پروژه", value: content.brief as string | undefined },
    { key: "challenge", label: "مسئله", value: content.challenge as string | undefined },
    { key: "strategy", label: "راهبرد", value: content.strategy as string | undefined },
    { key: "designApproach", label: "رویکرد طراحی", value: content.designApproach as string | undefined },
    { key: "solution", label: "راهکار", value: content.solution as string | undefined },
  ].filter((s) => typeof s.value === "string" && s.value.trim().length > 0);

  const features = listOrEmpty(content.features);
  const technologies = listOrEmpty(content.technologies);
  const results = listOrEmpty(content.results);
  const capabilities = listOrEmpty(content.capabilities);

  const externalLink = product.siteUrl || (content.onlineUrl as string) || (content.cardUrl as string) || null;
  const pdfImage = product.images.find((i) => i.media.mimeType === "application/pdf");

  const facts: { label: string; value: string }[] = [];
  if (product.industry) facts.push({ label: "صنعت", value: product.industry.name });
  if (product.clientName) facts.push({ label: "کارفرما / برند", value: product.clientName });
  if (product.year) facts.push({ label: "سال", value: toFa(product.year) });
  if (content.catalogTopic) facts.push({ label: "موضوع کاتالوگ", value: String(content.catalogTopic) });
  if (content.pageCount) facts.push({ label: "تعداد صفحات", value: toFa(Number(content.pageCount)) });
  if (content.displayMode) facts.push({ label: "نوع نمایش", value: String(content.displayMode) });
  if (content.ownerName) facts.push({ label: "صاحب کارت", value: String(content.ownerName) });
  if (content.ownerRole) facts.push({ label: "سمت", value: String(content.ownerRole) });
  if (content.dashboardKind) facts.push({ label: "نوع سامانه", value: String(content.dashboardKind) });
  if (content.appKind) facts.push({ label: "نوع وب‌اپلیکیشن", value: String(content.appKind) });
  if (content.userTypes) facts.push({ label: "کاربران", value: String(content.userTypes) });
  if (content.botUsername) facts.push({ label: "شناسه ربات", value: String(content.botUsername) });
  if (content.platform) facts.push({ label: "پیام‌رسان", value: String(content.platform) });
  if (content.trigger) facts.push({ label: "محرک", value: String(content.trigger) });
  if (content.modelKind) facts.push({ label: "نوع راهکار", value: String(content.modelKind) });
  if (content.productKind) facts.push({ label: "نوع محصول", value: String(content.productKind) });
  if (content.clientType) facts.push({ label: "نوع وب‌سایت", value: String(content.clientType) });
  if (content.productCategory) facts.push({ label: "دسته محصولات", value: String(content.productCategory) });

  const notes: { label: string; value: string }[] = [
    { label: "گردش‌کار", value: String(content.workflow || "") },
    { label: "توضیحات فنی", value: String(content.technicalNotes || "") },
  ].filter((n) => n.value.trim().length > 0);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "خانه", item: "/" },
      { "@type": "ListItem", position: 2, name: "نمونه‌کارها", item: "/portfolio" },
      { "@type": "ListItem", position: 3, name: product.title, item: `/portfolio/${product.slug}` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <article>
        {/* Hero */}
        <header className="relative overflow-hidden border-b border-line">
          <div className="absolute inset-0 bg-grid-paper opacity-40" aria-hidden="true" />
          <div className="container-x relative pb-10 pt-8 md:pb-14 md:pt-10">
            <Breadcrumbs items={[{ href: "/portfolio", label: "نمونه‌کارها" }, { label: product.title }]} />
            <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="chip">{typeLabel}</span>
                  {product.industry && <span className="chip">{product.industry.name}</span>}
                  <OriginBadge origin={product.origin} />
                  {product.featured && <span className="chip !border-signal/40 !bg-signal/10 !text-signal-dark">پروژه منتخب</span>}
                </div>
                <h1 className="display-2 mt-5">{product.title}</h1>
                <p className="mt-5 max-w-2xl text-[0.98rem] leading-9 text-ink-3 md:text-[1.05rem]">{product.summary}</p>
                <div className="mt-7 flex flex-wrap gap-3">
                  {externalLink && (
                    <a href={externalLink} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-[2px] bg-ink px-5 text-sm font-semibold text-cream transition-colors hover:bg-signal">
                      مشاهده نسخه آنلاین
                      <ExternalLink className="size-4" aria-hidden="true" />
                    </a>
                  )}
                  {pdfImage && (
                    <a href={mediaUrl(pdfImage.mediaId)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-ink/25 px-5 text-sm font-semibold transition-colors hover:border-ink hover:bg-ink hover:text-cream">
                      دریافت فایل PDF
                      <ExternalLink className="size-4" aria-hidden="true" />
                    </a>
                  )}
                  <ButtonLink href="/consultation" variant="outline" size="md">پروژه مشابه می‌خواهم</ButtonLink>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-6 lg:col-span-4 lg:col-start-9 lg:grid-cols-1 lg:gap-3 lg:border-t-0 lg:pt-0">
                <div className="flex items-baseline justify-between gap-3 border-b border-line pb-2 lg:border-b-0 lg:pb-0">
                  <dt className="text-xs text-muted">نوع محصول</dt>
                  <dd className="text-sm font-semibold">{typeLabel}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 border-b border-line pb-2 lg:border-b-0 lg:pb-0">
                  <dt className="text-xs text-muted">صنعت</dt>
                  <dd className="text-sm font-semibold">{product.industry?.name || "—"}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 border-b border-line pb-2 lg:border-b-0 lg:pb-0">
                  <dt className="text-xs text-muted">منشأ پروژه</dt>
                  <dd className="text-sm font-semibold">{getOriginLabel(product.origin)}</dd>
                </div>
                {product.year && (
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-xs text-muted">سال</dt>
                    <dd className="text-sm font-semibold">{toFa(product.year)}</dd>
                  </div>
                )}
              </dl>
            </div>
          </div>
        </header>

        {/* Cover composition */}
        {cover && (
          <section className="container-x pt-8 md:pt-12">
            <Reveal>
              <figure>
                <div className="relative overflow-hidden rounded-[6px] border border-line p-3 md:p-5" style={{ backgroundColor: product.accent ? `${product.accent}22` : "var(--color-paper-2)" }}>
                  <div className="overflow-hidden rounded-[4px] border border-ink/10 shadow-[var(--shadow-frame)]">
                    <MediaImage
                      mediaId={cover.mediaId}
                      alt={cover.alt || `تصویر شاخص پروژه ${product.title}`}
                      width={cover.media.width}
                      height={cover.media.height}
                      priority
                      className="w-full object-cover"
                      sizes="(max-width: 1280px) 100vw, 1200px"
                    />
                  </div>
                </div>
                <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                  <span>{cover.caption || `${getImageRoleLabel(cover.role)} — نمای ترکیبی دسکتاپ و موبایل`}</span>
                  <span>{getOriginLabel(product.origin)}</span>
                </figcaption>
              </figure>
            </Reveal>
          </section>
        )}

        {isConcept && (
          <section className="container-x pt-6">
            <div className="flex items-start gap-3 rounded-[4px] border border-line bg-cream px-4 py-3.5 text-xs leading-6 text-ink-3 md:text-sm">
              <Info className="mt-1 size-4 shrink-0 text-signal" aria-hidden="true" />
              <p>
                این پروژه یک <strong>پروژه مفهومی استودیو</strong> است؛ برای نمایش توانمندی طراحی و مهندسی ساخته شده و پروژه یک مشتری واقعی نیست.
                {results.length > 0 ? " موارد فهرست‌شده در بخش نتیجه، معیارهای ارزیابی طراحی هستند، نه داده تجاری واقعی." : ""}
              </p>
            </div>
          </section>
        )}

        {/* Story */}
        {story.length > 0 && (
          <section className="section">
            <div className="container-x">
              <div className="grid gap-10 lg:grid-cols-12">
                <div className="lg:col-span-3">
                  <p className="eyebrow">روایت پروژه</p>
                  <h2 className="display-3 mt-4">از مسئله تا راهکار</h2>
                </div>
                <div className="lg:col-span-8 lg:col-start-5">
                  <div className="space-y-0">
                    {story.map((s, i) => (
                      <Reveal key={s.key} delay={i * 40} className="grid gap-3 border-t border-line py-6 first:border-t-0 first:pt-0 md:grid-cols-12">
                        <h3 className="font-display text-lg font-bold md:col-span-3">{s.label}</h3>
                        <p className="whitespace-pre-line text-[0.93rem] leading-9 text-ink-3 md:col-span-9">{s.value}</p>
                      </Reveal>
                    ))}
                  </div>

                  {product.description && (
                    <div className="mt-4 border-t border-line pt-6 text-[0.93rem] leading-9 text-ink-3 whitespace-pre-line">
                      {product.description}
                    </div>
                  )}

                  {features.length > 0 && (
                    <div className="mt-8 border-t border-line pt-6">
                      <h3 className="font-display text-lg font-bold">ویژگی‌های کلیدی</h3>
                      <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                        {features.map((f) => (
                          <li key={f} className="flex items-start gap-2.5 text-sm leading-7 text-ink-3">
                            <Check className="mt-1.5 size-4 shrink-0 text-signal" aria-hidden="true" />
                            {f}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {capabilities.length > 0 && (
                    <div className="mt-8 border-t border-line pt-6">
                      <h3 className="font-display text-lg font-bold">قابلیت‌ها</h3>
                      <ul className="mt-4 flex flex-wrap gap-2">
                        {capabilities.map((c) => <li key={c} className="chip">{c}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Desktop / mobile duo */}
        {(desktop || mobile) && (
          <section className="border-y border-line bg-cream/70">
            <div className="container-x section">
              <Reveal className="max-w-2xl">
                <p className="eyebrow">نمای دسکتاپ و موبایل</p>
                <h2 className="display-2 mt-4">هر نمایشگر، ترکیب‌بندی خودش را دارد.</h2>
              </Reveal>
              <div className="mt-10 grid items-start gap-8 lg:grid-cols-12">
                {desktop && (
                  <Reveal className={mobile ? "lg:col-span-8" : "lg:col-span-12"}>
                    <figure className="rounded-[6px] border border-line bg-paper p-3 shadow-[var(--shadow-lift)] md:p-4">
                      <div className="mb-3 flex items-center gap-1.5 px-1" aria-hidden="true">
                        <span className="size-2.5 rounded-full bg-signal/70" />
                        <span className="size-2.5 rounded-full bg-paper-3" />
                        <span className="size-2.5 rounded-full bg-paper-3" />
                        <span className="ms-2 inline-flex items-center gap-1.5 text-[0.65rem] text-muted">
                          <Monitor className="size-3" /> Desktop
                        </span>
                      </div>
                      <div className="overflow-hidden rounded-[3px] border border-line">
                        <MediaImage mediaId={desktop.mediaId} alt={desktop.alt || `${product.title} — نمای دسکتاپ`} width={desktop.media.width} height={desktop.media.height} className="w-full object-cover" sizes="(max-width: 1024px) 100vw, 66vw" />
                      </div>
                      <figcaption className="mt-3 px-1 text-xs text-muted">{desktop.caption || desktop.title || "صفحه اصلی — نمای دسکتاپ"}</figcaption>
                    </figure>
                  </Reveal>
                )}
                {mobile && (
                  <Reveal delay={80} className={desktop ? "mx-auto w-full max-w-[300px] lg:col-span-4" : "mx-auto w-full max-w-[320px]"}>
                    <figure className="mx-auto rounded-[28px] border border-ink/15 bg-ink p-2.5 shadow-[var(--shadow-frame)]">
                      <div className="mb-2 flex items-center justify-center" aria-hidden="true">
                        <span className="h-1.5 w-14 rounded-full bg-white/20" />
                      </div>
                      <div className="overflow-hidden rounded-[20px] bg-paper">
                        <MediaImage mediaId={mobile.mediaId} alt={mobile.alt || `${product.title} — نمای موبایل`} width={mobile.media.width} height={mobile.media.height} className="w-full object-cover" sizes="320px" />
                      </div>
                    </figure>
                    <figcaption className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted">
                      <Smartphone className="size-3.5" aria-hidden="true" />
                      {mobile.caption || mobile.title || "صفحه اصلی — نمای موبایل"}
                    </figcaption>
                  </Reveal>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Gallery */}
        {gallery.length > 0 && (
          <section className="section">
            <div className="container-x">
              <Reveal className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                <div>
                  <p className="eyebrow">گالری پروژه</p>
                  <h2 className="display-2 mt-4">صفحه‌ها، جزئیات و پیوست‌ها</h2>
                </div>
                <p className="max-w-sm text-xs leading-6 text-muted">
                  روی هر تصویر بزنید تا در حالت تمام‌صفحه ببینید. با کلیدهای جهت‌دار، سوایپ و دکمه‌های بزرگ‌نمایی حرکت کنید.
                </p>
              </Reveal>
              <div className="mt-8">
                <ProjectGallery images={gallery} />
              </div>
            </div>
          </section>
        )}

        {/* Facts + tech */}
        {(facts.length > 0 || technologies.length > 0 || notes.length > 0 || results.length > 0) && (
          <section className="border-t border-line bg-cream/70">
            <div className="container-x section grid gap-8 lg:grid-cols-12">
              {facts.length > 0 && (
                <Reveal className="card-surface p-6 lg:col-span-4">
                  <p className="eyebrow">مشخصات</p>
                  <dl className="mt-4 divide-y divide-line">
                    {facts.map((f) => (
                      <div key={f.label} className="flex items-baseline justify-between gap-4 py-2.5">
                        <dt className="text-xs text-muted">{f.label}</dt>
                        <dd className="text-sm font-semibold text-ink">{f.value}</dd>
                      </div>
                    ))}
                  </dl>
                </Reveal>
              )}

              <div className={`${facts.length > 0 ? "lg:col-span-7 lg:col-start-6" : "lg:col-span-12"} space-y-6`}>
                {technologies.length > 0 && (
                  <Reveal className="card-surface p-6">
                    <p className="eyebrow">فناوری‌ها</p>
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {technologies.map((t) => <li key={t} className="chip">{t}</li>)}
                    </ul>
                  </Reveal>
                )}
                {notes.map((n) => (
                  <Reveal key={n.label} className="card-surface p-6">
                    <p className="eyebrow">{n.label}</p>
                    <p className="mt-3 whitespace-pre-line text-sm leading-8 text-ink-3">{n.value}</p>
                  </Reveal>
                ))}
                {results.length > 0 && (
                  <Reveal className="card-surface p-6">
                    <p className="eyebrow">{isConcept ? "معیارهای ارزیابی طراحی" : "نتایج"}</p>
                    <ul className="mt-4 space-y-2.5">
                      {results.map((r) => (
                        <li key={r} className="flex items-start gap-2.5 text-sm leading-7 text-ink-3">
                          <Check className="mt-1.5 size-4 shrink-0 text-moss" aria-hidden="true" />
                          {r}
                        </li>
                      ))}
                    </ul>
                  </Reveal>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Related */}
        {related.length > 0 && (
          <section className="section">
            <div className="container-x">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                <div>
                  <p className="eyebrow">پروژه‌های مرتبط</p>
                  <h2 className="display-2 mt-4">کارهای مشابه را ببینید.</h2>
                </div>
                <Link href="/portfolio" className="link-underline shrink-0 text-sm font-semibold">
                  همه نمونه‌کارها
                  <ArrowUpLeft className="size-4" aria-hidden="true" />
                </Link>
              </div>
              <div className="mt-9 grid gap-x-8 gap-y-10 md:grid-cols-3">
                {related.map((p, i) => (
                  <PortfolioCard key={p.id} product={p} index={i} />
                ))}
              </div>
            </div>
          </section>
        )}
      </article>

      <CtaBand title="پروژه‌ای مشابه در ذهن دارید؟" />
    </>
  );
}
