import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpLeft, Clock, User } from "lucide-react";
import { Breadcrumbs } from "@/components/public/PageHero";
import { CtaBand } from "@/components/public/CtaBand";
import { MediaImage } from "@/components/ui/MediaImage";
import { getPostBySlug, getPosts } from "@/lib/data";
import { renderMarkdownLite } from "@/lib/markdown";
import { toStringArray } from "@/lib/json";
import { formatDate, mediaUrl, toFa } from "@/lib/format";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug).catch(() => null);
  if (!post) return { title: "مقاله پیدا نشد" };
  const url = process.env.APP_URL || "http://127.0.0.1:3000";
  return {
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.seoTitle || post.title,
      description: post.seoDescription || post.excerpt,
      url: `${url}/blog/${post.slug}`,
      publishedTime: post.publishedAt ? post.publishedAt.toISOString() : undefined,
      images: post.cover ? [{ url: `${url}${mediaUrl(post.cover.id)}`, alt: post.title }] : undefined,
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPostBySlug(slug).catch(() => null);
  if (!post) notFound();
  const all = await getPosts({ limit: 6 }).catch(() => []);
  const related = all.filter((p) => p.id !== post.id && p.category === post.category).slice(0, 3);
  const fallbackRelated = related.length ? related : all.filter((p) => p.id !== post.id).slice(0, 3);
  const tags = toStringArray(post.tags);
  const html = renderMarkdownLite(post.content);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.publishedAt ? post.publishedAt.toISOString() : undefined,
    dateModified: post.updatedAt.toISOString(),
    author: { "@type": "Organization", name: post.authorName },
    publisher: { "@type": "Organization", name: "استودیوی توسعه کسب‌وکار همیار" },
    mainEntityOfPage: `/blog/${post.slug}`,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <article>
        <header className="relative overflow-hidden border-b border-line">
          <div className="absolute inset-0 bg-grid-paper opacity-40" aria-hidden="true" />
          <div className="container-x relative pb-10 pt-8 md:pb-12">
            <Breadcrumbs items={[{ href: "/blog", label: "وبلاگ" }, { label: post.title }]} />
            <div className="mx-auto mt-8 max-w-3xl text-center">
              <span className="chip">{post.category}</span>
              <h1 className="display-2 mt-5 !text-[clamp(1.8rem,4.4vw,3.1rem)]">{post.title}</h1>
              <p className="mx-auto mt-4 max-w-2xl text-sm leading-8 text-muted md:text-[0.98rem]">{post.excerpt}</p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5"><User className="size-3.5" aria-hidden="true" />{post.authorName}</span>
                <span aria-hidden="true">·</span>
                <time dateTime={post.publishedAt ? post.publishedAt.toISOString() : undefined}>{formatDate(post.publishedAt)}</time>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5"><Clock className="size-3.5" aria-hidden="true" />{toFa(post.readingMinutes)} دقیقه مطالعه</span>
              </div>
            </div>
          </div>
        </header>

        {post.cover && (
          <div className="container-x pt-8">
            <figure className="mx-auto max-w-4xl overflow-hidden rounded-[4px] border border-line">
              <MediaImage mediaId={post.cover.id} alt={post.cover.alt || post.title} width={post.cover.width} height={post.cover.height} priority className="max-h-[520px] w-full object-cover" sizes="(max-width: 1024px) 100vw, 900px" />
            </figure>
          </div>
        )}

        <div className="container-x py-10 md:py-14">
          <div className="prose-fa mx-auto max-w-2xl" dangerouslySetInnerHTML={{ __html: html }} />

          {tags.length > 0 && (
            <div className="mx-auto mt-10 flex max-w-2xl flex-wrap items-center gap-2 border-t border-line pt-6">
              <span className="text-xs font-bold text-ink-3">برچسب‌ها:</span>
              {tags.map((t) => <span key={t} className="chip">{t}</span>)}
            </div>
          )}

          <div className="mx-auto mt-8 flex max-w-2xl items-center justify-between gap-4">
            <Link href="/blog" className="link-underline text-sm font-semibold">
              بازگشت به وبلاگ
              <ArrowUpLeft className="size-4" aria-hidden="true" />
            </Link>
            <Link href="/consultation" className="text-sm font-semibold text-signal hover:text-signal-dark">
              گفت‌وگو درباره پروژه شما
            </Link>
          </div>
        </div>
      </article>

      {fallbackRelated.length > 0 && (
        <section className="border-t border-line bg-cream/70">
          <div className="container-x section">
            <p className="eyebrow">مقالات مرتبط</p>
            <h2 className="display-2 mt-4">ادامه بخوانید.</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {fallbackRelated.map((p) => (
                <Link key={p.id} href={`/blog/${p.slug}`} className="group card-surface flex flex-col p-5 transition-colors hover:border-ink">
                  <span className="text-xs text-muted">{p.category} · {formatDate(p.publishedAt)}</span>
                  <h3 className="mt-2 font-display text-lg font-bold leading-snug transition-colors group-hover:text-signal">{p.title}</h3>
                  <p className="mt-2 flex-1 text-xs leading-6 text-muted">{p.excerpt}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold">خواندن مقاله <ArrowUpLeft className="size-3.5" aria-hidden="true" /></span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <CtaBand />
    </>
  );
}
