import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpLeft, Clock } from "lucide-react";
import { PageHero } from "@/components/public/PageHero";
import { CtaBand } from "@/components/public/CtaBand";
import { MediaImage } from "@/components/ui/MediaImage";
import { Reveal } from "@/components/ui/Reveal";
import { getPosts } from "@/lib/data";
import { formatDate, toFa, truncate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "وبلاگ",
  description: "یادداشت‌ها و مقاله‌های تیم همیار درباره طراحی تجربه، مهندسی وب، محتوا، سئو و مدیریت محصولات دیجیتال.",
  alternates: { canonical: "/blog" },
};

export default async function BlogPage() {
  const posts = await getPosts().catch(() => []);
  const [featured, ...rest] = posts;

  return (
    <>
      <PageHero
        eyebrow="وبلاگ همیار"
        title="یادداشت‌هایی از کارگاه طراحی و مهندسی."
        description="تجربه‌ها و دیدگاه‌های تیم همیار درباره طراحی، مهندسی، محتوا و مدیریت کسب‌وکار دیجیتال؛ بدون کلیشه و وعده‌های توخالی."
        crumbs={[{ label: "وبلاگ" }]}
      />
      <section className="section">
        <div className="container-x">
          {posts.length === 0 ? (
            <div className="card-surface p-8 text-sm text-muted">هنوز مقاله‌ای منتشر نشده است.</div>
          ) : (
            <>
              {featured && (
                <Reveal>
                  <article className="group grid gap-6 border-b border-line pb-10 md:grid-cols-12 md:items-center">
                    <Link href={`/blog/${featured.slug}`} className="block md:col-span-7">
                      <div className="overflow-hidden rounded-[4px] border border-line bg-paper-2">
                        {featured.cover ? (
                          <MediaImage mediaId={featured.cover.id} alt={featured.cover.alt || featured.title} width={featured.cover.width} height={featured.cover.height} priority className="aspect-[16/9] w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]" sizes="(max-width: 768px) 100vw, 58vw" />
                        ) : (
                          <div className="grid aspect-[16/9] place-items-center bg-grid-paper">
                            <span className="font-display text-3xl font-bold text-ink/30">همیار</span>
                          </div>
                        )}
                      </div>
                    </Link>
                    <div className="md:col-span-5">
                      <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
                        <span className="chip">{featured.category}</span>
                        <span>{formatDate(featured.publishedAt)}</span>
                        <span className="inline-flex items-center gap-1"><Clock className="size-3" aria-hidden="true" />{toFa(featured.readingMinutes)} دقیقه</span>
                      </p>
                      <h2 className="mt-3 font-display text-2xl font-bold leading-snug md:text-[2rem]">
                        <Link href={`/blog/${featured.slug}`} className="transition-colors group-hover:text-signal">{featured.title}</Link>
                      </h2>
                      <p className="mt-3 text-sm leading-8 text-muted">{featured.excerpt}</p>
                      <Link href={`/blog/${featured.slug}`} className="link-underline mt-5 inline-flex text-sm font-semibold">
                        خواندن مقاله
                        <ArrowUpLeft className="size-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                </Reveal>
              )}

              {rest.length > 0 && (
                <div className="mt-10 grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
                  {rest.map((post, i) => (
                    <Reveal as="article" key={post.id} delay={(i % 3) * 60} className="group">
                      <Link href={`/blog/${post.slug}`} className="block">
                        <div className="overflow-hidden rounded-[4px] border border-line bg-paper-2">
                          {post.cover ? (
                            <MediaImage mediaId={post.cover.id} alt={post.cover.alt || post.title} width={post.cover.width} height={post.cover.height} className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" sizes="(max-width: 768px) 100vw, 30vw" />
                          ) : (
                            <div className="grid aspect-[16/10] place-items-center bg-grid-paper"><span className="font-display text-2xl font-bold text-ink/25">همیار</span></div>
                          )}
                        </div>
                        <p className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted">
                          <span className="font-semibold text-ink-3">{post.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDate(post.publishedAt)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{toFa(post.readingMinutes)} دقیقه</span>
                        </p>
                        <h2 className="mt-2 font-display text-xl font-bold leading-snug transition-colors group-hover:text-signal">{post.title}</h2>
                        <p className="mt-2 text-sm leading-7 text-muted">{truncate(post.excerpt, 140)}</p>
                      </Link>
                    </Reveal>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>
      <CtaBand secondaryHref="/services" secondaryLabel="مشاهده خدمات" />
    </>
  );
}
