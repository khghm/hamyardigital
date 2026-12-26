"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  FileText,
  ImagePlus,
  Loader2,
  Save,
  Send,
  Star,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { PRODUCT_ORIGINS, PRODUCT_TYPES, type ProductType } from "@/lib/constants";
import { TYPE_FORM_CONFIG, getImageRoleLabel, type FieldDef, type MediaSlot } from "@/lib/portfolio";
import { apiRequest, ApiClientError, extractErrorList } from "@/lib/client-api";
import type { MediaView, UploadedAsset } from "@/lib/media-view";
import { MediaUploader } from "@/components/admin/MediaUploader";
import { MediaPickerModal } from "@/components/admin/MediaPickerModal";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { Field, StatusPill } from "@/components/admin/ui";
import { toFa } from "@/lib/format";

export type ProductFormIndustry = { id: string; name: string };

export type ProductFormImage = {
  mediaId: string;
  role: string;
  title: string | null;
  caption: string | null;
  alt: string | null;
  device: string | null;
  media: { id: string; mimeType: string; width: number | null; height: number | null; alt: string | null; title: string | null };
};

export type ProductFormInitial = {
  id: string;
  slug: string;
  title: string;
  type: string;
  origin: string;
  status: string;
  industryId: string | null;
  summary: string;
  description: string;
  siteUrl: string | null;
  clientName: string | null;
  year: number | null;
  featured: boolean;
  sortOrder: number;
  accent: string | null;
  content: Record<string, unknown>;
  seoTitle: string | null;
  seoDescription: string | null;
  images: ProductFormImage[];
};

type ImageItem = {
  key: string;
  mediaId: string;
  url: string;
  mimeType: string;
  width: number | null;
  height: number | null;
  role: string;
  title: string;
  caption: string;
  alt: string;
  device: string;
};

const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2));

function isListField(f: FieldDef) {
  return f.type === "list" || f.type === "lines";
}

