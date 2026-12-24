"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ImagePlus, Loader2, Save, X } from "lucide-react";
import { Field } from "@/components/admin/ui";
import { MediaPickerModal } from "@/components/admin/MediaPickerModal";
import { apiRequest, ApiClientError, extractErrorList } from "@/lib/client-api";
import type { SiteSettings } from "@/lib/settings";

type MediaField = "brand.logoMediaId" | "seo.ogMediaId";

export function SettingsForm({
  settings: initial,
  canWrite,
}: {
  settings: SiteSettings;
  canWrite: boolean;
}) {
  const router = useRouter();
  const [form, setForm] = useState<SiteSettings>(initial);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [picker, setPicker] = useState<MediaField | null>(null);

  function setField(section: keyof SiteSettings, key: string, value: string | null) {
    setForm((prev) => ({ ...prev, [section]: { ...prev[section], [key]: value } }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !canWrite) return;
    setBusy(true);
    setErrors([]);
    setNotice("");
    try {
      const data = await apiRequest<{ settings: SiteSettings }>("/api/admin/settings", { method: "PUT", body: form });
      setForm(data.settings);
      setNotice("تنظیمات سایت ذخیره شد و در صفحه‌های عمومی اعمال می‌شود.");
      router.refresh();
    } catch (err) {
      const list = err instanceof ApiClientError ? extractErrorList(err.details) : [];
      setErrors(list.length ? list : [err instanceof Error ? err.message : "ذخیره تنظیمات ناموفق بود."]);
    } finally {
      setBusy(false);
    }
  }

  const pickerValue = picker === "brand.logoMediaId" ? form.brand.logoMediaId : picker === "seo.ogMediaId" ? form.seo.ogMediaId : null;

  return (
    <form onSubmit={save} className="pb-24">
      {notice && (
        <div role="status" className="mb-5 flex items-center gap-2 rounded-[4px] border border-moss/35 bg-moss/[0.08] px-4 py-3 text-sm text-moss">
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" /> {notice}
        </div>
      )}
      {errors.length > 0 && (
        <div role="alert" className="mb-5 rounded-[4px] border border-[#b42318]/30 bg-[#b42318]/[0.06] px-4 py-3 text-xs leading-6 text-[#8f1b12]">
          {errors.map((e, i) => <p key={i}>{e}</p>)}
        </div>
      )}
      {!canWrite && (
        <div className="mb-5 rounded-[4px] border border-[#b26a00]/35 bg-[#b26a00]/[0.08] px-4 py-3 text-xs leading-6 text-[#7a4a00]">
          فقط مدیر کل می‌تواند تنظیمات سایت را تغییر دهد. شما در حالت مشاهده هستید.
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-8">
          <section className="card-surface p-4 md:p-5">
            <h2 className="font-display text-lg font-bold">هویت برند</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="نام فارسی برند" htmlFor="s-nameFa">
                <input id="s-nameFa" value={form.brand.nameFa} onChange={(e) => setField("brand", "nameFa", e.target.value)} maxLength={120} disabled={!canWrite} className="input-base" />
              </Field>
              <Field label="نام انگلیسی" htmlFor="s-nameEn">
                <input id="s-nameEn" value={form.brand.nameEn} onChange={(e) => setField("brand", "nameEn", e.target.value)} maxLength={120} dir="ltr" disabled={!canWrite} className="input-base text-start" />
              </Field>
              <Field label="شعار برند" htmlFor="s-tagline" className="sm:col-span-2">
                <input id="s-tagline" value={form.brand.tagline} onChange={(e) => setField("brand", "tagline", e.target.value)} maxLength={200} disabled={!canWrite} className="input-base" />
              </Field>
              <Field label="جایگاه‌یابی" htmlFor="s-positioning" className="sm:col-span-2">
                <input id="s-positioning" value={form.brand.positioning} onChange={(e) => setField("brand", "positioning", e.target.value)} maxLength={200} dir="ltr" disabled={!canWrite} className="input-base text-start" />
              </Field>
              <Field label="معرفی کوتاه برند" htmlFor="s-description" className="sm:col-span-2">
                <textarea id="s-description" value={form.brand.description} onChange={(e) => setField("brand", "description", e.target.value)} rows={3} maxLength={600} disabled={!canWrite} className="input-base resize-y" />
              </Field>
              <Field label="لوگوی سفارشی (اختیاری)" htmlFor="s-logo-btn" hint="اگر خالی باشد، نشان تایپوگرافیک همیار نمایش داده می‌شود." className="sm:col-span-2">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="grid h-16 w-28 place-items-center overflow-hidden rounded-[3px] border border-line bg-paper-2" id="s-logo-btn">
                    {form.brand.logoMediaId ? (
                      <img src={`/api/media/${form.brand.logoMediaId}/file`} alt="پیش‌نمایش لوگو" className="h-full w-full object-contain p-1" />
                    ) : (
                      <span className="text-[0.65rem] text-muted">بدون لوگو</span>
                    )}
                  </span>
                  {canWrite && (
                    <>
                      <button type="button" onClick={() => setPicker("brand.logoMediaId")} className="inline-flex min-h-9 items-center gap-1.5 rounded-[2px] border border-line bg-cream px-3 text-[0.72rem] font-semibold hover:border-ink">
                        <ImagePlus className="size-3.5" aria-hidden="true" /> {form.brand.logoMediaId ? "تغییر لوگو" : "انتخاب از کتابخانه"}
                      </button>
                      {form.brand.logoMediaId && (
                        <button type="button" onClick={() => setField("brand", "logoMediaId", null)} className="inline-flex min-h-9 items-center gap-1 rounded-[2px] px-2 text-[0.7rem] font-medium text-[#b42318] hover:bg-[#b42318]/10">
                          <X className="size-3.5" aria-hidden="true" /> حذف
                        </button>
                      )}
                    </>
                  )}
                </div>
              </Field>
            </div>
          </section>

          <section className="card-surface p-4 md:p-5">
            <h2 className="font-display text-lg font-bold">اطلاعات تماس</h2>
            <p className="mt-1 text-[0.7rem] text-muted">فقط اطلاعات واقعی و تأییدشده را وارد کنید. اطلاعات فعلی این نسخه نمونه است.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="تلفن" htmlFor="s-phone">
                <input id="s-phone" value={form.contact.phone} onChange={(e) => setField("contact", "phone", e.target.value)} maxLength={60} dir="ltr" disabled={!canWrite} className="input-base text-start" />
              </Field>
              <Field label="ایمیل" htmlFor="s-email">
                <input id="s-email" type="email" value={form.contact.email} onChange={(e) => setField("contact", "email", e.target.value)} maxLength={160} dir="ltr" disabled={!canWrite} className="input-base text-start" />
              </Field>
              <Field label="نشانی" htmlFor="s-address" className="sm:col-span-2">
                <input id="s-address" value={form.contact.address} onChange={(e) => setField("contact", "address", e.target.value)} maxLength={300} disabled={!canWrite} className="input-base" />
              </Field>
              <Field label="ساعات کاری" htmlFor="s-hours" className="sm:col-span-2">
                <input id="s-hours" value={form.contact.workingHours} onChange={(e) => setField("contact", "workingHours", e.target.value)} maxLength={200} disabled={!canWrite} className="input-base" />
              </Field>
            </div>
          </section>

          <section className="card-surface p-4 md:p-5">
            <h2 className="font-display text-lg font-bold">شبکه‌های اجتماعی</h2>
            <p className="mt-1 text-[0.7rem] text-muted">فقط لینک‌هایی که واقعاً فعال هستند را وارد کنید؛ فیلد خالی در سایت نمایش داده نمی‌شود.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {([
                ["instagram", "اینستاگرام"],
                ["linkedin", "لینکدین"],
                ["telegram", "تلگرام"],
                ["x", "ایکس (توییتر)"],
              ] as const).map(([key, label]) => (
                <Field key={key} label={label} htmlFor={`s-${key}`}>
                  <input id={`s-${key}`} value={form.socials[key]} onChange={(e) => setField("socials", key, e.target.value)} maxLength={300} dir="ltr" placeholder="https://" disabled={!canWrite} className="input-base text-start" />
                </Field>
              ))}
            </div>
          </section>

          <section className="card-surface p-4 md:p-5">
            <h2 className="font-display text-lg font-bold">فوتر سایت</h2>
            <div className="mt-4 space-y-4">
              <Field label="متن معرفی در فوتر" htmlFor="s-footer-about">
                <textarea id="s-footer-about" value={form.footer.about} onChange={(e) => setField("footer", "about", e.target.value)} rows={3} maxLength={500} disabled={!canWrite} className="input-base resize-y" />
              </Field>
              <Field label="یادداشت پایین فوتر" htmlFor="s-footer-note">
                <input id="s-footer-note" value={form.footer.note} onChange={(e) => setField("footer", "note", e.target.value)} maxLength={300} disabled={!canWrite} className="input-base" />
              </Field>
            </div>
          </section>

          <section className="card-surface p-4 md:p-5">
            <h2 className="font-display text-lg font-bold">سئوی پیش‌فرض</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="عنوان پیش‌فرض" htmlFor="s-seo-title" className="sm:col-span-2">
                <input id="s-seo-title" value={form.seo.defaultTitle} onChange={(e) => setField("seo", "defaultTitle", e.target.value)} maxLength={180} disabled={!canWrite} className="input-base" />
              </Field>
              <Field label="الگوی عنوان صفحات" htmlFor="s-seo-template" hint="از %s برای عنوان صفحه استفاده کنید. مثال: %s | همیار">
                <input id="s-seo-template" value={form.seo.titleTemplate} onChange={(e) => setField("seo", "titleTemplate", e.target.value)} maxLength={80} disabled={!canWrite} className="input-base" />
              </Field>
              <Field label="کلیدواژه‌ها (با ویرگول جدا کنید)" htmlFor="s-seo-keywords">
                <input id="s-seo-keywords" value={form.seo.keywords} onChange={(e) => setField("seo", "keywords", e.target.value)} maxLength={400} disabled={!canWrite} className="input-base" />
              </Field>
              <Field label="توضیح پیش‌فرض" htmlFor="s-seo-desc" className="sm:col-span-2">
                <textarea id="s-seo-desc" value={form.seo.defaultDescription} onChange={(e) => setField("seo", "defaultDescription", e.target.value)} rows={3} maxLength={320} disabled={!canWrite} className="input-base resize-y" />
              </Field>
              <Field label="تصویر اشتراک‌گذاری پیش‌فرض (Open Graph)" htmlFor="s-og-btn" className="sm:col-span-2">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="block h-16 w-28 overflow-hidden rounded-[3px] border border-line bg-paper-2" id="s-og-btn">
                    {form.seo.ogMediaId ? (
                      <img src={`/api/media/${form.seo.ogMediaId}/file`} alt="پیش‌نمایش تصویر اشتراک‌گذاری" className="h-full w-full object-cover" />
                    ) : (
                      <span className="grid h-full w-full place-items-center text-[0.65rem] text-muted">بدون تصویر</span>
                    )}
                  </span>
                  {canWrite && (
                    <>
                      <button type="button" onClick={() => setPicker("seo.ogMediaId")} className="inline-flex min-h-9 items-center gap-1.5 rounded-[2px] border border-line bg-cream px-3 text-[0.72rem] font-semibold hover:border-ink">
                        <ImagePlus className="size-3.5" aria-hidden="true" /> {form.seo.ogMediaId ? "تغییر تصویر" : "انتخاب از کتابخانه"}
                      </button>
                      {form.seo.ogMediaId && (
                        <button type="button" onClick={() => setField("seo", "ogMediaId", null)} className="inline-flex min-h-9 items-center gap-1 rounded-[2px] px-2 text-[0.7rem] font-medium text-[#b42318] hover:bg-[#b42318]/10">
                          <X className="size-3.5" aria-hidden="true" /> حذف
                        </button>
                      )}
                    </>
                  )}
                </div>
              </Field>
            </div>
          </section>
        </div>

        <div className="space-y-5 xl:col-span-4">
          <section className="card-surface p-4 md:p-5">
            <h2 className="font-display text-lg font-bold">پیام‌ها و فرم‌ها</h2>
            <div className="mt-4 space-y-4">
              <Field label="پیام موفقیت فرم‌ها" htmlFor="s-forms-success">
                <textarea id="s-forms-success" value={form.forms.successMessage} onChange={(e) => setField("forms", "successMessage", e.target.value)} rows={3} maxLength={400} disabled={!canWrite} className="input-base resize-y" />
              </Field>
              <Field label="متن معرفی صفحه مشاوره" htmlFor="s-forms-intro">
                <textarea id="s-forms-intro" value={form.forms.consultationIntro} onChange={(e) => setField("forms", "consultationIntro", e.target.value)} rows={5} maxLength={800} disabled={!canWrite} className="input-base resize-y" />
              </Field>
            </div>
          </section>

          <section className="card-surface p-4 md:p-5">
            <h2 className="font-display text-lg font-bold">سامانه‌های خارجی</h2>
            <ul className="mt-3 space-y-2 text-[0.72rem] leading-6 text-muted">
              <li className="flex items-start gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-[#b26a00]" aria-hidden="true" /> ارسال ایمیل خودکار: پیکربندی نشده</li>
              <li className="flex items-start gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-[#b26a00]" aria-hidden="true" /> ارسال پیامک: پیکربندی نشده</li>
              <li className="flex items-start gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-moss" aria-hidden="true" /> ذخیره‌سازی فایل: محلی (قابل ارتقا به S3)</li>
            </ul>
            <p className="mt-3 text-[0.68rem] leading-6 text-muted">فرم‌های عمومی اطلاعات را در پایگاه داده ذخیره می‌کنند و در بخش «سرنخ‌ها» قابل پیگیری هستند.</p>
          </section>
        </div>
      </div>

      {canWrite && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-4 py-3 backdrop-blur-md lg:mr-64">
          <div className="mx-auto flex max-w-[1400px] items-center gap-3">
            <button type="submit" disabled={busy} className="inline-flex min-h-10 items-center gap-2 rounded-[2px] bg-signal px-5 text-xs font-semibold text-white hover:bg-signal-dark disabled:opacity-50">
              {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Save className="size-4" aria-hidden="true" />} ذخیره تنظیمات
            </button>
            <span className="ms-auto hidden text-xs text-muted sm:inline">تغییرات پس از ذخیره در همه صفحه‌ها اعمال می‌شود.</span>
          </div>
        </div>
      )}

      <MediaPickerModal
        open={Boolean(picker)}
        onClose={() => setPicker(null)}
        multiple={false}
        title="انتخاب تصویر"
        onSelect={(assets) => {
          if (!picker || !assets[0]) return;
          if (picker === "brand.logoMediaId") setField("brand", "logoMediaId", assets[0].id);
          else setField("seo", "ogMediaId", assets[0].id);
        }}
      />
      {picker && pickerValue === null && <span className="sr-only" aria-live="polite">انتخابگر تصویر باز است</span>}
    </form>
  );
}
