import "server-only";
import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/http";
import { getStorage } from "@/lib/storage";
import { processUpload } from "@/lib/upload";

function storageKeyFor(ext: string): string {
  const now = new Date();
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `uploads/${yyyy}/${mm}/${crypto.randomUUID()}.${ext}`;
}

export type SaveMediaParams = {
  file: File;
  userId: string;
  allowPdf?: boolean;
  visibility?: "public" | "private";
  alt?: string | null;
  title?: string | null;
};

export async function saveUploadedMedia(params: SaveMediaParams) {
  const processed = await processUpload(params.file, { allowPdf: params.allowPdf });
  const existing = await prisma.mediaAsset.findFirst({ where: { hash: processed.hash, mimeType: processed.mimeType } });
  if (existing) {
    if (!params.title && (params.alt !== undefined || params.alt === null) && params.alt) {
      await prisma.mediaAsset.update({ where: { id: existing.id }, data: { alt: params.alt } });
    }
    return { asset: existing, deduped: true };
  }
  const storage = getStorage();
  const key = storageKeyFor(processed.ext);
  await storage.put(key, processed.buffer);
  try {
    const asset = await prisma.mediaAsset.create({
      data: {
        originalName: processed.originalName,
        storedName: key.split("/").pop() || key,
        mimeType: processed.mimeType,
        size: processed.buffer.length,
        width: processed.width,
        height: processed.height,
        hash: processed.hash,
        storageProvider: storage.name,
        storageKey: key,
        visibility: params.visibility || "public",
        alt: params.alt || null,
        title: params.title || null,
        uploadedById: params.userId,
      },
    });
    return { asset, deduped: false };
  } catch (error) {
    await storage.remove(key).catch(() => null);
    throw error;
  }
}

export async function replaceMediaFile(mediaId: string, file: File) {
  const asset = await prisma.mediaAsset.findUnique({ where: { id: mediaId } });
  if (!asset) throw new ApiError(404, "فایل پیدا نشد.");
  if (asset.mimeType === "application/pdf") {
    throw new ApiError(400, "جایگزینی فایل PDF از این مسیر پشتیبانی نمی‌شود؛ فایل جدید بارگذاری کنید.");
  }
  const processed = await processUpload(file, { allowPdf: false });
  const storage = getStorage();
  const newKey = storageKeyFor(processed.ext);
  await storage.put(newKey, processed.buffer);
  try {
    const updated = await prisma.mediaAsset.update({
      where: { id: mediaId },
      data: {
        originalName: processed.originalName,
        storedName: newKey.split("/").pop() || newKey,
        mimeType: processed.mimeType,
        size: processed.buffer.length,
        width: processed.width,
        height: processed.height,
        hash: processed.hash,
        storageProvider: storage.name,
        storageKey: newKey,
      },
    });
    if (asset.storageKey !== newKey) await storage.remove(asset.storageKey).catch(() => null);
    return updated;
  } catch (error) {
    await storage.remove(newKey).catch(() => null);
    throw error;
  }
}

export type MediaUsage = { type: string; id: string; title: string; detail?: string };

export async function mediaUsage(mediaId: string): Promise<MediaUsage[]> {
  const [productImages, services, posts, industries, pages] = await Promise.all([
    prisma.productImage.findMany({
      where: { mediaId },
      include: { product: { select: { id: true, title: true } } },
    }),
    prisma.service.findMany({ where: { coverId: mediaId }, select: { id: true, title: true } }),
    prisma.post.findMany({ where: { coverId: mediaId }, select: { id: true, title: true } }),
    prisma.industry.findMany({ where: { imageId: mediaId }, select: { id: true, name: true } }),
    prisma.page.findMany({ select: { id: true, title: true, blocks: true } }),
  ]);
  const usages: MediaUsage[] = [];
  for (const pi of productImages) {
    usages.push({ type: "نمونه‌کار", id: pi.product.id, title: pi.product.title, detail: pi.role });
  }
  for (const s of services) usages.push({ type: "خدمت", id: s.id, title: s.title });
  for (const p of posts) usages.push({ type: "مقاله", id: p.id, title: p.title });
  for (const i of industries) usages.push({ type: "صنعت", id: i.id, title: i.name });
  for (const page of pages) {
    if (page.blocks.includes(mediaId)) usages.push({ type: "صفحه", id: page.id, title: page.title });
  }
  return usages;
}

export async function deleteMediaAsset(mediaId: string) {
  const asset = await prisma.mediaAsset.findUnique({ where: { id: mediaId } });
  if (!asset) throw new ApiError(404, "فایل پیدا نشد.");
  const usages = await mediaUsage(mediaId);
  if (usages.length > 0) {
    throw new ApiError(
      409,
      `این فایل در ${usages.length} مورد استفاده شده است و حذف امن ممکن نیست. ابتدا آن را از موارد استفاده جدا کنید.`,
      usages,
    );
  }
  await prisma.mediaAsset.delete({ where: { id: mediaId } });
  await getStorage().remove(asset.storageKey).catch(() => null);
  return asset;
}
