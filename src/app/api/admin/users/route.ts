import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword, publicUser } from "@/lib/auth";
import { ApiError, assertCsrf, handleApi, ok, parseBody, requirePermission } from "@/lib/http";
import { userCreateSchema } from "@/lib/validation";
import { logActivity } from "@/lib/activity";

export async function POST(req: NextRequest) {
  return handleApi(async () => {
    assertCsrf(req);
    const actor = await requirePermission("user:write");
    const body = await parseBody(req, userCreateSchema);
    const username = body.username.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { username }, select: { id: true } });
    if (existing) throw new ApiError(409, "این نام کاربری قبلاً ثبت شده است.");
    const passwordHash = await hashPassword(body.password);
    const user = await prisma.user.create({
      data: {
        username,
        name: body.name,
        email: body.email || null,
        role: body.role,
        active: body.active ?? true,
        passwordHash,
        mustChangePassword: true,
      },
    });
    await logActivity({
      userId: actor.id,
      action: "create",
      entityType: "user",
      entityId: user.id,
      summary: `ایجاد کاربر «${user.username}» با نقش ${user.role}`,
    });
    return ok({ user: publicUser(user) }, 201);
  });
}
