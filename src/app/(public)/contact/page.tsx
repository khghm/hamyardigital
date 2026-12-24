import type { Metadata } from "next";
import { Mail, MapPin, Phone, Clock } from "lucide-react";
import { PageHero } from "@/components/public/PageHero";
import { LeadForm } from "@/components/public/LeadForm";
import { getServices } from "@/lib/data";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تماس با همیار",
  description: "برای گفت‌وگو درباره پروژه، سؤال درباره خدمات یا همکاری، از طریق فرم تماس یا اطلاعات تماس با همیار در ارتباط باشید.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const [settings, services] = await Promise.all([getSettings(), getServices().catch(() => [])]);
  return (
    <>
      <PageHero
        eyebrow="تماس"
        title="پیام شما را می‌خوانیم و پاسخ می‌دهیم."
        description="برای شروع کافی است چند خط درباره نیازتان بنویسید. اگر ترجیح می‌دهید مستقیم تماس بگیرید، اطلاعات تماس در همین صفحه است."
        crumbs={[{ label: "تماس" }]}
      />
      <section className="section">
        <div className="container-x grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="card-surface p-6 md:p-8">
              <h2 className="font-display text-2xl font-bold">فرم تماس</h2>
              <p className="mt-2 text-sm leading-8 text-muted">فیلدهای ستاره‌دار الزامی‌اند. پاسخ‌دهی در روزهای کاری انجام می‌شود.</p>
              <div className="mt-6">
                <LeadForm source="contact" services={services.map((s) => s.title)} submitLabel="ارسال پیام" successMessage={settings.forms.successMessage} />
              </div>
            </div>
          </div>
          <aside className="lg:col-span-4 lg:col-start-9">
            <div className="card-surface p-6">
              <p className="eyebrow">اطلاعات تماس</p>
              <ul className="mt-5 space-y-5 text-sm">
                <li className="flex items-start gap-3">
                  <Phone className="mt-1 size-4 shrink-0 text-signal" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-muted">تلفن</p>
                    <a href={`tel:${settings.contact.phone.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))}`} dir="ltr" className="mt-0.5 block font-semibold hover:text-signal">{settings.contact.phone}</a>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <Mail className="mt-1 size-4 shrink-0 text-signal" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-muted">ایمیل</p>
                    <a href={`mailto:${settings.contact.email}`} dir="ltr" className="mt-0.5 block break-all font-semibold hover:text-signal">{settings.contact.email}</a>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <MapPin className="mt-1 size-4 shrink-0 text-signal" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-muted">نشانی</p>
                    <p className="mt-0.5 leading-7">{settings.contact.address}</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <Clock className="mt-1 size-4 shrink-0 text-signal" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-muted">ساعات پاسخ‌دهی</p>
                    <p className="mt-0.5 leading-7">{settings.contact.workingHours}</p>
                  </div>
                </li>
              </ul>
            </div>
            <div className="mt-5 rounded-[4px] bg-ink p-6 text-cream">
              <h2 className="font-display text-lg font-bold">پروژه مشخصی در ذهن دارید؟</h2>
              <p className="mt-2 text-xs leading-7 text-cream/70">فرم درخواست مشاوره جزئیات بیشتری درباره مسئله، بودجه و زمان‌بندی می‌پرسد و مسیر را سریع‌تر می‌کند.</p>
              <a href="/consultation" className="mt-4 inline-flex text-xs font-semibold text-cream underline decoration-signal underline-offset-4">درخواست مشاوره</a>
            </div>
            <p className="mt-4 text-[0.7rem] leading-6 text-muted">{settings.footer.note}</p>
          </aside>
        </div>
      </section>
    </>
  );
}
