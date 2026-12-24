import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpLeft } from "lucide-react";
import { PageHero } from "@/components/public/PageHero";
import { BlockRenderer, parseBlocks } from "@/components/public/BlockRenderer";
import { CtaBand } from "@/components/public/CtaBand";
import { getPageBySlug } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "درباره همیار",
  description: "همیار یک استودیوی تخصصی طراحی و مهندسی دیجیتال است؛ با تمرکز بر طراحی دقیق، کد قابل نگهداری و تجربه‌های ممتاز.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const page = await getPageBySlug("about");
  const blocks = parseBlocks(page?.blocks);

  return (
    <>
      <PageHero
        eyebrow="درباره استودیو"
        title={page?.title || "استودیویی که طراحی را مسئله کسب‌وکار می‌داند."}
        description={page?.excerpt || "همیار برای کسب‌وکارهایی راهکار می‌سازد که به کیفیتی متمایز نیاز دارند."}
        crumbs={[{ label: "درباره همیار" }]}
      />
      {blocks.length > 0 ? (
        <BlockRenderer blocks={blocks} />
      ) : (
        <section className="section">
          <div className="container-x max-w-3xl text-sm leading-8 text-ink-3">
            <p>محتوای این صفحه از پنل مدیریت قابل ویرایش است.</p>
          </div>
        </section>
      )}
      <div className="container-x pb-4">
        <Link href="/process" className="link-underline text-sm font-semibold">
          فرایند همکاری با همیار را ببینید
          <ArrowUpLeft className="size-4" aria-hidden="true" />
        </Link>
      </div>
      <CtaBand />
    </>
  );
}
