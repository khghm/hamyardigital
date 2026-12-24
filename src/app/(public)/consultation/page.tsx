import type { Metadata } from "next";
import { Check } from "lucide-react";
import { PageHero } from "@/components/public/PageHero";
import { LeadForm } from "@/components/public/LeadForm";
import { getServices } from "@/lib/data";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "درخواست مشاوره",
  description: "فرم درخواست مشاوره و شروع پروژه در همیار. مسئله، هدف و زمان‌بندی خود را بنویسید تا جلسه شناخت اولیه را هماهنگ کنیم.",
  alternates: { canonical: "/consultation" },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ConsultationPage({ searchParams }: Props) {
  const sp = await searchParams;
  const serviceParam = typeof sp.service === "string" ? sp.service.slice(0, 120) : "";
  const [settings, services] = await Promise.all([getSettings(), getServices().catch(() => [])]);
  const serviceTitles = services.map((s) => s.title);
  const defaultService = serviceTitles.includes(serviceParam) ? serviceParam : "";

  return (
    <>
      <PageHero
        eyebrow="درخواست مشاوره"
        title="از یک ایده تا یک نقشه راه روشن."
        description={settings.forms.consultationIntro}
        crumbs={[{ label: "درخواست مشاوره" }]}
      />
      <section className="section">
        <div className="container-x grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="card-surface p-6 md:p-8">
              <h2 className="font-display text-2xl font-bold">فرم درخواست مشاوره</h2>
              <p className="mt-2 text-sm leading-8 text-muted">هر چه دقیق‌تر بنویسید، جلسه اول مفیدتر خواهد بود. ارسال این فرم هیچ تعهدی ایجاد نمی‌کند.</p>
              <div className="mt-6">
                <LeadForm
                  source="consultation"
                  services={serviceTitles}
                  showBudget
                  showSubject={false}
                  defaultService={defaultService}
                  submitLabel="ثبت درخواست مشاوره"
                  successMessage={settings.forms.successMessage}
                />
              </div>
            </div>
          </div>
          <aside className="lg:col-span-4 lg:col-start-9">
            <div className="card-surface p-6">
              <p className="eyebrow">بعد از ارسال چه اتفاقی می‌افتد؟</p>
              <ol className="mt-5 space-y-4">
                {[
                  "درخواست شما بررسی می‌شود و در صورت نیاز، سؤال تکمیلی می‌پرسیم.",
                  "یک جلسه کوتاه ۳۰ دقیقه‌ای برای شناخت مسئله هماهنگ می‌شود.",
                  "خلاصه نیازمندی و پیشنهاد مسیر، به‌صورت مکتوب ارسال می‌شود.",
                  "در صورت توافق، برنامه زمان‌بندی و شروع پروژه مشخص می‌شود.",
                ].map((step, i) => (
                  <li key={step} className="flex items-start gap-3 text-sm leading-8 text-ink-3">
                    <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border border-line bg-paper text-[0.68rem] font-bold text-signal">{i + 1}</span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
            <div className="mt-5 card-surface p-6">
              <p className="text-xs font-bold text-ink-3">چه چیزهایی همراه داشته باشید؟</p>
              <ul className="mt-3 space-y-2.5">
                {["هدف اصلی کسب‌وکار از پروژه", "نمونه‌هایی که می‌پسندید", "زمان‌بندی و بودجه تقریبی"].map((t) => (
                  <li key={t} className="flex items-start gap-2 text-xs leading-6 text-muted">
                    <Check className="mt-1 size-3.5 shrink-0 text-signal" aria-hidden="true" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
