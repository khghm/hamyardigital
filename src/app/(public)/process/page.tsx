import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpLeft, Check } from "lucide-react";
import { PageHero } from "@/components/public/PageHero";
import { CtaBand } from "@/components/public/CtaBand";
import { Reveal } from "@/components/ui/Reveal";
import { PROCESS_STEPS } from "@/lib/content";
import { getFaqs } from "@/lib/data";
import { FaqAccordion } from "@/components/public/FaqAccordion";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "فرایند همکاری",
  description: "فرایند پنج‌مرحله‌ای همیار برای طراحی و توسعه: شناخت، راهبرد و معماری، طراحی، مهندسی، انتشار و مراقبت.",
  alternates: { canonical: "/process" },
};

const TOOLS = [
  "بریف مکتوب و مشترک پیش از شروع",
  "پروتوتایپ قابل آزمون پیش از کدنویسی",
  "دسترسی به نسخه در حال ساخت در طول پروژه",
  "جلسه‌های کوتاه و منظم، بدون گزارش‌های طولانی",
  "تحویل مستندات فنی و آموزش تیم مدیریت محتوا",
];

const NEEDS = [
  "شناخت کسب‌وکار، مخاطب و رقبا",
  "محتوای اصلی (متن، تصویر محصول، لوگو)",
  "یک تصمیم‌گیرنده برای تأیید مراحل",
  "دسترسی فنی لازم (دامنه، سرور، سرویس‌ها)",
  "بازخورد صریح و به‌موقع در جلسه‌های بازبینی",
];

export default async function ProcessPage() {
  const faqs = await getFaqs().catch(() => []);
  const processFaqs = faqs.filter((f) => f.category === "فرایند همکاری" || f.category === "همکاری").slice(0, 6);

  return (
    <>
      <PageHero
        eyebrow="فرایند همکاری"
        title="روشی روشن، بدون غافلگیری."
        description="از اولین گفت‌وگو تا انتشار و بعد از آن، هر مرحله خروجی مشخصی دارد. شما همیشه می‌دانید در کجای مسیر هستید و قدم بعدی چیست."
        crumbs={[{ label: "فرایند همکاری" }]}
      />

      <section className="section">
        <div className="container-x">
          <ol className="space-y-0">
            {PROCESS_STEPS.map((step, i) => (
              <Reveal as="li" key={step.n} delay={i * 50} className="grid gap-4 border-t border-line py-8 last:border-b md:grid-cols-12 md:gap-8 md:py-10">
                <div className="md:col-span-3">
                  <span className="font-display text-4xl font-bold text-signal/80 md:text-5xl">{step.n}</span>
                  <h2 className="mt-3 font-display text-2xl font-bold">{step.title}</h2>
                </div>
                <p className="text-[0.95rem] leading-9 text-ink-3 md:col-span-6 md:col-start-5">{step.description}</p>
                <div className="md:col-span-2 md:col-start-11">
                  <span className="chip">مرحله {["اول", "دوم", "سوم", "چهارم", "پنجم"][i]}</span>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-y border-line bg-cream/70">
        <div className="container-x section grid gap-8 lg:grid-cols-2">
          <Reveal className="card-surface p-6 md:p-8">
            <p className="eyebrow">تعهدهای ما</p>
            <h2 className="display-3 mt-3">در طول پروژه چه چیزی تضمین می‌شود؟</h2>
            <ul className="mt-5 space-y-3">
              {TOOLS.map((t) => (
                <li key={t} className="flex items-start gap-2.5 text-sm leading-8 text-ink-3">
                  <Check className="mt-1.5 size-4 shrink-0 text-signal" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={80} className="card-surface p-6 md:p-8">
            <p className="eyebrow">همکاری دوطرفه</p>
            <h2 className="display-3 mt-3">برای بهترین نتیجه، این‌ها را از شما می‌خواهیم.</h2>
            <ul className="mt-5 space-y-3">
              {NEEDS.map((t) => (
                <li key={t} className="flex items-start gap-2.5 text-sm leading-8 text-ink-3">
                  <Check className="mt-1.5 size-4 shrink-0 text-moss" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {processFaqs.length > 0 && (
        <section className="section">
          <div className="container-x grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="eyebrow">پرسش‌های رایج</p>
              <h2 className="display-2 mt-4">درباره همکاری</h2>
              <Link href="/faq" className="link-underline mt-5 inline-flex text-sm font-semibold">
                همه پرسش‌های متداول
                <ArrowUpLeft className="size-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="lg:col-span-7 lg:col-start-6">
              <FaqAccordion items={processFaqs} />
            </div>
          </div>
        </section>
      )}

      <CtaBand title="آماده شروع هستید؟" description="فرم درخواست مشاوره را پر کنید تا جلسه شناخت اولیه را هماهنگ کنیم." />
    </>
  );
}
