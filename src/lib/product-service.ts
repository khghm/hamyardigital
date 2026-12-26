import "server-only";
import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/http";
import { slugify } from "@/lib/slug";
import { contentToJson, normalizeProductContent, validateForPublish, type ProductContent } from "@/lib/portfolio";
import { logActivity } from "@/lib/activity";
import type { z } from "zod";
import type { productSchema } from "@/lib/validation";

export type ProductInput = z.infer<typeof productSchema>;
type ProductImageInput = NonNullable<ProductInput["images"]>[number];

async function resolveSlug(desired: string | null | undefined, title: string, excludeId?: string): Promise<string> {
  const base = desired && desired.trim() ? desired.trim() : slugify(title);
  let slug = base;
  let i = 2;
  for (;;) {
    const existing = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
    if (!existing || existing.id === excludeId) return slug;
    slug = `${base}-${i++}`;
    if (i > 500) throw new ApiError(409, "ساخت نامک یکتا ممکن نشد.");
  }
}

async function validateImages(images: ProductImageInput[]) {
  if (!images.length) return [];
  const ids = [...new Set(images.map((i) => i.mediaId))];
  const media = await prisma.mediaAsset.findMany({ where: { id: { in: ids } } });
  const map = new Map(media.map((m) => [m.id, m]));
  for (const img of images) {
    const asset = map.get(img.mediaId);
    if (!asset) throw new ApiError(400, "یکی از فایل‌های انتخاب‌شده در کتابخانه رسانه پیدا نشد.");
    if (asset.mimeType === "application/pdf" && img.role !== "attachment") {
      throw new ApiError(422, "فایل PDF فقط می‌تواند در نقش «پیوست» استفاده شود.");
    }
  }
  return images.map((img, index) => {
    const asset = map.get(img.mediaId)!;
    return {
      mediaId: img.mediaId,
      role: img.role,
      title: img.title || null,
      caption: img.caption || null,
      alt: img.alt || asset.alt || null,
      device: img.device || (img.role === "desktop_preview" ? "desktop" : img.role === "mobile_preview" ? "mobile" : null),
      sortOrder: img.sortOrder ?? index,
    };
  });
}

function industryConnect(industryId: string | null | undefined): string | null {
  return industryId && industryId.trim() ? industryId : null;
}

export async function createProduct(input: ProductInput, userId: string) {
  if (input.industryId) {
    const exists = await prisma.industry.findUnique({ where: { id: input.industryId }, select: { id: true } });
    if (!exists) throw new ApiError(422, "صنعت انتخاب‌شده معتبر نیست.");
  }
  const slug = await resolveSlug(input.slug, input.title);
  const images = await validateImages(input.images || []);
  const content: ProductContent = normalizeProductContent(input.content);
  const contentJson = contentToJson({ ...content, ...(input.siteUrl ? { siteUrl: input.siteUrl } : {}) });

  const product = await prisma.$transaction(async (tx) => {
    const created = await tx.product.create({
      data: {
        slug,
        title: input.title,
        type: input.type,
        origin: input.origin,
        status: "draft",
        industryId: industryConnect(input.industryId),
        summary: input.summary,
        description: input.description || "",
        siteUrl: input.siteUrl || null,
        clientName: input.clientName || null,
        year: input.year ?? null,
        featured: input.featured ?? false,
        sortOrder: input.sortOrder ?? 0,
        accent: input.accent || null,
        content: contentJson,
        seoTitle: input.seoTitle || null,
        seoDescription: input.seoDescription || null,
        images: { create: images },
      },
      include: { images: true },
    });
    return created;
  });

  await logActivity({
    userId,
    action: "create",
    entityType: "product",
    entityId: product.id,
    summary: `ایجاد محصول «${product.title}» (${product.type})`,
  });
  return product;
}

