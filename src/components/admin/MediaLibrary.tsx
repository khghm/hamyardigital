"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  FileText,
  Grid2x2,
  ImageUp,
  Link2,
  List,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Modal } from "@/components/admin/Modal";
import { MediaUploader } from "@/components/admin/MediaUploader";
import { apiRequest, ApiClientError, extractErrorList } from "@/lib/client-api";
import type { MediaView, UploadedAsset } from "@/lib/media-view";
import { formatBytes, formatDate, toFa } from "@/lib/format";

export function MediaLibrary({
  initialAssets,
  canWrite,
  total,
}: {
  initialAssets: MediaView[];
  canWrite: boolean;
  total: number;
}) {
  const [assets, setAssets] = useState<MediaView[]>(initialAssets);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [q, setQ] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "image" | "pdf">("all");
  const [unusedOnly, setUnusedOnly] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string[]>([]);
  const [altDraft, setAltDraft] = useState("");
  const [titleDraft, setTitleDraft] = useState("");
  const [editingMeta, setEditingMeta] = useState(false);
  const replaceRef = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const preview = assets.find((a) => a.id === previewId) || null;

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return assets.filter((a) => {
      if (typeFilter === "pdf" && a.mimeType !== "application/pdf") return false;
      if (typeFilter === "image" && a.mimeType === "application/pdf") return false;
      if (unusedOnly && a.usages.length > 0) return false;
      if (!term) return true;
      return (
        a.originalName.toLowerCase().includes(term) ||
        (a.alt || "").toLowerCase().includes(term) ||
        (a.title || "").toLowerCase().includes(term) ||
        a.id.toLowerCase().includes(term)
      );
    });
  }, [assets, q, typeFilter, unusedOnly]);

  const unusedCount = assets.filter((a) => a.usages.length === 0).length;
  const totalSize = assets.reduce((n, a) => n + a.size, 0);
  const pdfCount = assets.filter((a) => a.mimeType === "application/pdf").length;

  function flash(msg: string) {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2600);
  }

  function openPreview(asset: MediaView) {
    setPreviewId(asset.id);
    setAltDraft(asset.alt || "");
    setTitleDraft(asset.title || "");
    setEditingMeta(false);
    setError([]);
  }

  async function copy(text: string, message: string) {
    try {
      await navigator.clipboard.writeText(text);
      flash(message);
    } catch {
      flash("کپی ناموفق بود؛ آدرس را دستی کپی کنید.");
    }
  }

  async function saveMeta() {
    if (!preview || busy) return;
    setBusy(true);
    setError([]);
    try {
      const data = await apiRequest<{ asset: { alt: string | null; title: string | null } }>(`/api/media/${preview.id}`, {
        method: "PATCH",
        body: { alt: altDraft.trim(), title: titleDraft.trim() },
      });
      setAssets((prev) => prev.map((a) => (a.id === preview.id ? { ...a, alt: data.asset.alt, title: data.asset.title } : a)));
      setEditingMeta(false);
      flash("اطلاعات فایل ذخیره شد.");
    } catch (e) {
      setError([e instanceof Error ? e.message : "ذخیره ناموفق بود."]);
    } finally {
      setBusy(false);
    }
  }

  async function onReplaceFile(file: File | undefined) {
    if (!file || !preview || busy) return;
    setBusy(true);
    setError([]);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const data = await apiRequest<{ asset: { id: string; originalName: string; mimeType: string; size: number; width: number | null; height: number | null; alt: string | null; title: string | null; url: string } }>(
        `/api/media/${preview.id}/replace`,
        { method: "POST", formData: fd },
      );
      const url = `${data.asset.url}?v=${Date.now()}`;
      setAssets((prev) =>
        prev.map((a) =>
          a.id === preview.id
            ? { ...a, originalName: data.asset.originalName, mimeType: data.asset.mimeType, size: data.asset.size, width: data.asset.width, height: data.asset.height, url }
            : a,
        ),
      );
      flash("فایل جایگزین شد. نسخه‌های متصل به این فایل نیز فایل جدید را نمایش می‌دهند.");
    } catch (e) {
      const list = e instanceof ApiClientError ? extractErrorList(e.details) : [];
      setError(list.length ? list : [e instanceof Error ? e.message : "جایگزینی ناموفق بود."]);
    } finally {
      setBusy(false);
      if (replaceRef.current) replaceRef.current.value = "";
    }
  }

  async function onDelete() {
    if (!preview || busy) return;
    setBusy(true);
    setError([]);
    try {
      await apiRequest(`/api/media/${preview.id}`, { method: "DELETE" });
      const id = preview.id;
      setAssets((prev) => prev.filter((a) => a.id !== id));
      setPreviewId(null);
      flash("فایل حذف شد.");
    } catch (e) {
      const list = e instanceof ApiClientError ? extractErrorList(e.details) : [];
      setError(
        list.length
          ? ["این فایل در موارد زیر استفاده شده و حذف امن ممکن نیست:", ...list.map((item, i) => `${toFa(i + 1)}. ${item}`)]
          : [e instanceof Error ? e.message : "حذف ناموفق بود."],
      );
    } finally {
      setBusy(false);
    }
  }

  function onUploaded(uploaded: UploadedAsset[]) {
    const now = new Date().toISOString();
    const views: MediaView[] = uploaded.map((a) => ({
      id: a.id,
      originalName: a.originalName,
      url: a.url,
      mimeType: a.mimeType,
      size: a.size,
      width: a.width,
      height: a.height,
      alt: a.alt,
      title: a.title,
      createdAt: now,
      usages: [],
    }));
    setAssets((prev) => {
      const ids = new Set(prev.map((p) => p.id));
      return [...views.filter((v) => !ids.has(v.id)), ...prev];
    });
  }

  return (
    <div>
      {toast && (
        <div role="status" className="fixed bottom-5 start-1/2 z-[90] flex -translate-x-1/2 items-center gap-2 rounded-full border border-ink/15 bg-ink px-4 py-2.5 text-xs font-medium text-cream shadow-lg rtl:translate-x-1/2">
          <Check className="size-3.5 text-[#7ee2a8]" aria-hidden="true" /> {toast}
        </div>
      )}

      {/* Stats */}
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "کل فایل‌ها", value: total },
          { label: "تصاویر", value: total - pdfCount },
          { label: "فایل‌های PDF", value: pdfCount },
          { label: "بدون استفاده", value: unusedCount },
        ].map((s) => (
          <div key={s.label} className="rounded-[4px] border border-line bg-cream px-4 py-3">
            <p className="text-[0.68rem] text-muted">{s.label}</p>
            <p className="mt-1 font-display text-xl font-bold">{toFa(s.value)}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-[4px] border border-line bg-cream p-3 md:flex-row md:items-center md:flex-wrap">
        <div className="relative min-w-0 flex-1 md:min-w-[220px]">
          <label htmlFor="media-search" className="sr-only">جست‌وجو در رسانه‌ها</label>
          <Search className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input id="media-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="جست‌وجو: نام فایل، Alt، عنوان…" className="input-base !bg-paper pe-9" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="فیلتر نوع فایل" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)} className="input-base !w-auto !bg-paper !py-2 text-xs">
            <option value="all">همه انواع</option>
            <option value="image">تصاویر</option>
            <option value="pdf">PDF</option>
          </select>
          <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-[2px] border border-line bg-paper px-3 text-xs font-medium">
            <input type="checkbox" checked={unusedOnly} onChange={(e) => setUnusedOnly(e.target.checked)} className="size-3.5 accent-[#f14b1a]" />
            فقط بدون استفاده
          </label>
          <div className="inline-flex overflow-hidden rounded-[2px] border border-line" role="group" aria-label="نحوه نمایش">
            <button type="button" onClick={() => setView("grid")} aria-pressed={view === "grid"} className={`grid size-10 place-items-center ${view === "grid" ? "bg-ink text-cream" : "bg-paper text-muted hover:text-ink"}`} title="نمای شبکه‌ای" aria-label="نمای شبکه‌ای">
              <Grid2x2 className="size-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setView("list")} aria-pressed={view === "list"} className={`grid size-10 place-items-center ${view === "list" ? "bg-ink text-cream" : "bg-paper text-muted hover:text-ink"}`} title="نمای فهرستی" aria-label="نمای فهرستی">
              <List className="size-4" aria-hidden="true" />
            </button>
          </div>
          {canWrite && (
            <button type="button" onClick={() => setUploadOpen(true)} className="inline-flex min-h-10 items-center gap-2 rounded-[2px] bg-signal px-4 text-xs font-semibold text-white hover:bg-signal-dark">
              <UploadCloud className="size-4" aria-hidden="true" /> بارگذاری فایل جدید
            </button>
          )}
        </div>
      </div>

      <p className="mt-3 text-[0.7rem] text-muted">
        {toFa(filtered.length)} فایل نمایش داده می‌شود{assets.length !== total ? ` از ${toFa(total)} فایل (${toFa(assets.length)} مورد اخیر بارگذاری شده)` : ""} · حجم فایل‌های بارگذاری‌شده: {formatBytes(totalSize)}
      </p>

      {/* Content */}
      {filtered.length === 0 ? (
        <div className="mt-4 rounded-[4px] border border-dashed border-line bg-cream/60 px-6 py-14 text-center">
          <p className="font-display text-lg font-bold">فایلی پیدا نشد</p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-muted">فیلترها را تغییر دهید یا فایل جدیدی از سیستم خود بارگذاری کنید.</p>
        </div>
      ) : view === "grid" ? (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
          {filtered.map((asset) => (
            <li key={asset.id}>
              <button
                type="button"
                onClick={() => openPreview(asset)}
                className="group block w-full overflow-hidden rounded-[4px] border border-line bg-cream text-start transition-all hover:border-ink hover:shadow-[var(--shadow-lift)]"
              >
                <span className="relative block aspect-[4/3] overflow-hidden bg-paper-2">
                  {asset.mimeType === "application/pdf" ? (
                    <span className="grid h-full w-full place-items-center text-muted"><FileText className="size-9" aria-hidden="true" /></span>
                  ) : (
                    <img src={asset.url} alt={asset.alt || asset.originalName} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
                  )}
                  {asset.usages.length > 0 ? (
                    <span className="absolute start-2 top-2 inline-flex items-center gap-1 rounded-full bg-ink/80 px-2 py-0.5 text-[0.6rem] font-medium text-cream backdrop-blur-sm">
                      <Link2 className="size-2.5" aria-hidden="true" /> {toFa(asset.usages.length)} استفاده
                    </span>
                  ) : (
                    <span className="absolute start-2 top-2 rounded-full bg-[#b26a00]/90 px-2 py-0.5 text-[0.6rem] font-medium text-white">بدون استفاده</span>
                  )}
                </span>
                <span className="block px-3 py-2.5">
                  <span className="block truncate text-xs font-semibold">{asset.alt || asset.title || asset.originalName}</span>
                  <span className="mt-1 block truncate text-[0.65rem] text-muted" dir="ltr">
                    {asset.mimeType === "application/pdf" ? "PDF" : asset.width && asset.height ? `${asset.width}×${asset.height}` : "تصویر"} · {formatBytes(asset.size)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-[4px] border border-line bg-paper">
          <table className="w-full min-w-[720px] border-collapse text-start text-xs">
            <thead>
              <tr className="border-b border-line bg-cream text-[0.68rem] text-muted">
                <th className="px-3 py-2.5 text-start font-semibold">فایل</th>
                <th className="px-3 py-2.5 text-start font-semibold">نوع</th>
                <th className="px-3 py-2.5 text-start font-semibold">ابعاد / حجم</th>
                <th className="px-3 py-2.5 text-start font-semibold">استفاده</th>
                <th className="px-3 py-2.5 text-start font-semibold">تاریخ</th>
                <th className="px-3 py-2.5 text-start font-semibold">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((asset) => (
                <tr key={asset.id} className="border-b border-line/70 last:border-0 hover:bg-cream/60">
                  <td className="px-3 py-2.5">
                    <button type="button" onClick={() => openPreview(asset)} className="flex items-center gap-2.5 text-start">
                      <span className="block h-10 w-14 shrink-0 overflow-hidden rounded-[2px] border border-line bg-paper-2">
                        {asset.mimeType === "application/pdf" ? (
                          <span className="grid h-full w-full place-items-center text-muted"><FileText className="size-4" aria-hidden="true" /></span>
                        ) : (
                          <img src={asset.url} alt="" loading="lazy" className="h-full w-full object-cover" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block max-w-[220px] truncate font-semibold">{asset.alt || asset.title || asset.originalName}</span>
                        <span className="block max-w-[220px] truncate text-[0.65rem] text-muted" dir="ltr">{asset.originalName}</span>
                      </span>
                    </button>
                  </td>
                  <td className="px-3 py-2.5 text-ink-3" dir="ltr">{asset.mimeType.replace("image/", "").replace("application/", "")}</td>
                  <td className="px-3 py-2.5 text-ink-3">{asset.width && asset.height ? `${toFa(asset.width)}×${toFa(asset.height)}` : "—"} · {formatBytes(asset.size)}</td>
                  <td className="px-3 py-2.5">
                    {asset.usages.length > 0 ? (
                      <span className="rounded-full bg-ink/8 px-2 py-0.5 text-[0.65rem] font-medium">{toFa(asset.usages.length)} مورد</span>
                    ) : (
                      <span className="rounded-full bg-[#b26a00]/10 px-2 py-0.5 text-[0.65rem] font-medium text-[#8a5200]">بدون استفاده</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-ink-3">{formatDate(asset.createdAt)}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => openPreview(asset)} className="grid size-8 place-items-center rounded-[2px] border border-line hover:border-ink" aria-label="مشاهده جزئیات" title="مشاهده و ویرایش">
                        <Pencil className="size-3.5" aria-hidden="true" />
                      </button>
                      <button type="button" onClick={() => copy(asset.url, "آدرس فایل کپی شد.")} className="grid size-8 place-items-center rounded-[2px] border border-line hover:border-ink" aria-label="کپی آدرس فایل" title="کپی آدرس">
                        <Copy className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Upload modal */}
      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="بارگذاری فایل جدید" description="فایل‌ها پس از اعتبارسنجی واقعی (امضای فایل) ذخیره و تصاویر به WebP بهینه می‌شوند." size="lg" footer={<button type="button" onClick={() => setUploadOpen(false)} className="inline-flex min-h-10 items-center rounded-[2px] bg-ink px-4 text-xs font-semibold text-cream hover:bg-signal">بستن</button>}>
        {canWrite ? (
          <MediaUploader onUploaded={onUploaded} allowPdf />
        ) : (
          <p className="rounded-[3px] bg-paper-2 px-3 py-2 text-xs text-muted">برای بارگذاری فایل به نقش ویرایشگر یا مدیر نیاز دارید.</p>
        )}
      </Modal>

      {/* Preview / details modal */}
      <Modal
        open={Boolean(preview)}
        onClose={() => { if (!busy) setPreviewId(null); }}
        title="جزئیات فایل رسانه"
        size="xl"
        footer={
          preview && (
            <>
              <button type="button" onClick={() => copy(preview.url, "آدرس فایل کپی شد.")} className="inline-flex min-h-10 items-center gap-1.5 rounded-[2px] border border-line bg-cream px-3 text-xs font-semibold hover:border-ink">
                <Copy className="size-3.5" aria-hidden="true" /> کپی آدرس فایل
              </button>
              <button type="button" onClick={() => copy(preview.id, "شناسه فایل کپی شد.")} className="inline-flex min-h-10 items-center gap-1.5 rounded-[2px] border border-line bg-cream px-3 text-xs font-semibold hover:border-ink">
                <Copy className="size-3.5" aria-hidden="true" /> کپی شناسه
              </button>
              <button type="button" onClick={() => setPreviewId(null)} className="inline-flex min-h-10 items-center rounded-[2px] bg-ink px-4 text-xs font-semibold text-cream hover:bg-signal">بستن</button>
            </>
          )
        }
      >
        {preview && (
          <div className="grid gap-5 md:grid-cols-12">
            <div className="md:col-span-7">
              <div className="overflow-hidden rounded-[4px] border border-line bg-paper-2">
                {preview.mimeType === "application/pdf" ? (
                  <div className="grid aspect-[4/3] place-items-center">
                    <div className="text-center">
                      <FileText className="mx-auto size-12 text-muted" aria-hidden="true" />
                      <p className="mt-2 text-xs text-muted">فایل PDF</p>
                      <a href={preview.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-9 items-center rounded-[2px] bg-ink px-3 text-xs font-semibold text-cream hover:bg-signal">بازکردن فایل</a>
                    </div>
                  </div>
                ) : (
                  <img src={preview.url} alt={preview.alt || preview.originalName} className="max-h-[52vh] w-full object-contain" />
                )}
              </div>
              {error.length > 0 && (
                <div role="alert" className="mt-3 rounded-[3px] border border-[#b42318]/30 bg-[#b42318]/[0.06] px-3 py-2.5">
                  <ul className="space-y-1 text-xs leading-6 text-[#8f1b12]">
                    {error.map((e, i) => <li key={i} className="flex items-start gap-1.5"><AlertCircle className="mt-1 size-3.5 shrink-0" aria-hidden="true" /><span>{e}</span></li>)}
                  </ul>
                </div>
              )}
            </div>
            <div className="space-y-4 md:col-span-5">
              <dl className="space-y-1.5 rounded-[4px] border border-line bg-cream p-3 text-xs">
                <div className="flex justify-between gap-3"><dt className="text-muted">نام اصلی</dt><dd className="truncate font-medium" dir="ltr">{preview.originalName}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">نوع</dt><dd className="font-medium" dir="ltr">{preview.mimeType}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">حجم</dt><dd className="font-medium">{formatBytes(preview.size)}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">ابعاد</dt><dd className="font-medium">{preview.width && preview.height ? `${toFa(preview.width)}×${toFa(preview.height)} پیکسل` : "—"}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">تاریخ بارگذاری</dt><dd className="font-medium">{formatDate(preview.createdAt)}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">شناسه</dt><dd className="truncate font-mono text-[0.65rem]" dir="ltr">{preview.id}</dd></div>
              </dl>

              <div>
                <p className="mb-1.5 text-xs font-bold">متن جایگزین (Alt) و عنوان</p>
                {canWrite ? (
                  <div className="space-y-2">
                    <label htmlFor="media-alt" className="sr-only">متن جایگزین</label>
                    <input id="media-alt" value={altDraft} onChange={(e) => { setAltDraft(e.target.value); setEditingMeta(true); }} maxLength={240} placeholder="توضیح تصویر برای صفحه‌خوان و سئو" className="input-base !bg-cream !py-2 !text-xs" />
                    <label htmlFor="media-title" className="sr-only">عنوان فایل</label>
                    <input id="media-title" value={titleDraft} onChange={(e) => { setTitleDraft(e.target.value); setEditingMeta(true); }} maxLength={160} placeholder="عنوان کوتاه (اختیاری)" className="input-base !bg-cream !py-2 !text-xs" />
                    {editingMeta && (
                      <button type="button" onClick={saveMeta} disabled={busy} className="inline-flex min-h-9 items-center gap-1.5 rounded-[2px] bg-ink px-3 text-xs font-semibold text-cream hover:bg-signal disabled:opacity-50">
                        {busy ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : null} ذخیره اطلاعات
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="rounded-[3px] bg-paper-2 px-3 py-2 text-xs text-ink-3">{preview.alt || "بدون متن جایگزین"}</p>
                )}
              </div>

              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold"><Link2 className="size-3.5" aria-hidden="true" /> محل استفاده ({toFa(preview.usages.length)})</p>
                {preview.usages.length === 0 ? (
                  <p className="rounded-[3px] border border-dashed border-line px-3 py-2 text-[0.7rem] leading-5 text-muted">این فایل در هیچ محتوایی استفاده نشده است و حذف آن امن است.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {preview.usages.map((u, i) => (
                      <li key={i} className="flex items-center justify-between gap-2 rounded-[3px] bg-paper-2/70 px-2.5 py-1.5 text-[0.7rem]">
                        <span className="truncate"><span className="text-muted">{u.type}:</span> {u.title}</span>
                        {u.detail && <span className="shrink-0 text-[0.62rem] text-muted">{u.detail}</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {canWrite && (
                <div className="space-y-2 border-t border-line pt-3">
                  <input ref={replaceRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(e) => onReplaceFile(e.target.files?.[0])} aria-label="انتخاب فایل جایگزین" />
                  {preview.mimeType !== "application/pdf" && (
                    <button type="button" onClick={() => replaceRef.current?.click()} disabled={busy} className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-[2px] border border-line bg-cream px-3 text-xs font-semibold hover:border-ink disabled:opacity-50">
                      {busy ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <RefreshCw className="size-3.5" aria-hidden="true" />} جایگزینی فایل (همه ارجاع‌ها به‌روز می‌شوند)
                    </button>
                  )}
                  <button type="button" onClick={onDelete} disabled={busy} className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-[2px] border border-[#b42318]/30 px-3 text-xs font-semibold text-[#b42318] hover:bg-[#b42318]/[0.06] disabled:opacity-50">
                    <Trash2 className="size-3.5" aria-hidden="true" /> حذف امن فایل
                  </button>
                  <p className="text-[0.65rem] leading-5 text-muted">حذف فقط وقتی ممکن است که فایل در هیچ نمونه‌کار، خدمت، مقاله، صنعت یا صفحه‌ای استفاده نشده باشد.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {assets.length === 0 && canWrite && (
        <div className="mt-4 flex justify-center">
          <button type="button" onClick={() => setUploadOpen(true)} className="inline-flex min-h-10 items-center gap-2 rounded-[2px] bg-ink px-4 text-xs font-semibold text-cream hover:bg-signal">
            <ImageUp className="size-4" aria-hidden="true" /> اولین فایل را بارگذاری کنید
          </button>
        </div>
      )}
      {view === "grid" && previewId && <span className="sr-only" aria-live="polite">جزئیات فایل باز شد</span>}
      {uploadOpen && <span className="sr-only" aria-live="polite">پنجره بارگذاری باز است</span>}
    </div>
  );
}
