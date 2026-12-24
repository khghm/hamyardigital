import Link from "next/link";

export default function NotFound() {
  return (
    <main dir="rtl" className="relative grid min-h-screen place-items-center overflow-hidden bg-paper px-5 text-ink">
      <div className="absolute inset-0 bg-grid-paper opacity-50" aria-hidden="true" />
      <div className="relative mx-auto max-w-xl text-center">
        <p className="font-mono text-xs tracking-[0.3em] text-muted" dir="ltr">ERROR / 404</p>
        <p className="mt-4 font-display text-[clamp(5rem,18vw,10rem)] font-bold leading-none text-ink">
          ۴۰۴
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold md:text-3xl">این صفحه پیدا نشد.</h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-8 text-muted">
          ممکن است نشانی تغییر کرده باشد یا صفحه حذف شده باشد. از مسیرهای زیر می‌توانید ادامه دهید.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className="inline-flex min-h-11 items-center rounded-[2px] bg-ink px-5 text-sm font-semibold text-cream transition-colors hover:bg-signal">
            صفحه اصلی
          </Link>
          <Link href="/portfolio" className="inline-flex min-h-11 items-center rounded-[2px] border border-ink/25 px-5 text-sm font-semibold transition-colors hover:border-ink">
            نمونه‌کارها
          </Link>
          <Link href="/contact" className="inline-flex min-h-11 items-center rounded-[2px] border border-ink/25 px-5 text-sm font-semibold transition-colors hover:border-ink">
            تماس
          </Link>
        </div>
      </div>
    </main>
  );
}
