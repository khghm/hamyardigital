"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Layers,
  Loader2,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { Field } from "@/components/admin/ui";
import { MediaPickerModal } from "@/components/admin/MediaPickerModal";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { apiRequest, ApiClientError, extractErrorList } from "@/lib/client-api";
import { toFa } from "@/lib/format";

type BlockFieldDef = {
  name: string;
  label: string;
  type: "text" | "textarea" | "number" | "media" | "mediaList" | "pairs";
  placeholder?: string;
  hint?: string;
};

type BlockDef = { label: string; description: string; fields: BlockFieldDef[] };

export const BLOCK_DEFS: Record<string, BlockDef> = {
  hero: {
    label: "Hero (سرصفحه)",
    description: "عنوان درشت، برچسب بالای آن و توضیح کوتاه",
    fields: [
      { name: "eyebrow", label: "برچسب کوچک", type: "text", placeholder: "همیار" },
      { name: "title", label: "عنوان اصلی", type: "text" },
      { name: "description", label: "توضیح", type: "textarea" },
    ],
  },
  rich_text: {
    label: "متن غنی",
    description: "تیتر + متن با Markdown سبک (## تیتر، - فهرست، **تأکید**)",
    fields: [
      { name: "title", label: "تیتر بخش", type: "text" },
      { name: "body", label: "متن", type: "textarea", hint: "HTML خام اجرا نمی‌شود؛ فقط Markdown سبک." },
    ],
  },
  image: {
    label: "تصویر",
    description: "یک تصویر از کتابخانه رسانه با متن جایگزین و توضیح",
    fields: [
      { name: "mediaId", label: "تصویر", type: "media" },
      { name: "alt", label: "متن جایگزین (Alt)", type: "text" },
      { name: "caption", label: "توضیح زیر تصویر", type: "text" },
    ],
  },
  gallery: {
    label: "گالری تصاویر",
    description: "چند تصویر از کتابخانه رسانه در یک شبکه",
    fields: [
      { name: "title", label: "تیتر گالری", type: "text" },
      { name: "mediaIds", label: "تصاویر گالری", type: "mediaList" },
    ],
  },
  video: {
    label: "ویدئو",
    description: "لینک https به ویدئوی خارجی؛ در پنجره جدید باز می‌شود",
    fields: [
      { name: "title", label: "عنوان", type: "text" },
      { name: "url", label: "لینک ویدئو", type: "text", placeholder: "https://", hint: "فقط لینک‌های https پذیرفته می‌شوند." },
    ],
  },
  feature_grid: {
    label: "شبکه ویژگی‌ها",
    description: "شبکه‌ای از ویژگی‌ها با عنوان و توضیح",
    fields: [
      { name: "title", label: "تیتر بخش", type: "text" },
      { name: "items", label: "ویژگی‌ها", type: "pairs", hint: "هر ویژگی در یک خط با قالب: عنوان | توضیح" },
    ],
  },
  service_grid: {
    label: "شبکه خدمات",
    description: "فهرست خدمات منتشرشده سایت",
    fields: [
      { name: "title", label: "تیتر بخش", type: "text" },
      { name: "limit", label: "تعداد نمایش", type: "number", placeholder: "8" },
    ],
  },
  project_grid: {
    label: "شبکه نمونه‌کارها",
    description: "نمونه‌کارهای منتشرشده (منتخب‌ها اول)",
    fields: [
      { name: "title", label: "تیتر بخش", type: "text" },
      { name: "limit", label: "تعداد نمایش", type: "number", placeholder: "3" },
    ],
  },
  cta: {
    label: "دعوت به اقدام (CTA)",
    description: "نوار تیره با دکمه‌های اقدام",
    fields: [
      { name: "title", label: "تیتر", type: "text" },
      { name: "description", label: "توضیح", type: "textarea" },
      { name: "primaryLabel", label: "متن دکمه اصلی", type: "text", placeholder: "شروع یک پروژه تازه" },
      { name: "primaryHref", label: "لینک دکمه اصلی", type: "text", placeholder: "/consultation" },
      { name: "secondaryLabel", label: "متن دکمه دوم (اختیاری)", type: "text" },
      { name: "secondaryHref", label: "لینک دکمه دوم (اختیاری)", type: "text" },
    ],
  },
  faq: {
    label: "پرسش‌های متداول",
    description: "نمایش پرسش‌های منتشرشده سایت",
    fields: [{ name: "title", label: "تیتر بخش", type: "text" }],
  },
  stats: {
    label: "آمار",
    description: "فقط برای داده‌های معتبر؛ اعداد ساختگی وارد نکنید",
    fields: [{ name: "items", label: "موارد آمار", type: "pairs", hint: "هر مورد در یک خط با قالب: مقدار | برچسب (مقدار فقط عدد)" }],
  },
};