export async function updateProduct(id: string, input: ProductInput, userId: string) {
  const existing = await prisma.product.findUnique({ where: { id }, include: { images: true } });
  if (!existing) throw new ApiError(404, "محصول پیدا نشد.");
  if (input.industryId) {
    const exists = await prisma.industry.findUnique({ where: { id: input.industryId }, select: { id: true } });
    if (!exists) throw new ApiError(422, "صنعت انتخاب‌شده معتبر نیست.");
  }
  const slug = await resolveSlug(input.slug, input.title, id);
  const images = input.images !== undefined ? await validateImages(input.images) : null;
  const content: ProductContent = normalizeProductContent(input.content);
  const contentJson = contentToJson({ ...content, ...(input.siteUrl ? { siteUrl: input.siteUrl } : {}) });

  if (existing.status === "published") {
    const nextImages = images ?? existing.images;
    const errors = validateForPublish(
      {
        title: input.title,
        slug,
        type: input.type,
        origin: input.origin,
        summary: input.summary,
        industryId: industryConnect(input.industryId),
        content: contentJson,
        seoDescription: input.seoDescription || "",
      },
      nextImages as { role: string; mediaId: string }[],
    );
    if (errors.length) {
      throw new ApiError(422, "این پروژه منتشر شده است؛ تغییرات با شرایط انتشار هم‌خوانی ندارد.", { errors });
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (images) {
      await tx.productImage.deleteMany({ where: { productId: id } });
      for (const img of images) {
        await tx.productImage.create({ data: { ...img, productId: id } });
      }
    }
    return tx.product.update({
      where: { id },
      data: {
        slug,
        title: input.title,
        type: input.type,
        origin: input.origin,
        industryId: industryConnect(input.industryId),
        summary: input.summary,
        description: input.description || "",
        siteUrl: input.siteUrl || null,
        clientName: input.clientName || null,
        year: input.year ?? null,
        featured: input.featured ?? false,
        sortOrder: input.sortOrder ?? 0,
        accent: input.accent || null,
        content: contentJson,
        seoTitle: input.seoTitle || null,
        seoDescription: input.seoDescription || null,
      },
      include: { images: { orderBy: { sortOrder: "asc" } } },
    });
  });

  await logActivity({
    userId,
    action: "update",
    entityType: "product",
    entityId: id,
    summary: `ویرایش محصول «${updated.title}»`,
  });
  return updated;
}

export async function publishProduct(id: string, userId: string) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: { images: { include: { media: true } }, industry: true },
  });
  if (!product) throw new ApiError(404, "محصول پیدا نشد.");
  const errors = validateForPublish(product, product.images);
  if (errors.length) {
    throw new ApiError(422, `انتشار انجام نشد. ${errors.length} مورد باید تکمیل شود.`, { errors });
  }
  const updated = await prisma.product.update({
    where: { id },
    data: { status: "published", publishedAt: product.publishedAt ?? new Date() },
  });
  await logActivity({
    userId,
    action: "publish",
    entityType: "product",
    entityId: id,
    summary: `انتشار محصول «${product.title}»`,
  });
  return updated;
}

export async function unpublishProduct(id: string, userId: string) {
  const product = await prisma.product.findUnique({ where: { id }, select: { id: true, title: true } });
  if (!product) throw new ApiError(404, "محصول پیدا نشد.");
  const updated = await prisma.product.update({ where: { id }, data: { status: "draft" } });
  await logActivity({
    userId,
    action: "unpublish",
    entityType: "product",
    entityId: id,
    summary: `لغو انتشار «${product.title}»`,
  });
  return updated;
}

export async function archiveProduct(id: string, userId: string) {
  const product = await prisma.product.findUnique({ where: { id }, select: { id: true, title: true } });
  if (!product) throw new ApiError(404, "محصول پیدا نشد.");
  const updated = await prisma.product.update({ where: { id }, data: { status: "archived" } });
  await logActivity({
    userId,
    action: "archive",
    entityType: "product",
    entityId: id,
    summary: `بایگانی «${product.title}»`,
  });
  return updated;
}

export async function reorderProducts(ids: string[], userId: string) {
  const products = await prisma.product.findMany({ select: { id: true, sortOrder: true, updatedAt: true } });
  const byId = new Map(products.map((p) => [p.id, p]));
  if (ids.length !== products.length || ids.some((id) => !byId.has(id))) {
    throw new ApiError(409, "فهرست نمونه‌کارها تغییر کرده است. صفحه را دوباره بارگذاری کنید.");
  }
  const updates = ids.flatMap((id, index) => {
    const product = byId.get(id)!;
    if (product.sortOrder === index) return [];
    // Keep updatedAt unchanged: reordering must not look like a content edit.
    return [prisma.product.update({ where: { id }, data: { sortOrder: index, updatedAt: product.updatedAt } })];
  });
  if (updates.length) await prisma.$transaction(updates);
  if (updates.length) {
    await logActivity({
      userId,
      action: "reorder",
      entityType: "product",
      summary: `تغییر ترتیب نمایش ${ids.length} نمونه‌کار`,
    });
  }
  return { count: ids.length };
}

export async function deleteProduct(id: string, userId: string) {
  const product = await prisma.product.findUnique({ where: { id }, select: { id: true, title: true } });
  if (!product) throw new ApiError(404, "محصول پیدا نشد.");
  await prisma.product.delete({ where: { id } });
  await logActivity({
    userId,
    action: "delete",
    entityType: "product",
    entityId: id,
    summary: `حذف محصول «${product.title}»`,
  });
  return product;
}
