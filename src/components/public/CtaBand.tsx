import Link from "next/link";
import { ArrowLeft, ArrowUpLeft } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";

export function CtaBand({
  title = "پروژه بعدی شما می‌تواند نمونه‌کار بعدی ما باشد.",
  description = "یک گفت‌وگوی کوتاه کافی است تا درباره مسئله، هدف و مسیر مناسب صحبت کنیم. پیش از هر پیشنهادی، نیاز شما را دقیق می‌شنویم.",
  primaryHref = "/consultation",
  primaryLabel = "شروع یک پروژه تازه",
  secondaryHref = "/portfolio",
  secondaryLabel = "مشاهده نمونه‌کارها",
}: {
  title?: string;
  description?: string;
  primaryHref?: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}) {
  return (
    <section className="container-x pb-16 md:pb-24">
      <div className="relative overflow-hidden rounded-[6px] bg-ink px-6 py-12 text-cream md:px-12 md:py-16 lg:px-16">
        <div className="absolute inset-0 bg-grid-dark opacity-70" aria-hidden="true" />
        <div className="absolute -left-24 -top-24 size-72 rounded-full bg-signal/20 blur-3xl" aria-hidden="true" />
        <div className="relative grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="eyebrow text-cream/60">گفت‌وگو را شروع کنیم</p>
            <h2 className="display-2 mt-4 max-w-2xl !text-[clamp(1.7rem,4vw,3rem)]">{title}</h2>
            <p className="mt-4 max-w-xl text-sm leading-8 text-cream/70 md:text-[0.95rem]">{description}</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:col-span-4 lg:flex-col xl:flex-row xl:justify-end">
            <Link href={primaryHref} className={buttonClasses("signal", "lg")}>
              {primaryLabel}
              <ArrowLeft className="size-4" aria-hidden="true" />
            </Link>
            <Link href={secondaryHref} className={buttonClasses("outline", "lg", "!border-cream/30 !text-cream hover:!bg-cream hover:!text-ink")}>
              {secondaryLabel}
              <ArrowUpLeft className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
