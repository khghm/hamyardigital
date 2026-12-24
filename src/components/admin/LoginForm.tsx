"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, Loader2, LockKeyhole } from "lucide-react";
import { apiRequest, ApiClientError } from "@/lib/client-api";

export function LoginForm({ nextUrl, demoAvailable }: { nextUrl: string; demoAvailable: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    setError("");
    const fd = new FormData(e.currentTarget);
    const username = String(fd.get("username") || "").trim();
    const password = String(fd.get("password") || "");
    if (!username || !password) {
      setError("نام کاربری و رمز عبور را وارد کنید.");
      return;
    }
    setPending(true);
    try {
      const data = await apiRequest<{ redirect: string }>("/api/auth/login", { method: "POST", body: { username, password } });
      const target = nextUrl && nextUrl.startsWith("/admin") ? nextUrl : data.redirect || "/admin";
      router.replace(target);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "ورود ناموفق بود. دوباره تلاش کنید.");
      setPending(false);
    }
  }

  return (
    <div>
      {error && (
        <div role="alert" className="mb-5 flex items-start gap-2.5 rounded-[3px] border border-[#b42318]/30 bg-[#b42318]/[0.06] px-4 py-3 text-sm leading-7 text-[#8f1b12]">
          <AlertCircle className="mt-1 size-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="login-username" className="label-base">نام کاربری</label>
          <input id="login-username" name="username" type="text" autoComplete="username" dir="ltr" required className="input-base text-start" placeholder="admin" />
        </div>
        <div>
          <label htmlFor="login-password" className="label-base">رمز عبور</label>
          <input id="login-password" name="password" type="password" autoComplete="current-password" dir="ltr" required className="input-base text-start" placeholder="••••••••" />
        </div>
        <button type="submit" disabled={pending} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[2px] bg-ink px-5 text-sm font-semibold text-cream transition-colors hover:bg-signal disabled:opacity-60">
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <LockKeyhole className="size-4" aria-hidden="true" />}
          {pending ? "در حال ورود…" : "ورود به پنل مدیریت"}
          {!pending && <ArrowLeft className="size-4" aria-hidden="true" />}
        </button>
      </form>

      {demoAvailable && (
        <div className="mt-5 rounded-[4px] border border-line bg-cream px-4 py-3 text-xs leading-6 text-ink-3">
          <p className="font-bold">حساب نمایشی محیط توسعه</p>
          <p className="mt-1">
            نام کاربری: <code dir="ltr" className="rounded bg-paper-2 px-1.5 py-0.5 font-mono text-[0.7rem]">admin</code>
            {" "}— رمز عبور: <code dir="ltr" className="rounded bg-paper-2 px-1.5 py-0.5 font-mono text-[0.7rem]">admin123</code>
          </p>
          <p className="mt-1 text-muted">این حساب فقط در محیط توسعه فعال است و در محیط تولید به‌صورت خودکار رد می‌شود.</p>
        </div>
      )}
    </div>
  );
}
