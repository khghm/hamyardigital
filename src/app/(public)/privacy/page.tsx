import type { Metadata } from "next";
import { PageHero } from "@/components/public/PageHero";
import { BlockRenderer, parseBlocks } from "@/components/public/BlockRenderer";
import { getPageBySlug } from "@/lib/data";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "حریم خصوصی",
  description: "سیاست حفظ حریم خصوصی و نحوه استفاده از اطلاعات کاربران در وب‌سایت همیار.",
  alternates: { canonical: "/privacy" },
};

export default async function PrivacyPage() {
  const page = await getPageBySlug("privacy");
  const blocks = parseBlocks(page?.blocks);
  return (
    <>
      <PageHero
        eyebrow="حقوقی"
        title={page?.title || "حریم خصوصی"}
        description={page?.excerpt || "نحوه جمع‌آوری، استفاده و نگهداری اطلاعاتی که در این وب‌سایت ثبت می‌کنید."}
        crumbs={[{ label: "حریم خصوصی" }]}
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
