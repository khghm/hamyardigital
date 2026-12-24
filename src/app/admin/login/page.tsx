import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { Logo } from "@/components/ui/Logo";
import { LoginForm } from "@/components/admin/LoginForm";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ورود به پنل مدیریت",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AdminLoginPage({ searchParams }: Props) {
  const user = await getCurrentUser();
  if (user) redirect("/admin");

  const sp = await searchParams;
  const nextParam = typeof sp.next === "string" && sp.next.startsWith("/admin") ? sp.next : "/admin";

  const isDev = process.env.NODE_ENV !== "production";
  let demoAvailable = false;
  if (isDev) {
    try {
      const demo = await prisma.user.findUnique({ where: { username: "admin" }, select: { isDemo: true, active: true } });
      demoAvailable = Boolean(demo?.isDemo && demo.active);
    } catch {
      demoAvailable = false;
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      <div className="relative hidden overflow-hidden bg-ink text-cream lg:col-span-5 lg:flex lg:flex-col lg:justify-between lg:p-10">
        <div className="absolute inset-0 bg-grid-dark opacity-60" aria-hidden="true" />
        <div className="absolute -left-24 top-1/3 size-80 rounded-full bg-signal/25 blur-3xl" aria-hidden="true" />
        <div className="relative">
          <Logo tone="light" />
        </div>
        <div className="relative">
          <p className="eyebrow text-cream/60">پنل مدیریت همیار</p>
          <h1 className="display-2 mt-4 !text-[2.4rem]">اتاق کار دیجیتال استودیو.</h1>
          <p className="mt-4 max-w-sm text-sm leading-8 text-cream/70">
            مدیریت نمونه‌کارها، تصاویر، خدمات، مقالات، سرنخ‌ها و تنظیمات سایت؛ همه در یک پنل یکپارچه و امن.
          </p>
        </div>
        <div className="relative flex items-center gap-2 text-xs text-cream/50">
          <ShieldCheck className="size-4" aria-hidden="true" />
          نشست امن، رمز هش‌شده، کنترل دسترسی نقش‌محور
        </div>
      </div>

      <main className="relative flex items-center justify-center px-5 py-10 lg:col-span-7">
        <div className="absolute inset-0 bg-grid-paper opacity-40 lg:hidden" aria-hidden="true" />
        <div className="relative w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Logo />
            <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink">
              بازگشت به سایت
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          <p className="eyebrow">ورود مدیریت</p>
          <h2 className="display-2 mt-3 !text-[2rem]">خوش آمدید.</h2>
          <p className="mt-2 text-sm leading-7 text-muted">برای مدیریت محتوای سایت وارد شوید.</p>

          <div className="mt-7">
            <LoginForm nextUrl={nextParam} demoAvailable={demoAvailable} />
          </div>

          <div className="mt-6 text-center lg:text-start">
            <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink">
              <ArrowRight className="size-3.5" aria-hidden="true" />
              بازگشت به وب‌سایت
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
