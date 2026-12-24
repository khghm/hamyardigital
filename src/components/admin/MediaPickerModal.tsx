"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, FileText, Loader2, Search } from "lucide-react";
import { Modal } from "@/components/admin/Modal";
import { apiRequest, ApiClientError } from "@/lib/client-api";
import type { MediaView } from "@/lib/media-view";
import { formatBytes, toFa } from "@/lib/format";

export function MediaPickerModal({
  open,
  onClose,
  onSelect,
  multiple = true,
  allowPdf = false,
  title = "انتخاب از کتابخانه رسانه",
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (assets: MediaView[]) => void;
  multiple?: boolean;
  allowPdf?: boolean;
  title?: string;
}) {
  const [items, setItems] = useState<MediaView[]>([]);
  const [selected, setSelected] = useState<Record<string, MediaView>>({});
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const reqId = useRef(0);

  const load = useCallback(async (query: string, pageNum: number, append: boolean) => {
    const id = ++reqId.current;
    setLoading(true);
    setError("");
    try {
      const type = allowPdf ? "all" : "image";
      const data = await apiRequest<{ items: MediaView[]; total: number; page: number; pages: number }>(
        `/api/media?q=${encodeURIComponent(query)}&type=${type}&page=${pageNum}&pageSize=24`,
      );
      if (id !== reqId.current) return;
      setItems((prev) => (append ? [...prev, ...data.items] : data.items));
      setPages(data.pages);
      setTotal(data.total);
      setPage(data.page);
    } catch (e) {
      if (id !== reqId.current) return;
      setError(e instanceof ApiClientError ? e.message : "دریافت کتابخانه رسانه ناموفق بود.");
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [allowPdf]);

  useEffect(() => {
    if (!open) return;
    setSelected({});
    setItems([]);
    const timer = setTimeout(() => load(q, 1, false), q ? 300 : 0);
    return () => clearTimeout(timer);
  }, [open, q, load]);

  function toggle(asset: MediaView) {
    setSelected((prev) => {
      if (prev[asset.id]) {
        const next = { ...prev };
        delete next[asset.id];
        return next;
      }
      if (!multiple) return { [asset.id]: asset };
      return { ...prev, [asset.id]: asset };
    });
  }

  const selectedList = Object.values(selected);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description="فایل‌های قبلی را دوباره استفاده کنید؛ نیازی به بارگذاری مجدد نیست."
      size="xl"
      footer={
        <>
          <span className="me-auto text-xs text-muted">{toFa(selectedList.length)} مورد انتخاب شده</span>
          <button type="button" onClick={onClose} className="inline-flex min-h-10 items-center rounded-[2px] border border-line bg-cream px-4 text-xs font-semibold hover:border-ink">انصراف</button>
          <button
            type="button"
            disabled={selectedList.length === 0}
            onClick={() => { onSelect(selectedList); onClose(); }}
            className="inline-flex min-h-10 items-center rounded-[2px] bg-ink px-4 text-xs font-semibold text-cream hover:bg-signal disabled:opacity-40"
          >
            افزودن {toFa(selectedList.length)} مورد
          </button>
        </>
      }
    >
      <div className="relative">
        <label htmlFor="media-picker-q" className="sr-only">جست‌وجو در کتابخانه</label>
        <Search className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input id="media-picker-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="جست‌وجو بر اساس نام فایل یا متن جایگزین…" className="input-base pe-9" />
      </div>
      <p className="mt-2 text-[0.7rem] text-muted">{toFa(total)} فایل موجود</p>

      {error && <p role="alert" className="mt-4 rounded-[3px] border border-[#b42318]/30 bg-[#b42318]/[0.05] px-3 py-2 text-xs text-[#8f1b12]">{error}</p>}

      {items.length === 0 && !loading ? (
        <div className="mt-5 rounded-[4px] border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
          فایلی پیدا نشد. عبارت دیگری را جست‌وجو کنید یا از دکمه «بارگذاری از سیستم» استفاده کنید.
        </div>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {items.map((asset) => {
            const isSelected = Boolean(selected[asset.id]);
            const isPdf = asset.mimeType === "application/pdf";
            return (
              <li key={asset.id}>
                <button
                  type="button"
                  onClick={() => toggle(asset)}
                  aria-pressed={isSelected}
                  className={`group relative block w-full overflow-hidden rounded-[4px] border-2 bg-cream text-start transition-colors ${
                    isSelected ? "border-signal" : "border-line hover:border-ink/40"
                  }`}
                >
                  <span className="block aspect-[4/3] overflow-hidden bg-paper-2">
                    {isPdf ? (
                      <span className="grid h-full w-full place-items-center text-muted"><FileText className="size-8" aria-hidden="true" /></span>
                    ) : (
                      <img src={asset.url} alt={asset.alt || asset.originalName} loading="lazy" className="h-full w-full object-cover" />
                    )}
                  </span>
                  <span className="block px-2.5 py-2">
                    <span className="block truncate text-[0.7rem] font-semibold">{asset.alt || asset.title || asset.originalName}</span>
                    <span className="mt-0.5 block text-[0.62rem] text-muted">
                      {isPdf ? "PDF" : asset.width && asset.height ? `${toFa(asset.width)}×${toFa(asset.height)}` : "تصویر"} · {formatBytes(asset.size)}
                    </span>
                  </span>
                  {isSelected && (
                    <span className="absolute end-2 top-2 grid size-6 place-items-center rounded-full bg-signal text-white shadow" aria-hidden="true">
                      <Check className="size-3.5" />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {loading && (
        <div className="mt-4 flex items-center justify-center gap-2 text-xs text-muted">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> در حال بارگذاری…
        </div>
      )}

      {page < pages && !loading && (
        <div className="mt-5 text-center">
          <button type="button" onClick={() => load(q, page + 1, true)} className="inline-flex min-h-10 items-center rounded-[2px] border border-line bg-cream px-4 text-xs font-semibold hover:border-ink">
            نمایش موارد بیشتر
          </button>
        </div>
      )}
    </Modal>
  );
}
