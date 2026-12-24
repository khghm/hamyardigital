import "server-only";
import { prisma } from "@/lib/db";
import type { MediaUsage } from "@/lib/media";

/** Batch-compute media usage for the whole library (avoids N+1 queries). */
export async function getAllMediaUsage(): Promise<Record<string, MediaUsage[]>> {
  const [productImages, services, posts, industries, pages] = await Promise.all([
    prisma.productImage.findMany({
      select: { mediaId: true, role: true, product: { select: { id: true, title: true } } },
    }),
    prisma.service.findMany({ where: { coverId: { not: null } }, select: { id: true, title: true, coverId: true } }),
    prisma.post.findMany({ where: { coverId: { not: null } }, select: { id: true, title: true, coverId: true } }),
    prisma.industry.findMany({ where: { imageId: { not: null } }, select: { id: true, name: true, imageId: true } }),
    prisma.page.findMany({ select: { id: true, title: true, blocks: true } }),
  ]);
  const map: Record<string, MediaUsage[]> = {};
  const add = (mediaId: string, usage: MediaUsage) => {
    (map[mediaId] ||= []).push(usage);
  };
  for (const pi of productImages) add(pi.mediaId, { type: "نمونه‌کار", id: pi.product.id, title: pi.product.title, detail: pi.role });
  for (const s of services) if (s.coverId) add(s.coverId, { type: "خدمت", id: s.id, title: s.title });
  for (const p of posts) if (p.coverId) add(p.coverId, { type: "مقاله", id: p.id, title: p.title });
  for (const i of industries) if (i.imageId) add(i.imageId, { type: "صنعت", id: i.id, title: i.name });
  for (const page of pages) {
    for (const [mediaId, list] of Object.entries(map)) {
      if (list.some((u) => u.type === "صفحه" && u.id === page.id)) continue;
      if (page.blocks.includes(mediaId)) add(mediaId, { type: "صفحه", id: page.id, title: page.title });
    }
  }
  return map;
}
