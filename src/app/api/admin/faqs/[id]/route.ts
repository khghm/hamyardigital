import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, assertCsrf, handleApi, ok, parseBody, requirePermission } from "@/lib/http";
import { faqSchema } from "@/lib/validation";
import { logActivity } from "@/lib/activity";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("faq:write");
    const { id } = await params;
    const existing = await prisma.faq.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "پرسش پیدا نشد.");
    const body = await parseBody(req, faqSchema);
    const faq = await prisma.faq.update({ where: { id }, data: body });
    await logActivity({ userId: user.id, action: "update", entityType: "faq", entityId: id, summary: `ویرایش پرسش «${faq.question.slice(0, 60)}»` });
    return ok({ faq });
  });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("faq:write");
    const { id } = await params;
    const existing = await prisma.faq.findUnique({ where: { id }, select: { question: true } });
    if (!existing) throw new ApiError(404, "پرسش پیدا نشد.");
    await prisma.faq.delete({ where: { id } });
    await logActivity({ userId: user.id, action: "delete", entityType: "faq", entityId: id, summary: `حذف پرسش «${existing.question.slice(0, 60)}»` });
    return ok({ deleted: true });
  });
}
