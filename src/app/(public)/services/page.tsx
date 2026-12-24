import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpLeft } from "lucide-react";
import { PageHero } from "@/components/public/PageHero";
import { CtaBand } from "@/components/public/CtaBand";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { getServices } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "خدمات",
  description: "خدمات همیار: طراحی وب‌سایت، فروشگاه اینترنتی، وب‌اپلیکیشن، سامانه اختصاصی، داشبورد مدیریتی، کاتالوگ و کارت ویزیت دیجیتال، اتوماسیون و هوش مصنوعی.",
  alternates: { canonical: "/services" },
};

export default async function ServicesPage() {
  const services = await getServices().catch(() => []);
  return (
    <>
      <PageHero
        eyebrow="خدمات همیار"
        title="راهکارهایی که حول مسئله کسب‌وکار شما ساخته می‌شوند."
        description="هر خدمت با یک مسئله مشخص شروع می‌شود و با خروجی قابل استفاده تمام می‌شود: طراحی، مهندسی، انتشار و آموزش تیم شما."
        crumbs={[{ label: "خدمات" }]}
      />
      <section className="section">
        <div className="container-x">
          {services.length === 0 ? (
            <div className="card-surface p-8 text-sm leading-7 text-muted">
              هنوز خدمتی منتشر نشده است. از پنل مدیریت می‌توانید خدمات را اضافه کنید.
            </div>
          ) : (
            <div className="grid gap-px overflow-hidden rounded-[4px] border border-line bg-line md:grid-cols-2">
              {services.map((s, i) => (
                <Reveal key={s.id} delay={(i % 4) * 50} className="bg-paper">
                  <Link href={`/services/${s.slug}`} className="group flex h-full flex-col p-6 md:p-8">
                    <div className="flex items-start justify-between gap-4">
                      <span className="grid size-11 place-items-center rounded-[3px] border border-line bg-cream text-ink transition-colors group-hover:border-signal group-hover:bg-signal group-hover:text-white">
                        <Icon name={s.icon} className="size-5" />
                      </span>
                      <span className="font-display text-sm text-muted">{String(i + 1).padStart(2, "0")}</span>
                    </div>
                    <h2 className="mt-5 font-display text-xl font-bold leading-snug transition-colors group-hover:text-signal md:text-2xl">
                      {s.title}
                    </h2>
                    <p className="mt-2 text-sm font-medium text-ink-3">{s.tagline}</p>
                    <p className="mt-3 flex-1 text-sm leading-8 text-muted">{s.summary}</p>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                      جزئیات خدمت
                      <ArrowUpLeft className="size-3.5 transition-transform group-hover:-translate-x-1 group-hover:-translate-y-1" aria-hidden="true" />
                    </span>
                  </Link>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>
      <CtaBand />
    </>
  );
}
