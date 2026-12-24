import type { Metadata } from "next";
import { PageHero } from "@/components/public/PageHero";
import { BlockRenderer, parseBlocks } from "@/components/public/BlockRenderer";
import { getPageBySlug } from "@/lib/data";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "شرایط استفاده",
  description: "شرایط استفاده از وب‌سایت و محتوای استودیوی توسعه کسب‌وکار همیار.",
  alternates: { canonical: "/terms" },
};

export default async function TermsPage() {
  const page = await getPageBySlug("terms");
  const blocks = parseBlocks(page?.blocks);
  return (
    <>
      <PageHero
        eyebrow="حقوقی"
        title={page?.title || "شرایط استفاده"}
        description={page?.excerpt || "قواعد استفاده از این وب‌سایت و محتوای منتشرشده در آن."}
        crumbs={[{ label: "شرایط استفاده" }]}
        aside={page ? <p className="text-xs text-muted">آخرین به‌روزرسانی: {formatDate(page.updatedAt)}</p> : undefined}
      />
      {blocks.length > 0 ? (
        <BlockRenderer blocks={blocks} />
      ) : (
        <section className="section"><div className="container-x text-sm text-muted">محتوای این صفحه هنوز منتشر نشده است.</div></section>
      )}
    </>
  );
}
