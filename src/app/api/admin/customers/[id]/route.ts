import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, assertCsrf, handleApi, ok, parseBody, requirePermission } from "@/lib/http";
import { customerSchema } from "@/lib/validation";
import { logActivity } from "@/lib/activity";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("customer:write");
    const { id } = await params;
    const existing = await prisma.customer.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "مشتری پیدا نشد.");
    const body = await parseBody(req, customerSchema);
    const customer = await prisma.customer.update({
      where: { id },
      data: {
        name: body.name,
        company: body.company || null,
        email: body.email || null,
        phone: body.phone || null,
        industry: body.industry || null,
        status: body.status,
        notes: body.notes || null,
      },
    });
    await logActivity({ userId: user.id, action: "update", entityType: "customer", entityId: id, summary: `ویرایش مشتری «${customer.name}»` });
    return ok({ customer });
  });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("customer:write");
    const { id } = await params;
    const existing = await prisma.customer.findUnique({ where: { id }, select: { name: true } });
    if (!existing) throw new ApiError(404, "مشتری پیدا نشد.");
    await prisma.customer.delete({ where: { id } });
    await logActivity({ userId: user.id, action: "delete", entityType: "customer", entityId: id, summary: `حذف مشتری «${existing.name}»` });
    return ok({ deleted: true });
  });
}
