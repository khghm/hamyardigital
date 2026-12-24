import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, assertCsrf, handleApi, ok, parseBody, requirePermission } from "@/lib/http";
import { pageSchema } from "@/lib/validation";
import { uniqueSlugFor } from "@/lib/crud";
import { logActivity } from "@/lib/activity";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("page:write");
    const { id } = await params;
    const existing = await prisma.page.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "صفحه پیدا نشد.");
    const body = await parseBody(req, pageSchema);
    const slug = await uniqueSlugFor(prisma.page, body.slug, body.title, id);
    const page = await prisma.page.update({
      where: { id },
      data: {
        slug,
        title: body.title,
        excerpt: body.excerpt || null,
        blocks: JSON.stringify(body.blocks || []),
        status: body.status,
        seoTitle: body.seoTitle || null,
        seoDescription: body.seoDescription || null,
      },
    });
    await logActivity({ userId: user.id, action: "update", entityType: "page", entityId: id, summary: `ویرایش صفحه «${page.title}»` });
    return ok({ page });
  });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("page:write");
    const { id } = await params;
    const existing = await prisma.page.findUnique({ where: { id }, select: { title: true, slug: true } });
    if (!existing) throw new ApiError(404, "صفحه پیدا نشد.");
    await prisma.page.delete({ where: { id } });
    await logActivity({ userId: user.id, action: "delete", entityType: "page", entityId: id, summary: `حذف صفحه «${existing.title}»` });
    return ok({ deleted: true });
  });
}
