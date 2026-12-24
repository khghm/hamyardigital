import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, assertCsrf, handleApi, ok, parseBody, requirePermission } from "@/lib/http";
import { industrySchema } from "@/lib/validation";
import { uniqueSlugFor } from "@/lib/crud";
import { logActivity } from "@/lib/activity";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("industry:write");
    const { id } = await params;
    const existing = await prisma.industry.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "صنعت پیدا نشد.");
    const body = await parseBody(req, industrySchema);
    const slug = await uniqueSlugFor(prisma.industry, body.slug, body.name, id);
    const industry = await prisma.industry.update({
      where: { id },
      data: {
        slug,
        name: body.name,
        description: body.description,
        intro: body.intro || null,
        challenges: JSON.stringify(body.challenges || []),
        solutions: JSON.stringify(body.solutions || []),
        imageId: body.imageId || null,
        sortOrder: body.sortOrder ?? 0,
        published: body.published ?? true,
        featured: body.featured ?? false,
      },
    });
    await logActivity({ userId: user.id, action: "update", entityType: "industry", entityId: id, summary: `ویرایش صنعت «${industry.name}»` });
    return ok({ industry });
  });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("industry:write");
    const { id } = await params;
    const existing = await prisma.industry.findUnique({ where: { id }, select: { name: true } });
    if (!existing) throw new ApiError(404, "صنعت پیدا نشد.");
    await prisma.industry.delete({ where: { id } });
    await logActivity({ userId: user.id, action: "delete", entityType: "industry", entityId: id, summary: `حذف صنعت «${existing.name}»` });
    return ok({ deleted: true });
  });
}
