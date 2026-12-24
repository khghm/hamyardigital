"use client";

import { useState } from "react";
import { ArrowLeft, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { BUDGET_OPTIONS } from "@/lib/content";

type Source = "contact" | "consultation" | "project";

type Props = {
  source: Source;
  services?: string[];
  showBudget?: boolean;
  showSubject?: boolean;
  submitLabel?: string;
  successMessage?: string;
  defaultService?: string;
};

type FieldErrors = Record<string, string>;

export function LeadForm({
  source,
  services = [],
  showBudget = false,
  showSubject = true,
  submitLabel = "ارسال درخواست",
  successMessage = "پیام شما ثبت شد. تیم همیار در اولین فرصت کاری با شما تماس می‌گیرد.",
  defaultService = "",
}: Props) {
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    setError("");
    setFieldErrors({});
    const form = e.currentTarget;
    const fd = new FormData(form);
    const payload: Record<string, string> = {
      name: String(fd.get("name") || ""),
      company: String(fd.get("company") || ""),
      email: String(fd.get("email") || ""),
      phone: String(fd.get("phone") || ""),
      subject: String(fd.get("subject") || ""),
      serviceInterest: String(fd.get("serviceInterest") || ""),
      budget: String(fd.get("budget") || ""),
      message: String(fd.get("message") || ""),
      website: String(fd.get("website") || ""),
      source,
    };

    if (payload.name.trim().length < 2) return setFieldErrors({ name: "نام و نام خانوادگی را کامل وارد کنید." });
    if (!payload.email.trim() && !payload.phone.trim()) {
      return setFieldErrors({ email: "برای پاسخ‌دهی، ایمیل یا شماره تماس را وارد کنید.", phone: "ایمیل یا شماره تماس لازم است." });
    }
    if (payload.message.trim().length < 10) return setFieldErrors({ message: "توضیح درخواست باید حداقل ۱۰ کاراکتر باشد." });

    setPending(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Requested-With": "hamyar-fetch" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        if (Array.isArray(data?.details)) {
          const errs: FieldErrors = {};
          for (const d of data.details as { path: string; message: string }[]) {
            if (d.path && !errs[d.path]) errs[d.path] = d.message;
          }
          setFieldErrors(errs);
        }
        setError(data?.error || "ارسال درخواست ناموفق بود. لطفاً دوباره تلاش کنید.");
        return;
      }
      setDone(true);
      form.reset();
    } catch {
      setError("ارتباط با سرور برقرار نشد. اتصال خود را بررسی کنید و دوباره تلاش کنید.");
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <div role="status" className="rounded-[4px] border border-moss/30 bg-moss/[0.06] p-6 md:p-8">
        <CheckCircle2 className="size-8 text-moss" aria-hidden="true" />
        <h3 className="mt-4 font-display text-xl font-bold">درخواست شما ثبت شد.</h3>
        <p className="mt-2 text-sm leading-7 text-ink-3">{successMessage}</p>
        <button type="button" onClick={() => setDone(false)} className="link-underline mt-5 text-sm font-semibold">
          ارسال درخواست دیگر
        </button>
      </div>
    );
  }

  const err = (name: string) =>
    fieldErrors[name] ? (
      <p id={`err-${name}`} className="mt-1.5 text-xs font-medium text-[#b42318]" role="alert">
        {fieldErrors[name]}
      </p>
    ) : null;
  const aria = (name: string) => ({
    "aria-invalid": fieldErrors[name] ? true : undefined,
    "aria-describedby": fieldErrors[name] ? `err-${name}` : undefined,
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-[3px] border border-[#b42318]/30 bg-[#b42318]/[0.06] px-4 py-3 text-sm text-[#8f1b12]">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Honeypot — hidden from real users */}
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
        <label htmlFor="lead-website">وب‌سایت</label>
        <input id="lead-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="lead-name" className="label-base">نام و نام خانوادگی <span className="text-signal">*</span></label>
          <input id="lead-name" name="name" type="text" required autoComplete="name" className={`input-base ${fieldErrors.name ? "input-error" : ""}`} placeholder="مثلاً سارا محمدی" {...aria("name")} />
          {err("name")}
        </div>
        <div>
          <label htmlFor="lead-company" className="label-base">نام کسب‌وکار</label>
          <input id="lead-company" name="company" type="text" autoComplete="organization" className="input-base" placeholder="اختیاری" />
        </div>
        <div>
          <label htmlFor="lead-email" className="label-base">ایمیل</label>
          <input id="lead-email" name="email" type="email" dir="ltr" autoComplete="email" className={`input-base text-start ${fieldErrors.email ? "input-error" : ""}`} placeholder="name@company.com" {...aria("email")} />
          {err("email")}
        </div>
        <div>
          <label htmlFor="lead-phone" className="label-base">شماره تماس</label>
          <input id="lead-phone" name="phone" type="tel" dir="ltr" autoComplete="tel" className={`input-base text-start ${fieldErrors.phone ? "input-error" : ""}`} placeholder="09120000000" {...aria("phone")} />
          {err("phone")}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {services.length > 0 && (
          <div>
            <label htmlFor="lead-service" className="label-base">موضوع همکاری</label>
            <select id="lead-service" name="serviceInterest" className="input-base" defaultValue={defaultService}>
              <option value="">انتخاب کنید (اختیاری)</option>
              {services.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
              <option value="هنوز مشخص نیست">هنوز مشخص نیست</option>
            </select>
          </div>
        )}
        {showBudget && (
          <div>
            <label htmlFor="lead-budget" className="label-base">بازه بودجه تقریبی</label>
            <select id="lead-budget" name="budget" className="input-base" defaultValue="">
              <option value="">انتخاب کنید (اختیاری)</option>
              {BUDGET_OPTIONS.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>
        )}
        {showSubject && (
          <div className={services.length === 0 ? "sm:col-span-2" : ""}>
            <label htmlFor="lead-subject" className="label-base">موضوع</label>
            <input id="lead-subject" name="subject" type="text" className="input-base" placeholder="مثلاً طراحی مجدد وب‌سایت شرکتی" />
          </div>
        )}
      </div>

      <div>
        <label htmlFor="lead-message" className="label-base">
          {source === "consultation" ? "درباره مسئله و هدف پروژه بنویسید" : "پیام شما"} <span className="text-signal">*</span>
        </label>
        <textarea
          id="lead-message"
          name="message"
          rows={6}
          required
          minLength={10}
          className={`input-base resize-y ${fieldErrors.message ? "input-error" : ""}`}
          placeholder="کسب‌وکار شما چه مسئله‌ای دارد؟ چه نتیجه‌ای می‌خواهید؟ زمان‌بندی تقریبی شما چگونه است؟"
          {...aria("message")}
        />
        {err("message")}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button type="submit" size="lg" disabled={pending} aria-busy={pending}>
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              در حال ارسال…
            </>
          ) : (
            <>
              {submitLabel}
              <ArrowLeft className="size-4" aria-hidden="true" />
            </>
          )}
        </Button>
        <p className="text-xs leading-6 text-muted">
          اطلاعات شما فقط برای پاسخ به همین درخواست استفاده می‌شود.
        </p>
      </div>
    </form>
  );
}
