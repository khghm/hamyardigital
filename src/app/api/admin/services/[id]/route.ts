import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, assertCsrf, handleApi, ok, parseBody, requirePermission } from "@/lib/http";
import { serviceSchema } from "@/lib/validation";
import { uniqueSlugFor } from "@/lib/crud";
import { logActivity } from "@/lib/activity";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("service:write");
    const { id } = await params;
    const existing = await prisma.service.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "خدمت پیدا نشد.");
    const body = await parseBody(req, serviceSchema);
    const slug = await uniqueSlugFor(prisma.service, body.slug, body.title, id);
    const service = await prisma.service.update({
      where: { id },
      data: {
        slug,
        title: body.title,
        tagline: body.tagline,
        summary: body.summary,
        problem: body.problem || "",
        solution: body.solution || "",
        features: JSON.stringify(body.features || []),
        deliverables: JSON.stringify(body.deliverables || []),
        process: JSON.stringify(body.process || []),
        icon: body.icon || null,
        coverId: body.coverId || null,
        category: body.category || null,
        sortOrder: body.sortOrder ?? 0,
        published: body.published ?? true,
        featured: body.featured ?? false,
        seoTitle: body.seoTitle || null,
        seoDescription: body.seoDescription || null,
      },
    });
    await logActivity({ userId: user.id, action: "update", entityType: "service", entityId: id, summary: `ویرایش خدمت «${service.title}»` });
    return ok({ service });
  });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("service:write");
    const { id } = await params;
    const existing = await prisma.service.findUnique({ where: { id }, select: { title: true } });
    if (!existing) throw new ApiError(404, "خدمت پیدا نشد.");
    await prisma.service.delete({ where: { id } });
    await logActivity({ userId: user.id, action: "delete", entityType: "service", entityId: id, summary: `حذف خدمت «${existing.title}»` });
    return ok({ deleted: true });
  });
}
