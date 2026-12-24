import "server-only";
import crypto from "node:crypto";
import path from "node:path";
import sharp, { type Metadata, type OutputInfo } from "sharp";
import { ALLOWED_IMAGE_EXT, ALLOWED_IMAGE_MIME } from "@/lib/constants";
import { ApiError } from "@/lib/http";

const IMAGE_MIMES: Record<string, string> = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
};

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

const MAX_DIMENSION = 6000;
const MAX_PIXELS = 60_000_000;

export type ProcessedUpload = {
  buffer: Buffer;
  mimeType: string;
  ext: string;
  width: number | null;
  height: number | null;
  originalName: string;
  hash: string;
  kind: "image" | "pdf";
};

export function maxImageBytes(): number {
  return Number(process.env.MAX_UPLOAD_MB || 8) * 1024 * 1024;
}

export function maxPdfBytes(): number {
  return Number(process.env.MAX_PDF_MB || 20) * 1024 * 1024;
}

export function sanitizeOriginalName(name: string): string {
  const base = path.basename(name || "file").replace(/[\u0000-\u001f<>:"|?*]/g, "").trim();
  return (base || "file").slice(0, 160);
}

function extensionOf(name: string): string {
  return path.extname(name).replace(".", "").toLowerCase();
}

export type UploadOptions = { allowPdf?: boolean };

export async function processUpload(file: File, options: UploadOptions = {}): Promise<ProcessedUpload> {
  const originalName = sanitizeOriginalName(file.name);
  const ext = extensionOf(originalName);
  const declared = (file.type || "").toLowerCase();
  const isPdf = declared === "application/pdf" || ext === "pdf";

  if (isPdf) {
    if (!options.allowPdf) {
      throw new ApiError(415, "این نوع فایل مجاز نیست. فقط تصویر JPEG، PNG، WebP یا AVIF بفرستید.");
    }
    if (ext !== "pdf" || (declared && declared !== "application/pdf")) {
      throw new ApiError(415, "پسوند و نوع فایل PDF باید با هم مطابقت داشته باشند.");
    }
    if (file.size > maxPdfBytes()) {
      throw new ApiError(413, `حجم فایل PDF بیشتر از ${process.env.MAX_PDF_MB || 20} مگابایت است.`);
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.subarray(0, 5).toString("latin1") !== "%PDF-") {
      throw new ApiError(415, "محتوای فایل PDF معتبر نیست.");
    }
    return {
      buffer,
      mimeType: "application/pdf",
      ext: "pdf",
      width: null,
      height: null,
      originalName,
      hash: crypto.createHash("sha256").update(buffer).digest("hex"),
      kind: "pdf",
    };
  }

  // Images only. Executables, HTML, scripts and SVG are rejected by the allow list.
  if (!ALLOWED_IMAGE_EXT.includes(ext as (typeof ALLOWED_IMAGE_EXT)[number])) {
    throw new ApiError(415, "فرمت فایل مجاز نیست. فرمت‌های مجاز: JPEG، PNG، WebP، AVIF");
  }
  if (declared && !ALLOWED_IMAGE_MIME.includes(declared as (typeof ALLOWED_IMAGE_MIME)[number])) {
    throw new ApiError(415, "نوع اعلام‌شده فایل با تصویر مجاز مطابقت ندارد.");
  }
  if (file.size <= 0) throw new ApiError(400, "فایل خالی است.");
  if (file.size > maxImageBytes()) {
    throw new ApiError(413, `حجم تصویر بیشتر از ${Number(process.env.MAX_UPLOAD_MB || 8)} مگابایت است.`);
  }

  const input = Buffer.from(await file.arrayBuffer());
  if (input.length > maxImageBytes()) throw new ApiError(413, "حجم تصویر مجاز نیست.");

  let meta: Metadata;
  try {
    meta = await sharp(input, { failOn: "error", limitInputPixels: MAX_PIXELS }).metadata();
  } catch {
    throw new ApiError(415, "فایل ارسالی یک تصویر معتبر نیست.");
  }
  const detectedFormat = meta.format || "";
  const detectedMime = IMAGE_MIMES[detectedFormat];
  if (!detectedMime || !ALLOWED_IMAGE_MIME.includes(detectedMime as (typeof ALLOWED_IMAGE_MIME)[number])) {
    throw new ApiError(415, "محتوای واقعی فایل تصویر مجاز نیست.");
  }
  // Extension and declared type must agree with the real content type.
  const expectedExt = MIME_TO_EXT[detectedMime];
  const normalizedExt = ext === "jpeg" ? "jpg" : ext;
  if (normalizedExt !== expectedExt) {
    throw new ApiError(415, "پسوند فایل با محتوای واقعی تصویر هم‌خوانی ندارد.");
  }
  if (declared && declared !== detectedMime) {
    throw new ApiError(415, "نوع اعلام‌شده فایل با محتوای واقعی تصویر هم‌خوانی ندارد.");
  }
  if ((meta.width || 0) > MAX_DIMENSION || (meta.height || 0) > MAX_DIMENSION) {
    throw new ApiError(413, "ابعاد تصویر بیش از حد مجاز است.");
  }

  let processed: { data: Buffer; info: OutputInfo };
  try {
    processed = await sharp(input, { failOn: "error", limitInputPixels: MAX_PIXELS })
      .rotate()
      .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84, effort: 4 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw new ApiError(415, "پردازش تصویر ممکن نشد. فایل ممکن است آسیب‌دیده باشد.");
  }

  return {
    buffer: processed.data,
    mimeType: "image/webp",
    ext: "webp",
    width: processed.info.width,
    height: processed.info.height,
    originalName,
    hash: crypto.createHash("sha256").update(processed.data).digest("hex"),
    kind: "image",
  };
}
