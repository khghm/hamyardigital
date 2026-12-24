import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpLeft } from "lucide-react";
import { PageHero } from "@/components/public/PageHero";
import { CtaBand } from "@/components/public/CtaBand";
import { FaqAccordion } from "@/components/public/FaqAccordion";
import { getFaqs } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "پرسش‌های متداول",
  description: "پاسخ پرسش‌های رایج درباره خدمات، فرایند همکاری، هزینه، زمان‌بندی، پشتیبانی و مدیریت محتوا در همیار.",
  alternates: { canonical: "/faq" },
};

export default async function FaqPage() {
  const faqs = await getFaqs().catch(() => []);
  const groups = new Map<string, typeof faqs>();
  for (const f of faqs) {
    const list = groups.get(f.category) || [];
    list.push(f);
    groups.set(f.category, list);
  }

  const jsonLd = faqs.length
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.answer },
        })),
      }
    : null;

  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <PageHero
        eyebrow="پرسش‌های متداول"
        title="پاسخ روشن به سؤال‌های رایج."
        description="اگر پاسخ سؤال شما اینجا نبود، از فرم تماس یا درخواست مشاوره بپرسید؛ پاسخ می‌دهیم و در صورت نیاز این صفحه را کامل می‌کنیم."
        crumbs={[{ label: "پرسش‌های متداول" }]}
      />
      <section className="section">
        <div className="container-x grid gap-10 lg:grid-cols-12">
          <aside className="lg:col-span-3">
            <nav aria-label="دسته‌بندی پرسش‌ها" className="sticky top-24">
              <p className="text-xs font-bold text-ink-3">دسته‌بندی‌ها</p>
              <ul className="mt-3 space-y-2 text-sm">
                {[...groups.keys()].map((cat) => (
                  <li key={cat}>
                    <a href={`#cat-${encodeURIComponent(cat)}`} className="text-muted transition-colors hover:text-ink">{cat}</a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
          <div className="space-y-12 lg:col-span-8 lg:col-start-5">
            {faqs.length === 0 && <p className="text-sm text-muted">هنوز پرسشی منتشر نشده است.</p>}
            {[...groups.entries()].map(([cat, items]) => (
              <div key={cat} id={`cat-${encodeURIComponent(cat)}`} className="scroll-mt-28">
                <h2 className="display-3 mb-4">{cat}</h2>
                <FaqAccordion items={items} />
              </div>
            ))}
            <div className="card-surface p-6">
              <h2 className="font-display text-lg font-bold">پاسخ سؤالتان را پیدا نکردید؟</h2>
              <p className="mt-2 text-sm leading-7 text-muted">سؤال خود را از طریق فرم تماس بپرسید یا درخواست مشاوره ثبت کنید.</p>
              <Link href="/contact" className="link-underline mt-4 inline-flex text-sm font-semibold">
                پرسیدن سؤال
                <ArrowUpLeft className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
      <CtaBand secondaryHref="/services" secondaryLabel="مشاهده خدمات" />
    </>
  );
}
