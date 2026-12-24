import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { handleApi, ok, requirePermission } from "@/lib/http";
import { mediaToBase } from "@/lib/media-view";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  return handleApi(async () => {
    await requirePermission("media:read");
    const sp = req.nextUrl.searchParams;
    const q = (sp.get("q") || "").trim().slice(0, 80);
    const type = sp.get("type") || "all";
    const page = Math.max(1, Math.min(500, Number.parseInt(sp.get("page") || "1", 10) || 1));
    const pageSize = Math.min(60, Math.max(12, Number.parseInt(sp.get("pageSize") || "36", 10) || 36));

    const where: Record<string, unknown> = {};
    const and: Record<string, unknown>[] = [];
    if (q) and.push({ OR: [{ originalName: { contains: q } }, { alt: { contains: q } }, { title: { contains: q } }] });
    if (type === "pdf") and.push({ mimeType: "application/pdf" });
    else if (type === "image") and.push({ mimeType: { not: "application/pdf" } });
    if (and.length) where.AND = and;

    const [items, total] = await Promise.all([
      prisma.mediaAsset.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
      prisma.mediaAsset.count({ where }),
    ]);
    return ok({ items: items.map(mediaToBase), total, page, pages: Math.max(1, Math.ceil(total / pageSize)) });
  });
}
