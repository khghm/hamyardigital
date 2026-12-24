"use client";

import { useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, RefreshCw, UploadCloud, XCircle } from "lucide-react";
import type { UploadedAsset } from "@/lib/media-view";
import { formatBytes, toFa } from "@/lib/format";

type UploadError = { name: string; message: string };

export function MediaUploader({
  onUploaded,
  allowPdf = false,
  compact = false,
  label,
  visibility = "public",
}: {
  onUploaded: (assets: UploadedAsset[]) => void;
  allowPdf?: boolean;
  compact?: boolean;
  label?: string;
  visibility?: "public" | "private";
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [errors, setErrors] = useState<UploadError[]>([]);
  const [success, setSuccess] = useState("");
  const [retryFiles, setRetryFiles] = useState<File[]>([]);
  const [currentNames, setCurrentNames] = useState<string[]>([]);

  function upload(files: File[]) {
    if (!files.length || pending) return;
    setErrors([]);
    setSuccess("");
    setRetryFiles([]);
    setPending(true);
    setProgress(0);
    setCurrentNames(files.map((f) => f.name).slice(0, 4));

    const fd = new FormData();
    for (const file of files) fd.append("files", file);
    if (allowPdf) fd.append("allowPdf", "true");
    fd.append("visibility", visibility);

    const xhr = new XMLHttpRequest();
    xhrRef.current = xhr;
    xhr.open("POST", "/api/media/upload");
    xhr.setRequestHeader("X-Requested-With", "hamyar-fetch");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100));
    };
    const finish = () => {
      setPending(false);
      xhrRef.current = null;
      if (inputRef.current) inputRef.current.value = "";
    };
    xhr.onerror = () => {
      finish();
      setErrors([{ name: "بارگذاری", message: "ارتباط با سرور قطع شد. دوباره تلاش کنید." }]);
      setRetryFiles(files);
    };
    xhr.onabort = () => {
      finish();
      setSuccess("بارگذاری لغو شد.");
    };
    xhr.onload = () => {
      finish();
      let data: { ok?: boolean; error?: string; data?: { assets?: UploadedAsset[]; errors?: UploadError[] }; details?: { errors?: UploadError[] } } | null = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        data = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && data?.ok && data.data?.assets) {
        const assets = data.data.assets;
        onUploaded(assets);
        const dedupedCount = assets.filter((a) => a.deduped).length;
        setSuccess(
          `${toFa(assets.length)} فایل بارگذاری شد${dedupedCount ? ` (${toFa(dedupedCount)} مورد مشابه از قبل موجود بود)` : ""}.`,
        );
        if (data.data.errors?.length) setErrors(data.data.errors);
      } else {
        const errs = data?.details?.errors || (data?.data?.errors ?? []);
        setErrors(errs.length ? errs : [{ name: "بارگذاری", message: data?.error || "بارگذاری ناموفق بود." }]);
        setRetryFiles(files);
      }
    };
    xhr.send(fd);
  }

  function cancel() {
    xhrRef.current?.abort();
  }

  if (compact) {
    return (
      <div className="inline-flex flex-col items-start gap-1.5">
        <input
          ref={inputRef}
          type="file"
          accept={allowPdf ? "image/jpeg,image/png,image/webp,image/avif,application/pdf" : "image/jpeg,image/png,image/webp,image/avif"}
          multiple
          className="sr-only"
          onChange={(e) => upload(Array.from(e.target.files || []))}
          aria-label={label || "بارگذاری فایل از سیستم"}
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={pending}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-[2px] border border-ink/25 bg-cream px-3 text-[0.72rem] font-semibold hover:border-ink disabled:opacity-50"
          >
            {pending ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <UploadCloud className="size-3.5" aria-hidden="true" />}
            {pending ? `بارگذاری ${toFa(progress)}٪` : label || "بارگذاری از سیستم"}
          </button>
          {pending && (
            <button type="button" onClick={cancel} className="inline-flex min-h-9 items-center gap-1 rounded-[2px] px-2 text-[0.7rem] font-medium text-[#b42318] hover:bg-[#b42318]/10">
              <XCircle className="size-3.5" aria-hidden="true" /> لغو
            </button>
          )}
          {retryFiles.length > 0 && !pending && (
            <button type="button" onClick={() => upload(retryFiles)} className="inline-flex min-h-9 items-center gap-1 rounded-[2px] px-2 text-[0.7rem] font-semibold text-ink hover:text-signal">
              <RefreshCw className="size-3.5" aria-hidden="true" /> تلاش دوباره
            </button>
          )}
        </div>
        {success && (
          <p role="status" className="inline-flex items-center gap-1 text-[0.68rem] text-moss">
            <CheckCircle2 className="size-3.5" aria-hidden="true" /> {success}
          </p>
        )}
        {errors.length > 0 && (
          <ul role="alert" className="space-y-1">
            {errors.map((e, i) => (
              <li key={i} className="flex items-start gap-1 text-[0.68rem] leading-5 text-[#b42318]">
                <AlertCircle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
                <span><strong>{e.name}:</strong> {e.message}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={allowPdf ? "image/jpeg,image/png,image/webp,image/avif,application/pdf" : "image/jpeg,image/png,image/webp,image/avif"}
        multiple
        className="sr-only"
        onChange={(e) => upload(Array.from(e.target.files || []))}
        aria-label="انتخاب فایل برای بارگذاری"
      />
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          upload(Array.from(e.dataTransfer.files || []));
        }}
        className={`rounded-[4px] border-2 border-dashed px-5 py-7 text-center transition-colors ${
          dragOver ? "border-signal bg-signal/[0.05]" : "border-line bg-paper"
        }`}
      >
        <UploadCloud className="mx-auto size-7 text-muted" aria-hidden="true" />
        <p className="mt-3 text-sm font-semibold">فایل‌ها را اینجا رها کنید یا از سیستم انتخاب کنید</p>
        <p className="mt-1 text-xs leading-6 text-muted">
          تصاویر JPEG، PNG، WebP یا AVIF — حداکثر ۸ مگابایت برای هر تصویر
          {allowPdf ? " — PDF برای پیوست" : ""}. تصاویر بهینه‌سازی و به WebP تبدیل می‌شوند.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={pending}
            className="inline-flex min-h-10 items-center gap-2 rounded-[2px] bg-ink px-4 text-xs font-semibold text-cream hover:bg-signal disabled:opacity-50"
          >
            {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <UploadCloud className="size-4" aria-hidden="true" />}
            {pending ? "در حال بارگذاری…" : "انتخاب فایل از سیستم"}
          </button>
          {pending && (
            <button type="button" onClick={cancel} className="inline-flex min-h-10 items-center gap-1.5 rounded-[2px] border border-line px-4 text-xs font-semibold text-[#b42318] hover:border-[#b42318]">
              <XCircle className="size-4" aria-hidden="true" /> لغو
            </button>
          )}
        </div>
      </div>

      {pending && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-muted">
            <span className="truncate">{currentNames.join("، ")}{currentNames.length > 4 ? "…" : ""}</span>
            <span>{toFa(progress)}٪</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper-3" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="پیشرفت بارگذاری">
            <div className="h-full rounded-full bg-signal transition-[width] duration-200" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {success && (
        <p role="status" className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-moss">
          <CheckCircle2 className="size-4" aria-hidden="true" /> {success}
        </p>
      )}

      {errors.length > 0 && (
        <div role="alert" className="mt-3 rounded-[3px] border border-[#b42318]/30 bg-[#b42318]/[0.05] px-3 py-2.5">
          <ul className="space-y-1">
            {errors.map((e, i) => (
              <li key={i} className="flex items-start gap-1.5 text-xs leading-6 text-[#8f1b12]">
                <AlertCircle className="mt-1 size-3.5 shrink-0" aria-hidden="true" />
                <span><strong>{e.name}:</strong> {e.message}</span>
              </li>
            ))}
          </ul>
          {retryFiles.length > 0 && (
            <button type="button" onClick={() => upload(retryFiles)} className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-ink hover:text-signal">
              <RefreshCw className="size-3.5" aria-hidden="true" /> تلاش دوباره ({formatBytes(retryFiles.reduce((n, f) => n + f.size, 0))})
            </button>
          )}
        </div>
      )}
    </div>
  );
}