export type EditorBlock = { id: string; type: string; data: Record<string, unknown> };

export type PageEditorInitial = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  blocks: EditorBlock[];
  status: string;
  seoTitle: string;
  seoDescription: string;
};

const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2));

function pairsToText(raw: unknown): string {
  if (!Array.isArray(raw)) return typeof raw === "string" ? raw : "";
  return (raw as Record<string, unknown>[])
    .map((it) => {
      if (!it || typeof it !== "object") return "";
      const first = String(it.title ?? it.value ?? "");
      const second = String(it.description ?? it.label ?? "");
      return second ? `${first} | ${second}` : first;
    })
    .filter(Boolean)
    .join("\n");
}

function textToPairs(text: string, stats: boolean): Record<string, string>[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return lines
    .map((line): Record<string, string> => {
      const [first, ...rest] = line.split("|");
      const a = first.trim();
      const b = rest.join("|").trim();
      return stats ? { value: a, label: b } : { title: a, description: b };
    })
    .filter((it) => ("value" in it ? Boolean(it.value && it.label) : Boolean(it.title)));
}

function toEditBlock(b: EditorBlock): EditorBlock {
  const def = BLOCK_DEFS[b.type];
  const data: Record<string, unknown> = {};
  if (!def) return { ...b, data: { ...b.data } };
  for (const f of def.fields) {
    const raw = b.data?.[f.name];
    if (f.type === "pairs") data[f.name] = pairsToText(raw);
    else if (f.type === "mediaList") data[f.name] = Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : [];
    else if (raw === null || raw === undefined) data[f.name] = "";
    else data[f.name] = String(raw);
  }
  return { id: b.id || uid(), type: b.type, data };
}

function toPayloadBlock(b: EditorBlock): EditorBlock {
  const def = BLOCK_DEFS[b.type];
  const data: Record<string, unknown> = {};
  if (!def) return b;
  for (const f of def.fields) {
    const raw = b.data?.[f.name];
    if (f.type === "pairs") data[f.name] = textToPairs(String(raw || ""), b.type === "stats");
    else if (f.type === "mediaList") data[f.name] = Array.isArray(raw) ? raw : [];
    else if (f.type === "number") data[f.name] = String(raw || "").trim() === "" ? 0 : Number(raw);
    else data[f.name] = String(raw ?? "").trim();
  }
  return { id: b.id || uid(), type: b.type, data };
}

