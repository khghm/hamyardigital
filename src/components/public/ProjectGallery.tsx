"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X, ZoomIn, ZoomOut, FileText, ExternalLink } from "lucide-react";

export type GalleryImage = {
  id: string;
  url: string;
  role: string;
  roleLabel?: string;
  title?: string | null;
  caption?: string | null;
  alt?: string | null;
  width?: number | null;
  height?: number | null;
  mimeType?: string | null;
  group?: string;
};

export function ProjectGallery({ images }: { images: GalleryImage[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  const close = useCallback(() => {
    setOpenIndex(null);
    setZoomed(false);
  }, []);

  const step = useCallback(
    (dir: 1 | -1) => {
      setZoomed(false);
      setOpenIndex((cur) => {
        if (cur === null) return cur;
        const next = (cur + dir + images.length) % images.length;
        return next;
      });
    },
    [images.length],
  );

  useEffect(() => {
    if (openIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      // RTL: ArrowLeft moves forward, ArrowRight moves back
      if (e.key === "ArrowLeft") step(1);
      else if (e.key === "ArrowRight") step(-1);
      else if (e.key === "Escape") close();
      else if (e.key === "+" || e.key === "=") setZoomed(true);
      else if (e.key === "-") setZoomed(false);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [openIndex, step, close]);

  if (images.length === 0) return null;
  const active = openIndex !== null ? images[openIndex] : null;

  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {images.map((img, i) => {
          const isPdf = img.mimeType === "application/pdf";
          const wide = i === 0 && images.length > 2;
          if (isPdf) {
            return (
              <li key={img.id} className="sm:col-span-2 lg:col-span-3">
                <a
                  href={img.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-4 rounded-[4px] border border-line bg-cream p-5 transition-colors hover:border-ink"
                >
                  <span className="flex items-center gap-3">
                    <span className="grid size-11 place-items-center rounded-[3px] bg-ink text-cream">
                      <FileText className="size-5" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-sm font-bold">{img.title || "فایل PDF کاتالوگ"}</span>
                      <span className="mt-0.5 block text-xs text-muted">مشاهده یا دانلود فایل اصلی</span>
                    </span>
                  </span>
                  <ExternalLink className="size-4 text-muted transition-colors group-hover:text-signal" aria-hidden="true" />
                </a>
              </li>
            );
          }
          return (
            <li key={img.id} className={wide ? "sm:col-span-2" : ""}>
              <button
                type="button"
                onClick={() => {
                  setOpenIndex(i);
                  setZoomed(false);
                }}
                className="group block w-full overflow-hidden rounded-[4px] border border-line bg-cream text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal"
                aria-label={`بزرگ‌نمایی تصویر: ${img.title || img.alt || "نمای پروژه"}`}
              >
                <span className="relative block overflow-hidden bg-paper-2">
                  <img
                    src={img.url}
                    alt={img.alt || img.title || "نمای پروژه"}
                    width={img.width || 1600}
                    height={img.height || 1000}
                    loading="lazy"
                    decoding="async"
                    className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                  <span className="absolute bottom-3 start-3 inline-flex items-center gap-1.5 rounded-full bg-ink/80 px-2.5 py-1 text-[0.68rem] text-cream opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                    <Expand className="size-3" aria-hidden="true" />
                    نمایش بزرگ
                  </span>
                </span>
                {(img.title || img.caption) && (
                  <span className="block px-4 py-3">
                    {img.title && <span className="block text-sm font-semibold text-ink">{img.title}</span>}
                    {img.caption && <span className="mt-0.5 block text-xs leading-6 text-muted">{img.caption}</span>}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {active && openIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`گالری تصاویر — ${active.title || "نمای پروژه"}`}
          className="lightbox-enter fixed inset-0 z-[70] flex flex-col bg-[#0d0f0d]/97 text-cream"
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
            touchStartX.current = null;
            if (Math.abs(dx) < 48) return;
            // Swipe left → next in RTL reading order
            step(dx < 0 ? 1 : -1);
          }}
        >
          <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 md:px-6">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{active.title || active.roleLabel || "نمای پروژه"}</p>
              <p className="text-xs text-cream/55">
                {active.roleLabel}
                <span className="mx-1.5" aria-hidden="true">·</span>
                {String(openIndex + 1).padStart(2, "0")} از {String(images.length).padStart(2, "0")}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="grid size-10 place-items-center rounded-[2px] border border-white/15 hover:bg-white/10"
                aria-label={zoomed ? "کوچک‌نمایی" : "بزرگ‌نمایی"}
                aria-pressed={zoomed}
              >
                {zoomed ? <ZoomOut className="size-4" /> : <ZoomIn className="size-4" />}
              </button>
              <button
                ref={closeRef}
                type="button"
                onClick={close}
                className="grid size-10 place-items-center rounded-[2px] border border-white/15 hover:bg-white/10"
                aria-label="بستن گالری"
              >
                <X className="size-5" />
              </button>
            </div>
          </div>

          <div className="relative flex flex-1 items-center justify-center overflow-auto p-3 md:p-8">
            <button
              type="button"
              onClick={() => step(1)}
              className="absolute start-2 top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-black/40 hover:bg-white/10 md:start-5"
              aria-label="تصویر بعدی"
            >
              <ChevronLeft className="size-5" />
            </button>
            <img
              key={active.id}
              src={active.url}
              alt={active.alt || active.title || "نمای پروژه"}
              className={`h-auto max-h-full rounded-[2px] object-contain shadow-2xl transition-transform duration-200 ${
                zoomed ? "max-w-none w-[150%] max-h-none cursor-zoom-out" : "max-w-full cursor-zoom-in"
              }`}
              onClick={() => setZoomed((z) => !z)}
            />
            <button
              type="button"
              onClick={() => step(-1)}
              className="absolute end-2 top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-black/40 hover:bg-white/10 md:end-5"
              aria-label="تصویر قبلی"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>

          {(active.caption || images.length > 1) && (
            <div className="border-t border-white/10 px-4 py-3 md:px-6">
              {active.caption && <p className="mx-auto mb-3 max-w-3xl text-center text-xs leading-6 text-cream/70">{active.caption}</p>}
              {images.length > 1 && (
                <div className="no-scrollbar flex justify-start gap-2 overflow-x-auto pb-1 md:justify-center">
                  {images.map((img, i) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => {
                        setOpenIndex(i);
                        setZoomed(false);
                      }}
                      className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-[2px] border ${
                        i === openIndex ? "border-signal" : "border-white/15 opacity-60 hover:opacity-100"
                      }`}
                      aria-label={`نمایش تصویر ${i + 1}`}
                      aria-current={i === openIndex ? "true" : undefined}
                    >
                      {img.mimeType === "application/pdf" ? (
                        <span className="grid h-full w-full place-items-center bg-white/10"><FileText className="size-4" /></span>
                      ) : (
                        <img src={img.url} alt="" className="h-full w-full object-cover" loading="lazy" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}