export function ProductForm({
  product,
  industries,
  defaultType,
  justCreated = false,
  justPublished = false,
}: {
  product?: ProductFormInitial | null;
  industries: ProductFormIndustry[];
  defaultType?: string;
  justCreated?: boolean;
  justPublished?: boolean;
}) {
  const router = useRouter();
  const isEdit = Boolean(product);
  const [type, setType] = useState<ProductType | "">((product?.type as ProductType) || (defaultType as ProductType) || "");
  const [step, setStep] = useState<"type" | "form">(product || defaultType ? "form" : "type");

  // Core fields
  const [title, setTitle] = useState(product?.title || "");
  const [slug, setSlug] = useState(product?.slug || "");
  const [origin, setOrigin] = useState(product?.origin || "concept");
  const [industryId, setIndustryId] = useState(product?.industryId || "");
  const [summary, setSummary] = useState(product?.summary || "");
  const [description, setDescription] = useState(product?.description || "");
  const [siteUrl, setSiteUrl] = useState(product?.siteUrl || "");
  const [clientName, setClientName] = useState(product?.clientName || "");
  const [year, setYear] = useState(product?.year ? String(product.year) : "2026");
  const [featured, setFeatured] = useState(product?.featured || false);
  const [sortOrder, setSortOrder] = useState(String(product?.sortOrder ?? 0));
  const [accent, setAccent] = useState(product?.accent || "");
  const [seoTitle, setSeoTitle] = useState(product?.seoTitle || "");
  const [seoDescription, setSeoDescription] = useState(product?.seoDescription || "");
  const [status, setStatus] = useState(product?.status || "draft");
  const [savedId, setSavedId] = useState(product?.id || "");
  const [savedSlug, setSavedSlug] = useState(product?.slug || "");

  const [contentText, setContentText] = useState<Record<string, string>>(() => {
    const out: Record<string, string> = {};
    const raw = product?.content || {};
    for (const [k, v] of Object.entries(raw)) {
      if (Array.isArray(v)) out[k] = v.join("\n");
      else if (v !== null && v !== undefined) out[k] = String(v);
    }
    return out;
  });

  const [images, setImages] = useState<ImageItem[]>(() =>
    (product?.images || []).map((img) => ({
      key: uid(),
      mediaId: img.mediaId,
      url: `/api/media/${img.mediaId}/file`,
      mimeType: img.media.mimeType,
      width: img.media.width,
      height: img.media.height,
      role: img.role,
      title: img.title || "",
      caption: img.caption || "",
      alt: img.alt || "",
      device: img.device || "",
    })),
  );

  const [busy, setBusy] = useState<"" | "save" | "publish" | "status" | "delete">("");
  const [errors, setErrors] = useState<string[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState(
    justPublished
      ? "تغییرات ذخیره و پروژه منتشر شد."
      : justCreated
        ? "پیش‌نویس پروژه ذخیره شد. تصاویر و اطلاعات را کامل کنید و سپس منتشر کنید."
        : "",
  );
  const [showErrorsModal, setShowErrorsModal] = useState(false);
  const [pickerSlot, setPickerSlot] = useState<MediaSlot | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const config = useMemo(() => (type ? TYPE_FORM_CONFIG[type as ProductType] : null), [type]);

  useEffect(() => {
    if (!savedId) return;
    try {
      const raw = sessionStorage.getItem(`hamyar:publish-errors:${savedId}`);
      if (raw) {
        const list = JSON.parse(raw) as string[];
        sessionStorage.removeItem(`hamyar:publish-errors:${savedId}`);
        if (Array.isArray(list) && list.length) {
          setErrors(list);
          setShowErrorsModal(true);
        }
      }
    } catch {
      /* ignore */
    }
  }, [savedId]);

  function scrollTop() {
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function setContent(name: string, value: string) {
    setContentText((prev) => ({ ...prev, [name]: value }));
  }

  function addAssets(assets: (UploadedAsset | MediaView)[], slot: MediaSlot) {
    const next: ImageItem[] = assets.map((a) => ({
      key: uid(),
      mediaId: a.id,
      url: a.url,
      mimeType: a.mimeType,
      width: a.width,
      height: a.height,
      role: slot.role,
      title: a.title || slot.label,
      caption: "",
      alt: a.alt || slot.label,
      device: slot.device || "",
    }));
    setImages((prev) => {
      let merged = [...prev, ...next];
      if (slot.role === "cover" || slot.role === "catalog_cover") {
        // newest cover becomes the single cover; older covers are demoted
        const coverRole = slot.role;
        let found = false;
        merged = merged.map((img) => {
          if (img.role !== coverRole) return img;
          if (!found && next.some((n) => n.key === img.key)) {
            found = true;
            return img;
          }
          return { ...img, role: "product_gallery" };
        });
      }
      return merged;
    });
  }

  function updateImage(key: string, patch: Partial<ImageItem>) {
    setImages((prev) => prev.map((img) => (img.key === key ? { ...img, ...patch } : img)));
  }

  function removeImage(key: string) {
    setImages((prev) => prev.filter((img) => img.key !== key));
  }

  function moveImage(key: string, dir: -1 | 1) {
    setImages((prev) => {
      const index = prev.findIndex((i) => i.key === key);
      if (index < 0) return prev;
      const role = prev[index].role;
      let target = index + dir;
      while (target >= 0 && target < prev.length && prev[target].role !== role) target += dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function setAsCover(key: string) {
    if (!type) return;
    const coverRole = type === "digital_catalog" ? "catalog_cover" : "cover";
    setImages((prev) =>
      prev.map((img) => {
        if (img.key === key) return { ...img, role: coverRole };
        if (img.role === coverRole) return { ...img, role: "product_gallery" };
        return img;
      }),
    );
  }

  function orderedImages(): ImageItem[] {
    if (!config) return images;
    const slotRoleOrder: string[] = config.mediaSlots.map((s) => s.role);
    const result: ImageItem[] = [];
    for (const role of slotRoleOrder) {
      for (const img of images) if (img.role === role) result.push(img);
    }
    for (const img of images) if (!slotRoleOrder.includes(img.role)) result.push(img);
    return result;
  }

  function buildPayload() {
    if (!type || !config) throw new Error("نوع محصول انتخاب نشده است.");
    const fieldDefs = config.sections.flatMap((s) => s.fields);
    const content: Record<string, unknown> = {};
    for (const f of fieldDefs) {
      if (f.name === "siteUrl") continue;
      const raw = contentText[f.name];
      if (raw === undefined) continue;
      if (isListField(f)) {
        const list = raw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
        if (list.length) content[f.name] = list;
      } else if (f.type === "number") {
        const n = Number(raw);
        if (raw !== "" && Number.isFinite(n)) content[f.name] = n;
      } else if (raw.trim()) {
        content[f.name] = raw.trim();
      }
    }
    const ordered = orderedImages();
    return {
      title: title.trim(),
      slug: slug.trim() || null,
      type,
      origin,
      industryId: industryId || null,
      summary: summary.trim(),
      description: description.trim(),
      siteUrl: siteUrl.trim() || null,
      clientName: clientName.trim() || null,
      year: year.trim() ? Number(year) : null,
      featured,
      sortOrder: Number(sortOrder) || 0,
      accent: accent.trim() || null,
      content,
      seoTitle: seoTitle.trim(),
      seoDescription: seoDescription.trim(),
      images: ordered.map((img, index) => ({
        mediaId: img.mediaId,
        role: img.role,
        title: img.title.trim() || null,
        caption: img.caption.trim() || null,
        alt: img.alt.trim() || null,
        device: img.device || null,
        sortOrder: index,
      })),
    };
  }

  function validateClient(): boolean {
    const fe: Record<string, string> = {};
    if (title.trim().length < 2) fe.title = "عنوان پروژه را وارد کنید.";
    if (summary.trim().length < 10) fe.summary = "خلاصه باید حداقل ۱۰ کاراکتر باشد.";
    if (!type) fe.type = "نوع محصول را انتخاب کنید.";
    if (siteUrl.trim() && !/^https?:\/\/[^\s]+$/i.test(siteUrl.trim())) fe.siteUrl = "آدرس باید با http:// یا https:// شروع شود.";
    if (accent.trim() && !/^#[0-9a-fA-F]{3,8}$/.test(accent.trim())) fe.accent = "کد رنگ هگز معتبر وارد کنید (مثلاً #f3efe6).";
    setFieldErrors(fe);
    if (Object.keys(fe).length) {
      scrollTop();
      return false;
    }
    return true;
  }

  async function saveCore(): Promise<{ id: string; slug: string; status: string } | null> {
    const payload = buildPayload();
    if (savedId) {
      const data = await apiRequest<{ product: { id: string; slug: string; status: string } }>(`/api/admin/portfolio/${savedId}`, { method: "PATCH", body: payload });
      return data.product;
    }
    const data = await apiRequest<{ product: { id: string; slug: string; status: string } }>("/api/admin/portfolio", { method: "POST", body: payload });
    return data.product;
  }

  function handleError(err: unknown) {
    if (err instanceof ApiClientError) {
      setErrors([err.message]);
      const list = extractErrorList(err.details);
      if (list.length) {
        setErrors(list);
        setShowErrorsModal(true);
      } else {
        scrollTop();
      }
    } else {
      setErrors([err instanceof Error ? err.message : "خطای غیرمنتظره رخ داد."]);
      scrollTop();
    }
  }

  async function onSave(publish: boolean) {
    if (busy) return;
    setNotice("");
    setErrors([]);
    if (!validateClient()) return;
    setBusy(publish ? "publish" : "save");
    try {
      const saved = await saveCore();
      if (!saved) return;
      const wasNew = !savedId;
      setSavedId(saved.id);
      setSavedSlug(saved.slug);
      setStatus(saved.status);
      if (!publish && wasNew) {
        // Do not call router.refresh() right after replace: the refresh targets the old route and can cancel the transition.
        router.replace(`/admin/portfolio/${saved.id}?created=1`);
        return;
      }
      if (publish) {
        try {
          const res = await apiRequest<{ product: { status: string; slug: string } }>(`/api/admin/portfolio/${saved.id}/publish`, { method: "POST" });
          setStatus(res.product.status);
          setSavedSlug(res.product.slug);
          setNotice("تغییرات ذخیره و پروژه منتشر شد.");
          // A new product moves to its edit URL with ?published=1 so the success notice survives the remount.
          if (wasNew) router.replace(`/admin/portfolio/${saved.id}?published=1`);
          else router.refresh();
        } catch (pubErr) {
          if (wasNew) {
            // freshly created: go to edit page and surface publish errors there
            const list = pubErr instanceof ApiClientError ? extractErrorList(pubErr.details) : [];
            try {
              sessionStorage.setItem(`hamyar:publish-errors:${saved.id}`, JSON.stringify(list.length ? list : [pubErr instanceof Error ? pubErr.message : "انتشار ناموفق بود."]));
            } catch { /* ignore */ }
            router.replace(`/admin/portfolio/${saved.id}?created=1`);
            return;
          }
          throw pubErr;
        }
      } else {
        setNotice("تغییرات ذخیره شد.");
        router.refresh();
      }
    } catch (err) {
      handleError(err);
    } finally {
      setBusy("");
    }
  }

  async function changeStatus(next: "draft" | "archived") {
    if (!savedId || busy) return;
    setBusy("status");
    setNotice("");
    setErrors([]);
    try {
      await apiRequest(`/api/admin/portfolio/${savedId}/status`, { method: "POST", body: { status: next } });
      setStatus(next);
      setNotice(next === "archived" ? "پروژه بایگانی شد." : "انتشار پروژه لغو شد و به پیش‌نویس برگشت.");
      router.refresh();
    } catch (err) {
      handleError(err);
    } finally {
      setBusy("");
    }
  }

  async function onDelete() {
    if (!savedId) return;
    setBusy("delete");
    try {
      await apiRequest(`/api/admin/portfolio/${savedId}`, { method: "DELETE" });
      router.push("/admin/portfolio");
      router.refresh();
    } catch (err) {
      handleError(err);
      setBusy("");
    }
  }

  /* ------------------------- Type selection step ------------------------- */
  if (step === "type" || !config) {
    return (
      <div>
        <div className="mb-6 rounded-[4px] border border-line bg-cream p-5">
          <p className="eyebrow">گام اول</p>
          <h1 className="mt-2 font-display text-2xl font-bold">چه نوع محصول دیجیتالی می‌سازید؟</h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
            فرم، فیلدهای روایت پروژه و جایگاه‌های تصویری بر اساس نوع محصول تغییر می‌کند. مثال: وب‌سایت به تصویر شاخص، نمای دسکتاپ، نمای موبایل و حداقل سه صفحه داخلی نیاز دارد؛ کاتالوگ به جلد، صفحات داخلی و PDF.
          </p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {PRODUCT_TYPES.map((t) => (
            <li key={t.value}>
              <button
                type="button"
                onClick={() => { setType(t.value); setStep("form"); }}
                className="group flex h-full w-full flex-col rounded-[4px] border border-line bg-paper p-5 text-start transition-all hover:border-ink hover:shadow-[var(--shadow-lift)]"
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-display text-lg font-bold group-hover:text-signal">{t.label}</span>
                  <ImagePlus className="size-4 text-muted group-hover:text-signal" aria-hidden="true" />
                </span>
                <span className="mt-2 text-xs leading-6 text-muted">{TYPE_FORM_CONFIG[t.value].tagline}</span>
                <span className="mt-4 text-[0.68rem] font-semibold text-ink-3">
                  {TYPE_FORM_CONFIG[t.value].mediaSlots.filter((s) => s.minCount).map((s) => `${s.label} (${toFa(s.minCount!)})`).join(" · ")}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const coverRole = type === "digital_catalog" ? "catalog_cover" : "cover";
  const slotRoles: string[] = config.mediaSlots.map((s) => s.role);
  const leftover = images.filter((i) => !slotRoles.includes(i.role));
  const isPdf = (mime: string) => mime === "application/pdf";

  const renderCard = (img: ImageItem, slot?: MediaSlot) => (
    <li key={img.key} className="rounded-[4px] border border-line bg-cream p-3">
      <div className="flex gap-3">
        <div className="relative h-24 w-36 shrink-0 overflow-hidden rounded-[3px] border border-line bg-paper-2">
          {isPdf(img.mimeType) ? (
            <span className="grid h-full w-full place-items-center text-muted"><FileText className="size-7" aria-hidden="true" /></span>
          ) : (
            <img src={img.url} alt={img.alt || img.title || "پیش‌نمایش"} className="h-full w-full object-cover object-top" loading="lazy" />
          )}
          {img.role === coverRole && (
            <span className="absolute start-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-ink/85 px-2 py-0.5 text-[0.6rem] text-cream">
              <Star className="size-2.5" aria-hidden="true" /> شاخص
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <label htmlFor={`img-title-${img.key}`} className="label-base !mb-1 !text-[0.68rem]">عنوان تصویر</label>
              <input id={`img-title-${img.key}`} value={img.title} onChange={(e) => updateImage(img.key, { title: e.target.value })} className="input-base !py-1.5 !text-xs" placeholder="مثلاً صفحه خدمات" />
            </div>
            <div>
              <label htmlFor={`img-alt-${img.key}`} className="label-base !mb-1 !text-[0.68rem]">متن جایگزین (Alt)</label>
              <input id={`img-alt-${img.key}`} value={img.alt} onChange={(e) => updateImage(img.key, { alt: e.target.value })} className="input-base !py-1.5 !text-xs" placeholder="توضیح تصویر برای صفحه‌خوان و سئو" />
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <label htmlFor={`img-role-${img.key}`} className="label-base !mb-1 !text-[0.68rem]">نقش تصویر</label>
              <select
                id={`img-role-${img.key}`}
                value={img.role}
                onChange={(e) => updateImage(img.key, { role: e.target.value, device: config.mediaSlots.find((s) => s.role === e.target.value)?.device || "" })}
                className="input-base !py-1.5 !text-xs"
              >
                {!slotRoles.includes(img.role) && <option value={img.role}>{getImageRoleLabel(img.role)}</option>}
                {config.mediaSlots.map((s) => (
                  <option key={s.role} value={s.role}>{s.label}</option>
                ))}
                <option value="product_gallery">گالری محصول</option>
              </select>
            </div>
            <div>
              <label htmlFor={`img-caption-${img.key}`} className="label-base !mb-1 !text-[0.68rem]">توضیح زیر تصویر (اختیاری)</label>
              <input id={`img-caption-${img.key}`} value={img.caption} onChange={(e) => updateImage(img.key, { caption: e.target.value })} className="input-base !py-1.5 !text-xs" placeholder="توضیح کوتاه نمایش در گالری" />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" onClick={() => moveImage(img.key, -1)} className="grid size-8 place-items-center rounded-[2px] border border-line bg-paper hover:border-ink" aria-label="انتقال به بالا" title="انتقال به بالا">
              <ArrowUp className="size-3.5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => moveImage(img.key, 1)} className="grid size-8 place-items-center rounded-[2px] border border-line bg-paper hover:border-ink" aria-label="انتقال به پایین" title="انتقال به پایین">
              <ArrowDown className="size-3.5" aria-hidden="true" />
            </button>
            {img.role !== coverRole && type !== "digital_catalog" && type !== "digital_business_card" && (
              <button type="button" onClick={() => setAsCover(img.key)} className="inline-flex min-h-8 items-center gap-1 rounded-[2px] border border-line bg-paper px-2.5 text-[0.68rem] font-semibold hover:border-ink">
                <Star className="size-3" aria-hidden="true" /> انتخاب به‌عنوان تصویر شاخص
              </button>
            )}
            <button type="button" onClick={() => removeImage(img.key)} className="inline-flex min-h-8 items-center gap-1 rounded-[2px] border border-line bg-paper px-2.5 text-[0.68rem] font-semibold text-[#b42318] hover:border-[#b42318]">
              <X className="size-3" aria-hidden="true" /> حذف از پروژه
            </button>
            {slot && <span className="ms-auto text-[0.62rem] text-muted">{img.mimeType === "application/pdf" ? "PDF" : img.width && img.height ? `${toFa(img.width)}×${toFa(img.height)}` : ""}</span>}
          </div>
        </div>
      </div>
    </li>
  );

  return (
    <div ref={topRef} className="scroll-mt-24 pb-28">
      {/* Header bar */}
      <div className="mb-5 flex flex-col gap-3 border-b border-line pb-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow">{isEdit ? "ویرایش محصول دیجیتال" : "ایجاد نمونه‌کار جدید"}</p>
          <h1 className="mt-2 font-display text-2xl font-bold md:text-[1.8rem]">{title || "محصول بدون عنوان"}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusPill status={status} />
            <span className="chip">{PRODUCT_TYPES.find((t) => t.value === type)?.label}</span>
            <span className="chip">{PRODUCT_ORIGINS.find((o) => o.value === origin)?.label}</span>
            {savedSlug && <span className="text-[0.68rem] text-muted" dir="ltr">/portfolio/{savedSlug}</span>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {status === "published" && savedSlug && (
            <Link href={`/portfolio/${savedSlug}`} target="_blank" className="inline-flex min-h-9 items-center gap-1.5 rounded-[2px] border border-line bg-cream px-3 text-xs font-semibold hover:border-ink">
              <ExternalLink className="size-3.5" aria-hidden="true" /> مشاهده در سایت
            </Link>
          )}
          {isEdit && savedId && (
            <ConfirmButton
              title="حذف محصول دیجیتال"
              description="این محصول و اتصال تصاویر آن حذف می‌شود. فایل‌های رسانه در کتابخانه باقی می‌مانند. این عملیات قابل بازگشت نیست."
              confirmLabel="حذف قطعی پروژه"
              onConfirm={onDelete}
              trigger={<><Trash2 className="size-3.5" aria-hidden="true" /> حذف پروژه</>}
              triggerClassName="inline-flex min-h-9 items-center gap-1.5 rounded-[2px] border border-[#b42318]/30 px-3 text-xs font-semibold text-[#b42318] hover:bg-[#b42318]/[0.06]"
            />
          )}
        </div>
      </div>

      {notice && (
        <div role="status" className="mb-5 flex items-center gap-2 rounded-[4px] border border-moss/35 bg-moss/[0.08] px-4 py-3 text-sm text-moss">
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" /> {notice}
        </div>
      )}
      {errors.length > 0 && (
        <div role="alert" className="mb-5 rounded-[4px] border border-[#b42318]/35 bg-[#b42318]/[0.06] px-4 py-3.5">
          <p className="flex items-center gap-2 text-sm font-bold text-[#8f1b12]"><AlertCircle className="size-4" aria-hidden="true" /> لطفاً این موارد را بررسی کنید</p>
          <ul className="mt-2 list-disc space-y-1 pe-5 text-xs leading-6 text-[#8f1b12]">
            {errors.map((e, i) => <li key={i}>{e}</li>)}
          </ul>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          {/* Basic info */}
          <section className="card-surface p-4 md:p-5">
            <h2 className="font-display text-lg font-bold">اطلاعات اصلی</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="عنوان پروژه" htmlFor="p-title" required error={fieldErrors.title} className="sm:col-span-2">
                <input id="p-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} className="input-base" placeholder="مثلاً وب‌سایت استودیو معماری آرکا" />
              </Field>
              <Field label="نامک (Slug)" htmlFor="p-slug" error={fieldErrors.slug} hint="در آدرس صفحه استفاده می‌شود؛ خالی بگذارید تا از عنوان ساخته شود.">
                <input id="p-slug" value={slug} onChange={(e) => setSlug(e.target.value)} className="input-base text-start" dir="ltr" placeholder="arka-architecture" />
              </Field>
              <Field label="نوع محصول" htmlFor="p-type" required hint="با تغییر نوع، فیلدها و جایگاه‌های تصویری عوض می‌شوند.">
                <select
                  id="p-type"
                  value={type}
                  onChange={(e) => {
                    const next = e.target.value as ProductType;
                    setType(next);
                    if (next === "digital_catalog" && images.some((i) => i.role === "cover")) {
                      setImages((prev) => prev.map((img) => (img.role === "cover" ? { ...img, role: "catalog_cover" } : img)));
                    }
                  }}
                  className="input-base"
                >
                  {PRODUCT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </Field>
              <Field label="منشأ پروژه" htmlFor="p-origin" required hint="پروژه مفهومی هرگز به‌عنوان پروژه مشتری واقعی نمایش داده نمی‌شود.">
                <select id="p-origin" value={origin} onChange={(e) => setOrigin(e.target.value)} className="input-base">
                  {PRODUCT_ORIGINS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </Field>
              <Field label="دسته صنعت" htmlFor="p-industry" required error={fieldErrors.industryId}>
                <select id="p-industry" value={industryId} onChange={(e) => setIndustryId(e.target.value)} className="input-base">
                  <option value="">انتخاب صنعت…</option>
                  {industries.map((ind) => <option key={ind.id} value={ind.id}>{ind.name}</option>)}
                </select>
              </Field>
              <Field label="خلاصه پروژه" htmlFor="p-summary" required error={fieldErrors.summary} hint={`${toFa(summary.length)} از ۴۲۰ کاراکتر`} className="sm:col-span-2">
                <textarea id="p-summary" value={summary} onChange={(e) => setSummary(e.target.value)} rows={3} maxLength={420} className="input-base resize-y" placeholder="در دو یا سه جمله بگویید چه ساخته شد و چه ارزشی دارد." />
              </Field>
              <Field label="شرح کامل (اختیاری)" htmlFor="p-description" hint="متن تکمیلی که پایین روایت پروژه نمایش داده می‌شود." className="sm:col-span-2">
                <textarea id="p-description" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="input-base resize-y" />
              </Field>
            </div>
          </section>

          {/* Type-specific story & specs */}
          {config.sections.map((section) => (
            <section key={section.title} className="card-surface p-4 md:p-5">
              <h2 className="font-display text-lg font-bold">{section.title}</h2>
              {section.description && <p className="mt-1 text-xs text-muted">{section.description}</p>}
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {section.fields.map((f) => {
                  const id = `content-${f.name}`;
                  const value = contentText[f.name] || "";
                  const isUrl = f.type === "url";
                  if (f.name === "siteUrl") {
                    return (
                      <Field key={f.name} label={f.label} htmlFor="p-siteurl" error={fieldErrors.siteUrl} hint="نسخه آنلاین یا نمایشی محصول (اختیاری)">
                        <input id="p-siteurl" value={siteUrl} onChange={(e) => setSiteUrl(e.target.value)} dir="ltr" className="input-base text-start" placeholder="https://" />
                      </Field>
                    );
                  }
                  if (f.type === "textarea" || f.type === "lines" || f.type === "list") {
                    return (
                      <Field key={f.name} label={f.label} htmlFor={id} hint={f.help || f.placeholder} className="sm:col-span-2">
                        <textarea
                          id={id}
                          value={value}
                          onChange={(e) => setContent(f.name, e.target.value)}
                          rows={f.type === "list" || f.type === "lines" ? 4 : 3}
                          className="input-base resize-y"
                          placeholder={f.placeholder}
                        />
                      </Field>
                    );
                  }
                  return (
                    <Field key={f.name} label={f.label} htmlFor={id} hint={f.help || f.placeholder}>
                      <input
                        id={id}
                        type={f.type === "number" ? "number" : "text"}
                        value={value}
                        onChange={(e) => setContent(f.name, e.target.value)}
                        dir={isUrl ? "ltr" : undefined}
                        className={`input-base ${isUrl ? "text-start" : ""}`}
                        placeholder={f.placeholder}
                      />
                    </Field>
                  );
                })}
              </div>
              {type === "digital_business_card" && section.title === "روایت پروژه" && (
                <p className="mt-4 rounded-[3px] bg-paper-2/70 px-3 py-2 text-[0.7rem] leading-6 text-muted">
                  اطلاعات تماس واقعی در کارت نمایش داده نمی‌شود؛ لینک کارت منتشرشده را پس از انتشار در فیلد «لینک کارت منتشرشده» قرار دهید.
                </p>
              )}
            </section>
          ))}

          {/* Images */}
          <section className="card-surface p-4 md:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold">تصاویر و گالری پروژه</h2>
                <p className="mt-1 max-w-xl text-xs leading-6 text-muted">
                  تصاویر را از سیستم خود بارگذاری کنید یا از کتابخانه انتخاب کنید. برای انتشار، جایگاه‌های مشخص‌شده با «حداقل» باید تکمیل شوند.
                </p>
              </div>
              <span className="chip">{toFa(images.length)} تصویر</span>
            </div>

            <div className="mt-5 space-y-5">
              {config.mediaSlots.map((slot) => {
                const list = images.filter((i) => i.role === slot.role);
                const need = slot.minCount || 0;
                const ok = list.length >= need;
                const coverIsSlot = slot.role === "cover" || slot.role === "catalog_cover";
                // single-cover slot: only show one card (the first) if more exist under cover role
                const shown = coverIsSlot ? list.slice(0, 1) : list;
                return (
                  <div key={slot.role} data-slot={slot.role} className="rounded-[4px] border border-line bg-paper p-3 md:p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="flex flex-wrap items-center gap-2 text-sm font-bold">
                          {slot.label}
                          {need > 0 ? (
                            <span className={`rounded-full border px-2 py-0.5 text-[0.62rem] font-semibold ${ok ? "border-moss/30 bg-moss/10 text-moss" : "border-[#b26a00]/35 bg-[#b26a00]/10 text-[#8a5200]"}`}>
                              {toFa(shown.length)} از حداقل {toFa(need)}
                            </span>
                          ) : (
                            <span className="rounded-full border border-line px-2 py-0.5 text-[0.62rem] text-muted">اختیاری · {toFa(list.length)}</span>
                          )}
                        </h3>
                        <p className="mt-1 text-[0.7rem] leading-5 text-muted">{slot.hint}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <MediaUploader
                          compact
                          allowPdf={slot.role === "attachment"}
                          label="بارگذاری از سیستم"
                          onUploaded={(assets) => addAssets(assets, slot)}
                        />
                        <button
                          type="button"
                          onClick={() => setPickerSlot(slot)}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-[2px] border border-line bg-cream px-3 text-[0.72rem] font-semibold hover:border-ink"
                        >
                          <ImagePlus className="size-3.5" aria-hidden="true" /> انتخاب از کتابخانه
                        </button>
                      </div>
                    </div>
                    {(slot.role === "attachment" || slot.role === "qr_preview") && (
                      <p className="mt-2 text-[0.68rem] text-muted">
                        {slot.role === "attachment" ? "فقط فایل PDF (حداکثر ۲۰ مگابایت) پذیرفته می‌شود." : "تصویر QR را بارگذاری کنید؛ برای ساخت QR می‌توانید از ابزارهای معتبر استفاده کنید."}
                      </p>
                    )}
                    {shown.length > 0 ? (
                      <ul className="mt-3 grid gap-3 lg:grid-cols-2">{shown.map((img) => renderCard(img, slot))}</ul>
                    ) : (
                      <div className="mt-3 flex items-center gap-2 rounded-[3px] border border-dashed border-line px-3 py-3 text-[0.72rem] text-muted">
                        <UploadCloud className="size-4" aria-hidden="true" /> هنوز تصویری برای «{slot.label}» ثبت نشده است.
                      </div>
                    )}
                  </div>
                );
              })}

              {leftover.length > 0 && (
                <div className="rounded-[4px] border border-[#b26a00]/30 bg-[#b26a00]/[0.04] p-3 md:p-4">
                  <h3 className="text-sm font-bold text-[#7a4a00]">سایر تصاویر ({toFa(leftover.length)})</h3>
                  <p className="mt-1 text-[0.7rem] leading-5 text-muted">این تصاویر نقش معتبری برای نوع فعلی ندارند. نقش آن‌ها را اصلاح کنید یا حذفشان کنید.</p>
                  <ul className="mt-3 grid gap-3 lg:grid-cols-2">{leftover.map((img) => renderCard(img))}</ul>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Sidebar */}
        <div className="space-y-5 xl:col-span-4">
          <section className="card-surface p-4 md:p-5">
            <h2 className="font-display text-lg font-bold">تنظیمات نمایش</h2>
            <div className="mt-4 space-y-4">
              <label className="flex items-start gap-2.5 rounded-[3px] border border-line bg-cream px-3 py-2.5 text-sm">
                <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="mt-1 size-4 accent-[#f14b1a]" />
                <span>
                  <span className="block font-semibold">پروژه منتخب</span>
                  <span className="mt-0.5 block text-[0.7rem] leading-5 text-muted">در هیرو صفحه اصلی می‌چرخد و بالای گالری نمونه‌کارها نمایش داده می‌شود.</span>
                </span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <Field label="ترتیب نمایش" htmlFor="p-sort" hint="عدد کمتر = بالاتر">
                  <input id="p-sort" type="number" min={0} max={9999} value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className="input-base" />
                </Field>
                <Field label="سال پروژه" htmlFor="p-year">
                  <input id="p-year" type="number" min={1990} max={2100} value={year} onChange={(e) => setYear(e.target.value)} className="input-base" />
                </Field>
              </div>
              <Field label="نام کارفرما / برند (اختیاری)" htmlFor="p-client" hint="برای پروژه‌های مفهومی این فیلد را خالی بگذارید.">
                <input id="p-client" value={clientName} onChange={(e) => setClientName(e.target.value)} className="input-base" />
              </Field>
              <Field label="رنگ پس‌زمینه قاب تصویر" htmlFor="p-accent" error={fieldErrors.accent} hint="کد هگز روشن؛ مثلاً #e8e2d5">
                <div className="flex gap-2">
                  <input id="p-accent" value={accent} onChange={(e) => setAccent(e.target.value)} dir="ltr" className="input-base text-start" placeholder="#e7e0d2" />
                  <span className="size-10 shrink-0 rounded-[2px] border border-line" style={{ backgroundColor: /^#[0-9a-fA-F]{3,8}$/.test(accent) ? accent : "transparent" }} aria-hidden="true" />
                </div>
              </Field>
            </div>
          </section>

          <section className="card-surface p-4 md:p-5">
            <h2 className="font-display text-lg font-bold">سئو</h2>
            <div className="mt-4 space-y-4">
              <Field label="عنوان سئو" htmlFor="p-seotitle" hint={`${toFa(seoTitle.length)} از ۱۸۰ کاراکتر — خالی بگذارید تا عنوان پروژه استفاده شود.`}>
                <input id="p-seotitle" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} maxLength={180} className="input-base" />
              </Field>
              <Field label="توضیح متا" htmlFor="p-seodesc" hint={`${toFa(seoDescription.length)} از ۳۲۰ کاراکتر — خالی بگذارید تا خلاصه استفاده شود.`}>
                <textarea id="p-seodesc" value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} rows={3} maxLength={320} className="input-base resize-y" />
              </Field>
            </div>
          </section>

          <section className="card-surface p-4 md:p-5">
            <h2 className="font-display text-lg font-bold">وضعیت انتشار</h2>
            <p className="mt-1.5 text-xs leading-6 text-muted">
              {status === "published"
                ? "این پروژه منتشر شده است. پیش از هر تغییر، شرایط انتشار دوباره بررسی می‌شود."
                : status === "archived"
                  ? "این پروژه بایگانی است و در سایت نمایش داده نمی‌شود."
                  : "این پروژه پیش‌نویس است. برای انتشار، عنوان، خلاصه، صنعت و تصاویر ضروری باید کامل باشند."}
            </p>
            {isEdit && savedId && status === "published" && (
              <button type="button" onClick={() => changeStatus("draft")} disabled={busy !== ""} className="mt-4 inline-flex min-h-9 w-full items-center justify-center rounded-[2px] border border-line bg-cream px-3 text-xs font-semibold hover:border-ink disabled:opacity-50">
                {busy === "status" ? "در حال اعمال…" : "لغو انتشار (بازگشت به پیش‌نویس)"}
              </button>
            )}
            {isEdit && savedId && status !== "archived" && (
              <button type="button" onClick={() => changeStatus("archived")} disabled={busy !== ""} className="mt-2 inline-flex min-h-9 w-full items-center justify-center rounded-[2px] border border-line bg-cream px-3 text-xs font-semibold hover:border-ink disabled:opacity-50">
                بایگانی پروژه
              </button>
            )}
            {status === "draft" && (
              <p className="mt-3 rounded-[3px] bg-paper-2/70 px-3 py-2 text-[0.68rem] leading-5 text-muted">
                پیش‌نویس‌ها در سایت عمومی نمایش داده نمی‌شوند و در نقشه سایت قرار نمی‌گیرند.
              </p>
            )}
          </section>
        </div>
      </div>

      {/* Sticky action bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-4 py-3 backdrop-blur-md lg:mr-64">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => onSave(false)} disabled={busy !== ""} className="inline-flex min-h-10 items-center gap-2 rounded-[2px] border border-ink/25 bg-cream px-4 text-xs font-semibold hover:border-ink disabled:opacity-50">
              {busy === "save" ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Save className="size-4" aria-hidden="true" />}
              {status === "published" ? "ذخیره تغییرات" : "ذخیره پیش‌نویس"}
            </button>
            <button type="button" onClick={() => onSave(true)} disabled={busy !== ""} className="inline-flex min-h-10 items-center gap-2 rounded-[2px] bg-signal px-4 text-xs font-semibold text-white hover:bg-signal-dark disabled:opacity-50">
              {busy === "publish" ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Send className="size-4" aria-hidden="true" />}
              {status === "published" ? "ذخیره و به‌روزرسانی انتشار" : "ذخیره و انتشار"}
            </button>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted">
            <StatusPill status={status} />
            <span className="hidden sm:inline">{errors.length > 0 ? `${toFa(errors.length)} مورد نیاز به اصلاح دارد` : "تغییرات ذخیره نشده با دکمه‌های سمت راست"}</span>
          </div>
        </div>
      </div>

      {/* Media picker */}
      <MediaPickerModal
        open={Boolean(pickerSlot)}
        onClose={() => setPickerSlot(null)}
        multiple={pickerSlot?.multiple || pickerSlot?.role === "cover" || pickerSlot?.role === "catalog_cover"}
        allowPdf={pickerSlot?.role === "attachment"}
        title={pickerSlot ? `انتخاب تصویر برای «${pickerSlot.label}»` : "انتخاب از کتابخانه"}
        onSelect={(assets) => { if (pickerSlot) addAssets(assets, pickerSlot); }}
      />

      {/* Publish error dialog */}
      {showErrorsModal && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center bg-ink/55 p-4" role="dialog" aria-modal="true" aria-label="موارد نیازمند اصلاح">
          <div className="w-full max-w-lg rounded-[6px] border border-line bg-paper p-5 shadow-[var(--shadow-frame)]">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#8f1b12]">
              <AlertCircle className="size-5" aria-hidden="true" /> انتشار انجام نشد
            </h2>
            <p className="mt-1.5 text-xs leading-6 text-muted">پیش‌نویس ذخیره شد. برای انتشار، موارد زیر را تکمیل کنید:</p>
            <ul className="mt-3 list-disc space-y-1.5 rounded-[3px] border border-[#b42318]/20 bg-[#b42318]/[0.05] px-6 py-3 text-xs leading-6 text-[#8f1b12]">
              {errors.map((e, i) => <li key={i}>{e}</li>)}
            </ul>
            <div className="mt-4 flex justify-end">
              <button type="button" onClick={() => setShowErrorsModal(false)} className="inline-flex min-h-10 items-center rounded-[2px] bg-ink px-4 text-xs font-semibold text-cream hover:bg-signal">
                متوجه شدم
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
