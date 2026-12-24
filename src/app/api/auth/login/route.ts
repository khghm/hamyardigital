import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import {
  createSession,
  hasUnsafeDemoConfig,
  hashPassword,
  isDemoLoginAllowed,
  verifyPassword,
} from "@/lib/auth";
import { ApiError, assertCsrf, getClientIp, handleApi, ok, parseBody } from "@/lib/http";
import { loginSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { logActivity } from "@/lib/activity";

// Pre-computed dummy hash so unknown usernames cost the same as real ones.
const DUMMY_HASH = "$2b$11$C6UzMDM.H6dfI/f/IKcEe.2j5J0lK1V3jT9m0oQcKk1J2G7m7k6q";

export async function POST(req: NextRequest) {
  return handleApi(async () => {
    assertCsrf(req);
    const ip = getClientIp(req);

    const ipLimit = rateLimit(`login:ip:${ip}`, 20, 15 * 60 * 1000);
    if (!ipLimit.ok) {
      throw new ApiError(429, `تلاش‌های ورود بیش از حد مجاز است. ${ipLimit.retryAfterSeconds} ثانیه دیگر دوباره تلاش کنید.`);
    }

    const body = await parseBody(req, loginSchema);
    const username = body.username.toLowerCase();
    const userLimit = rateLimit(`login:user:${ip}:${username}`, 6, 15 * 60 * 1000);
    if (!userLimit.ok) {
      throw new ApiError(429, `تلاش‌های ورود بیش از حد مجاز است. ${userLimit.retryAfterSeconds} ثانیه دیگر دوباره تلاش کنید.`);
    }

    const user = await prisma.user.findUnique({ where: { username } });
    if (!user) {
      await verifyPassword(body.password, DUMMY_HASH);
      throw new ApiError(401, "نام کاربری یا رمز عبور درست نیست.");
    }

    if (user.isDemo && !isDemoLoginAllowed()) {
      if (hasUnsafeDemoConfig()) {
        console.error("[security] ENABLE_DEMO_ADMIN is set in production and was refused (fail-closed).");
      }
      throw new ApiError(403, "ورود با حساب نمایشی در این محیط غیرفعال است.");
    }

    if (!user.active) {
      throw new ApiError(403, "این حساب غیرفعال شده است. با مدیر سیستم تماس بگیرید.");
    }

    const valid = await verifyPassword(body.password, user.passwordHash);
    if (!valid) {
      throw new ApiError(401, "نام کاربری یا رمز عبور درست نیست.");
    }

    await createSession(user.id, ip, req.headers.get("user-agent"));
    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    await logActivity({
      userId: user.id,
      action: "login",
      entityType: "user",
      entityId: user.id,
      summary: `ورود موفق ${user.username}`,
    });

    return ok({
      user: { id: user.id, username: user.username, name: user.name, role: user.role, mustChangePassword: user.mustChangePassword },
      redirect: "/admin",
    });
  });
}

// Silence unused import warning if hashPassword is needed by future flows
void hashPassword;