export function PageEditor({ page, canWrite }: { page?: PageEditorInitial | null; canWrite: boolean }) {
  const router = useRouter();
  const topRef = useRef<HTMLDivElement>(null);
  const [title, setTitle] = useState(page?.title || "");
  const [slug, setSlug] = useState(page?.slug || "");
  const [excerpt, setExcerpt] = useState(page?.excerpt || "");
  const [status, setStatus] = useState(page?.status || "published");
  const [seoTitle, setSeoTitle] = useState(page?.seoTitle || "");
  const [seoDescription, setSeoDescription] = useState(page?.seoDescription || "");
  const [blocks, setBlocks] = useState<EditorBlock[]>(() => (page?.blocks || []).map(toEditBlock));
  const [savedId, setSavedId] = useState(page?.id || "");
  const [savedSlug, setSavedSlug] = useState(page?.slug || "");
  const [savedStatus, setSavedStatus] = useState(page?.status || "published");
  const [newType, setNewType] = useState("rich_text");
  const [picker, setPicker] = useState<{ blockId: string; field: string; multiple: boolean } | null>(null);
  const [busy, setBusy] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function setBlockData(blockId: string, field: string, value: unknown) {
    setBlocks((prev) => prev.map((b) => (b.id === blockId ? { ...b, data: { ...b.data, [field]: value } } : b)));
  }

  function addBlock() {
    const def = BLOCK_DEFS[newType];
    if (!def) return;
    const data: Record<string, unknown> = {};
    for (const f of def.fields) data[f.name] = f.type === "mediaList" ? [] : "";
    setBlocks((prev) => [...prev, { id: uid(), type: newType, data }]);
    setNotice("");
  }

  function moveBlock(id: string, dir: -1 | 1) {
    setBlocks((prev) => {
      const i = prev.findIndex((b) => b.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  function removeBlock(id: string) {
    setBlocks((prev) => prev.filter((b) => b.id !== id));
  }

  async function save() {
    if (busy || !canWrite) return;
    setErrors([]);
    setFieldErrors({});
    setNotice("");
    const fe: Record<string, string> = {};
    if (title.trim().length < 2) fe.title = "عنوان صفحه را وارد کنید.";
    setFieldErrors(fe);
    if (Object.keys(fe).length) {
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    setBusy("save");
    try {
      const payload = {
        title: title.trim(),
        slug: slug.trim() || null,
        excerpt: excerpt.trim(),
        status,
        seoTitle: seoTitle.trim(),
        seoDescription: seoDescription.trim(),
        blocks: blocks.map(toPayloadBlock),
      };
      if (savedId) {
        const data = await apiRequest<{ page: { slug: string; status: string; title: string } }>(`/api/admin/pages/${savedId}`, { method: "PATCH", body: payload });
        setSavedSlug(data.page.slug);
        setSavedStatus(data.page.status);
        setNotice("تغییرات صفحه ذخیره شد.");
        router.refresh();
      } else {
        const data = await apiRequest<{ page: { id: string; slug: string } }>("/api/admin/pages", { method: "POST", body: payload });
        setSavedId(data.page.id);
        setSavedSlug(data.page.slug);
        router.replace(`/admin/pages/${data.page.id}?created=1`);
        router.refresh();
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        const list = extractErrorList(err.details);
        setErrors(list.length ? list : [err.message]);
      } else {
        setErrors([err instanceof Error ? err.message : "ذخیره صفحه ناموفق بود."]);
      }
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } finally {
      setBusy("");
    }
  }

  async function removePage() {
    try {
      await apiRequest(`/api/admin/pages/${savedId}`, { method: "DELETE" });
      router.push("/admin/pages");
      router.refresh();
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : "حذف صفحه ناموفق بود.");
    }
  }

  return (
    <div ref={topRef} className="scroll-mt-24 pb-28">
      <div className="mb-5 flex flex-col gap-3 border-b border-line pb-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[0.7rem] font-semibold text-signal">{savedId ? "ویرایش صفحه" : "صفحه جدید"}</p>
          <h1 className="mt-1.5 font-display text-2xl font-bold">{title || "صفحه بدون عنوان"}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className={`inline-flex rounded-full border px-2.5 py-1 text-[0.68rem] font-semibold ${savedStatus === "published" ? "border-[#1e7b34]/25 bg-[#1e7b34]/10 text-[#1e7b34]" : "border-[#6b7280]/25 bg-[#6b7280]/10 text-[#4b5563]"}`}>
              {savedStatus === "published" ? "منتشرشده" : "پیش‌نویس"}
            </span>
            {savedSlug && <span className="text-[0.68rem] text-muted" dir="ltr">/p/{savedSlug}</span>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {savedStatus === "published" && savedSlug && (
            <a href={`/p/${savedSlug}`} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-[2px] border border-line bg-cream px-3 text-xs font-semibold hover:border-ink">
              <ExternalLink className="size-3.5" aria-hidden="true" /> مشاهده در سایت
            </a>
          )}
          {savedId && canWrite && (
            <ConfirmButton
              title="حذف صفحه"
              description="این صفحه برای همیشه حذف می‌شود و آدرس آن از دسترس خارج می‌شود."
              confirmLabel="حذف قطعی صفحه"
              onConfirm={removePage}
              trigger={<><Trash2 className="size-3.5" aria-hidden="true" /> حذف صفحه</>}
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
          <p className="flex items-center gap-2 text-sm font-bold text-[#8f1b12]"><AlertCircle className="size-4" aria-hidden="true" /> ذخیره صفحه انجام نشد</p>
          <ul className="mt-2 list-disc space-y-1 pe-5 text-xs leading-6 text-[#8f1b12]">
            {errors.map((e, i) => <li key={i}>{e}</li>)}
          </ul>
        </div>
      )}
      {!canWrite && (
        <div className="mb-5 rounded-[4px] border border-[#b26a00]/35 bg-[#b26a00]/[0.08] px-4 py-3 text-xs leading-6 text-[#7a4a00]">نقش شما فقط اجازه مشاهده دارد. برای ویرایش به نقش ویرایشگر یا مدیر کل نیاز است.</div>
      )}

      <div className="grid gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-8">
          <section className="card-surface p-4 md:p-5">
            <h2 className="font-display text-lg font-bold">اطلاعات صفحه</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="عنوان صفحه" htmlFor="pg-title" required error={fieldErrors.title} className="sm:col-span-2">
                <input id="pg-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} disabled={!canWrite} className="input-base" />
              </Field>
              <Field label="نامک (Slug)" htmlFor="pg-slug" error={fieldErrors.slug} hint="آدرس صفحه به‌صورت /p/نامک خواهد بود." className="sm:col-span-2">
                <input id="pg-slug" value={slug} onChange={(e) => setSlug(e.target.value)} dir="ltr" disabled={!canWrite} className="input-base text-start" placeholder="about-hamyar" />
              </Field>
              <Field label="خلاصه / توضیح متا" htmlFor="pg-excerpt" hint="در توضیح متا و کارت‌ها استفاده می‌شود." className="sm:col-span-2">
                <textarea id="pg-excerpt" value={excerpt} onChange={(e) => setExcerpt(e.target.value)} rows={2} maxLength={500} disabled={!canWrite} className="input-base resize-y" />
              </Field>
            </div>
          </section>

          {/* Blocks */}
          <section className="card-surface p-4 md:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold">بلوک‌های صفحه</h2>
                <p className="mt-1 max-w-xl text-xs leading-6 text-muted">صفحه از بلوک‌های کنترل‌شده ساخته می‌شود. HTML یا اسکریپت ناامن امکان اجرا ندارد.</p>
              </div>
              <span className="chip">{toFa(blocks.length)} بلوک</span>
            </div>

            {canWrite && (
              <div className="mt-4 flex flex-col gap-2 rounded-[4px] border border-line bg-cream p-3 sm:flex-row sm:items-end">
                <div className="min-w-0 flex-1">
                  <label htmlFor="pg-new-block" className="label-base">افزودن بلوک جدید</label>
                  <select id="pg-new-block" value={newType} onChange={(e) => setNewType(e.target.value)} className="input-base !bg-paper">
                    {Object.entries(BLOCK_DEFS).map(([key, def]) => <option key={key} value={key}>{def.label}</option>)}
                  </select>
                </div>
                <button type="button" onClick={addBlock} className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[2px] bg-ink px-4 text-xs font-semibold text-cream hover:bg-signal">
                  <Plus className="size-4" aria-hidden="true" /> افزودن بلوک
                </button>
              </div>
            )}

            {blocks.length === 0 ? (
              <div className="mt-4 rounded-[4px] border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
                <Layers className="mx-auto mb-2 size-6" aria-hidden="true" />
                هنوز بلوکی به این صفحه اضافه نشده است.
              </div>
            ) : (
              <ol className="mt-4 space-y-3.5">
                {blocks.map((block, index) => {
                  const def = BLOCK_DEFS[block.type];
                  const mediaIds = Array.isArray(block.data.mediaIds) ? (block.data.mediaIds as string[]) : [];
                  return (
                    <li key={block.id} className="rounded-[4px] border border-line bg-paper p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="grid size-7 place-items-center rounded-[2px] bg-ink font-display text-[0.7rem] font-bold text-cream">{toFa(index + 1)}</span>
                          <div>
                            <p className="text-sm font-bold">{def?.label || block.type}</p>
                            {def?.description && <p className="text-[0.66rem] text-muted">{def.description}</p>}
                          </div>
                        </div>
                        {canWrite && (
                          <div className="flex items-center gap-1">
                            <button type="button" onClick={() => moveBlock(block.id, -1)} disabled={index === 0} className="grid size-8 place-items-center rounded-[2px] border border-line bg-cream hover:border-ink disabled:opacity-30" aria-label="انتقال بلوک به بالا"><ArrowUp className="size-3.5" aria-hidden="true" /></button>
                            <button type="button" onClick={() => moveBlock(block.id, 1)} disabled={index === blocks.length - 1} className="grid size-8 place-items-center rounded-[2px] border border-line bg-cream hover:border-ink disabled:opacity-30" aria-label="انتقال بلوک به پایین"><ArrowDown className="size-3.5" aria-hidden="true" /></button>
                            <button type="button" onClick={() => removeBlock(block.id)} className="grid size-8 place-items-center rounded-[2px] border border-line bg-cream text-[#b42318] hover:border-[#b42318]" aria-label="حذف بلوک"><X className="size-3.5" aria-hidden="true" /></button>
                          </div>
                        )}
                      </div>

                      {def && (
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          {def.fields.map((f) => {
                            const fid = `blk-${block.id}-${f.name}`;
                            const value = block.data[f.name];
                            if (f.type === "media") {
                              return (
                                <Field key={f.name} label={f.label} htmlFor={fid} hint={f.hint} className="sm:col-span-2">
                                  <div className="flex flex-wrap items-center gap-3">
                                    <span className="block h-20 w-32 overflow-hidden rounded-[3px] border border-line bg-paper-2">
                                      {typeof value === "string" && value ? <img src={`/api/media/${value}/file`} alt="پیش‌نمایش" className="h-full w-full object-cover" /> : <span className="grid h-full w-full place-items-center text-[0.65rem] text-muted">بدون تصویر</span>}
                                    </span>
                                    {canWrite && (
                                      <div className="flex flex-wrap items-center gap-2">
                                        <button type="button" onClick={() => setPicker({ blockId: block.id, field: f.name, multiple: false })} className="inline-flex min-h-9 items-center gap-1.5 rounded-[2px] border border-line bg-cream px-3 text-[0.72rem] font-semibold hover:border-ink">
                                          <ImagePlus className="size-3.5" aria-hidden="true" /> {value ? "تغییر تصویر" : "انتخاب از کتابخانه"}
                                        </button>
                                        {Boolean(value) && (
                                          <button type="button" onClick={() => setBlockData(block.id, f.name, "")} className="inline-flex min-h-9 items-center gap-1 rounded-[2px] px-2 text-[0.7rem] font-medium text-[#b42318] hover:bg-[#b42318]/10"><X className="size-3.5" aria-hidden="true" /> حذف</button>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </Field>
                              );
                            }
                            if (f.type === "mediaList") {
                              return (
                                <Field key={f.name} label={f.label} htmlFor={fid} hint="برای گالری حداقل دو تصویر انتخاب کنید." className="sm:col-span-2">
                                  <div>
                                    {canWrite && (
                                      <button type="button" onClick={() => setPicker({ blockId: block.id, field: f.name, multiple: true })} className="inline-flex min-h-9 items-center gap-1.5 rounded-[2px] border border-line bg-cream px-3 text-[0.72rem] font-semibold hover:border-ink">
                                        <ImagePlus className="size-3.5" aria-hidden="true" /> افزودن تصویر به گالری ({toFa(mediaIds.length)})
                                      </button>
                                    )}
                                    {mediaIds.length > 0 && (
                                      <ul className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-4">
                                        {mediaIds.map((mid) => (
                                          <li key={mid} className="relative overflow-hidden rounded-[3px] border border-line bg-paper-2">
                                            <img src={`/api/media/${mid}/file`} alt="تصویر گالری" className="aspect-[4/3] w-full object-cover" />
                                            {canWrite && (
                                              <button type="button" onClick={() => setBlockData(block.id, f.name, mediaIds.filter((x) => x !== mid))} className="absolute end-1 top-1 grid size-6 place-items-center rounded-full bg-ink/85 text-cream hover:bg-[#b42318]" aria-label="حذف تصویر از گالری"><X className="size-3" aria-hidden="true" /></button>
                                            )}
                                          </li>
                                        ))}
                                      </ul>
                                    )}
                                  </div>
                                </Field>
                              );
                            }
                            if (f.type === "textarea" || f.type === "pairs") {
                              return (
                                <Field key={f.name} label={f.label} htmlFor={fid} hint={f.hint} className="sm:col-span-2">
                                  <textarea id={fid} value={String(value ?? "")} onChange={(e) => setBlockData(block.id, f.name, e.target.value)} rows={f.type === "pairs" ? 4 : 3} placeholder={f.placeholder} disabled={!canWrite} className="input-base resize-y !bg-cream" />
                                </Field>
                              );
                            }
                            return (
                              <Field key={f.name} label={f.label} htmlFor={fid} hint={f.hint}>
                                <input id={fid} type={f.type === "number" ? "number" : "text"} value={String(value ?? "")} onChange={(e) => setBlockData(block.id, f.name, e.target.value)} placeholder={f.placeholder} disabled={!canWrite} dir={f.type === "text" && (f.name === "url" || f.name.toLowerCase().includes("href")) ? "ltr" : undefined} className="input-base !bg-cream" />
                              </Field>
                            );
                          })}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>

        <div className="space-y-5 xl:col-span-4">
          <section className="card-surface p-4 md:p-5">
            <h2 className="font-display text-lg font-bold">وضعیت انتشار</h2>
            <div className="mt-4">
              <label htmlFor="pg-status" className="label-base">وضعیت</label>
              <select id="pg-status" value={status} onChange={(e) => setStatus(e.target.value)} disabled={!canWrite} className="input-base">
                <option value="published">منتشرشده — در سایت نمایش داده می‌شود</option>
                <option value="draft">پیش‌نویس — فقط در پنل قابل مشاهده است</option>
              </select>
              <p className="mt-2 text-[0.7rem] leading-6 text-muted">صفحه‌های پیش‌نویس در نقشه سایت قرار نمی‌گیرند و برای بازدیدکننده خطای ۴۰۴ برمی‌گردانند.</p>
            </div>
          </section>
          <section className="card-surface p-4 md:p-5">
            <h2 className="font-display text-lg font-bold">سئو</h2>
            <div className="mt-4 space-y-4">
              <Field label="عنوان سئو" htmlFor="pg-seotitle" hint={`${toFa(seoTitle.length)} از ۱۸۰ کاراکتر`}>
                <input id="pg-seotitle" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} maxLength={180} disabled={!canWrite} className="input-base" />
              </Field>
              <Field label="توضیح متا" htmlFor="pg-seodesc" hint={`${toFa(seoDescription.length)} از ۳۲۰ کاراکتر`}>
                <textarea id="pg-seodesc" value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} rows={3} maxLength={320} disabled={!canWrite} className="input-base resize-y" />
              </Field>
            </div>
          </section>
        </div>
      </div>

      {canWrite && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-4 py-3 backdrop-blur-md lg:mr-64">
          <div className="mx-auto flex max-w-[1400px] items-center gap-3">
            <button type="button" onClick={save} disabled={busy !== ""} className="inline-flex min-h-10 items-center gap-2 rounded-[2px] bg-signal px-5 text-xs font-semibold text-white hover:bg-signal-dark disabled:opacity-50">
              {busy === "save" ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Save className="size-4" aria-hidden="true" />}
              {savedId ? "ذخیره تغییرات" : "ایجاد و ذخیره صفحه"}
            </button>
            <span className="ms-auto hidden text-xs text-muted sm:inline">{blocks.length > 0 ? `${toFa(blocks.length)} بلوک در این صفحه` : "این صفحه هنوز بلوکی ندارد"}</span>
          </div>
        </div>
      )}

      <MediaPickerModal
        open={Boolean(picker)}
        onClose={() => setPicker(null)}
        multiple={picker?.multiple || false}
        title={picker?.multiple ? "افزودن تصویر به گالری" : "انتخاب تصویر"}
        onSelect={(assets) => {
          if (!picker) return;
          if (picker.multiple) {
            setBlocks((prev) =>
              prev.map((b) => {
                if (b.id !== picker.blockId) return b;
                const current = Array.isArray(b.data[picker.field]) ? (b.data[picker.field] as string[]) : [];
                const merged = [...current, ...assets.map((a) => a.id).filter((id) => !current.includes(id))];
                return { ...b, data: { ...b.data, [picker.field]: merged } };
              }),
            );
          } else if (assets[0]) {
            setBlockData(picker.blockId, picker.field, assets[0].id);
          }
        }}
      />
      {picker && <span className="sr-only" aria-live="polite">انتخابگر تصویر باز است</span>}
    </div>
  );
}
