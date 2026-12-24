import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword, publicUser, revokeAllSessions } from "@/lib/auth";
import { ApiError, assertCsrf, handleApi, ok, parseBody, requirePermission } from "@/lib/http";
import { userUpdateSchema } from "@/lib/validation";
import { logActivity } from "@/lib/activity";

type Params = { params: Promise<{ id: string }> };

async function countOtherActiveAdmins(excludeId: string) {
  return prisma.user.count({ where: { role: "ADMIN", active: true, id: { not: excludeId } } });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const actor = await requirePermission("user:write");
    const { id } = await params;
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) throw new ApiError(404, "کاربر پیدا نشد.");
    const body = await parseBody(req, userUpdateSchema);

    const losesAdmin = target.role === "ADMIN" && (body.role !== "ADMIN" || body.active === false);
    if (losesAdmin && (await countOtherActiveAdmins(id)) === 0) {
      throw new ApiError(400, "حداقل یک مدیر کل فعال باید باقی بماند.");
    }
    if (target.id === actor.id && body.active === false) {
      throw new ApiError(400, "نمی‌توانید حساب خودتان را غیرفعال کنید.");
    }

    const data: Record<string, unknown> = {
      name: body.name,
      email: body.email || null,
      role: body.role,
      active: body.active ?? true,
    };
    let passwordChanged = false;
    if (body.password) {
      data.passwordHash = await hashPassword(body.password);
      data.mustChangePassword = true;
      passwordChanged = true;
    }
    if (target.isDemo && body.password) data.isDemo = false;

    const user = await prisma.user.update({ where: { id }, data });
    if (passwordChanged) await revokeAllSessions(id);
    if (body.active === false) await revokeAllSessions(id);

    await logActivity({
      userId: actor.id,
      action: "update",
      entityType: "user",
      entityId: id,
      summary: `ویرایش کاربر «${user.username}»${passwordChanged ? " (تغییر رمز)" : ""}`,
    });
    return ok({ user: publicUser(user) });
  });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const actor = await requirePermission("user:write");
    const { id } = await params;
    if (id === actor.id) throw new ApiError(400, "نمی‌توانید حساب خودتان را حذف کنید.");
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) throw new ApiError(404, "کاربر پیدا نشد.");
    if (target.role === "ADMIN" && (await countOtherActiveAdmins(id)) === 0) {
      throw new ApiError(400, "حداقل یک مدیر کل فعال باید باقی بماند.");
    }
    await revokeAllSessions(id);
    await prisma.user.delete({ where: { id } });
    await logActivity({ userId: actor.id, action: "delete", entityType: "user", entityId: id, summary: `حذف کاربر «${target.username}»` });
    return ok({ deleted: true });
  });
}
