import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import {
  createSession,
  destroyCurrentSession,
  hashPassword,
  revokeAllSessions,
  verifyPassword,
} from "@/lib/auth";
import { ApiError, assertCsrf, getClientIp, handleApi, ok, parseBody, requireUser } from "@/lib/http";
import { passwordChangeSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { logActivity } from "@/lib/activity";

export async function POST(req: NextRequest) {
  return handleApi(async () => {
    assertCsrf(req);
    const current = await requireUser();
    const ip = getClientIp(req);
    const limit = rateLimit(`password:${current.id}`, 5, 15 * 60 * 1000);
    if (!limit.ok) throw new ApiError(429, "تعداد تلاش‌ها زیاد است. کمی بعد دوباره تلاش کنید.");

    const body = await parseBody(req, passwordChangeSchema);
    const user = await prisma.user.findUnique({ where: { id: current.id } });
    if (!user) throw new ApiError(401, "نشست معتبر نیست.");
    const valid = await verifyPassword(body.currentPassword, user.passwordHash);
    if (!valid) throw new ApiError(400, "رمز عبور فعلی درست نیست.");

    const passwordHash = await hashPassword(body.newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, mustChangePassword: false, isDemo: false },
    });
    await revokeAllSessions(user.id);
    await createSession(user.id, ip, req.headers.get("user-agent"));
    await logActivity({
      userId: user.id,
      action: "password_change",
      entityType: "user",
      entityId: user.id,
      summary: `تغییر رمز عبور by ${user.username}`.replace("by", "توسط"),
    });
    return ok({ changed: true });
  });
}

void destroyCurrentSession;
