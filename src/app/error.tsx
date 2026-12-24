"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[ui] route error:", error.digest || error.message);
  }, [error]);

  return (
    <main dir="rtl" className="relative grid min-h-screen place-items-center overflow-hidden bg-paper px-5 text-ink">
      <div className="absolute inset-0 bg-grid-paper opacity-50" aria-hidden="true" />
      <div className="relative mx-auto max-w-xl text-center">
        <p className="font-mono text-xs tracking-[0.3em] text-muted" dir="ltr">ERROR / 500</p>
        <p className="mt-4 font-display text-[clamp(4rem,14vw,8rem)] font-bold leading-none">مشکلی پیش آمد</p>
        <h1 className="mt-3 font-display text-2xl font-bold">در پردازش این صفحه خطایی رخ داد.</h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-8 text-muted">
          خطا ثبت شد. می‌توانید دوباره تلاش کنید یا به صفحه اصلی برگردید. اگر مشکل ادامه داشت با ما تماس بگیرید.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={reset} className="inline-flex min-h-11 items-center rounded-[2px] bg-ink px-5 text-sm font-semibold text-cream transition-colors hover:bg-signal">
            تلاش دوباره
          </button>
          <Link href="/" className="inline-flex min-h-11 items-center rounded-[2px] border border-ink/25 px-5 text-sm font-semibold transition-colors hover:border-ink">
            صفحه اصلی
          </Link>
        </div>
      </div>
    </main>
  );
}
