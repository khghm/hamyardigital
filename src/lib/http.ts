import { NextRequest, NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import { getCurrentUser, type SessionUser } from "@/lib/auth";
import { can, type Permission } from "@/lib/rbac";

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status, headers: { "Cache-Control": "no-store" } });
}

export function fail(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    { ok: false, error: message, details: details ?? null },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "127.0.0.1";
}

/**
 * CSRF defense for cookie-authenticated mutations:
 * - If the browser sends an Origin header it must match the request host.
 * - Requests without Origin must carry the custom X-Requested-With header
 *   (cross-site HTML forms cannot set custom headers).
 */
export function isSameOriginRequest(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      return !!host && originHost === host;
    } catch {
      return false;
    }
  }
  return req.headers.get("x-requested-with") === "hamyar-fetch";
}

export function assertCsrf(req: NextRequest) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return;
  if (!isSameOriginRequest(req)) {
    throw new ApiError(403, "درخواست نامعتبر است. صفحه را دوباره بارگذاری کنید.");
  }
}

export async function parseBody<T>(req: NextRequest, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new ApiError(400, "بدنه درخواست معتبر نیست.");
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new ApiError(422, "اطلاعات ارسال‌شده معتبر نیست.", formatZodIssues(result.error));
  }
  return result.data;
}

export function formatZodIssues(error: ZodError): { path: string; message: string }[] {
  return error.issues.map((issue) => ({
    path: issue.path.join(".") || "_",
    message: issue.message,
  }));
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, "برای انجام این عملیات باید وارد شوید.");
  return user;
}

export async function requirePermission(permission: Permission): Promise<SessionUser> {
  const user = await requireUser();
  if (!can(user.role, permission)) {
    throw new ApiError(403, "شما مجوز لازم برای این عملیات را ندارید.");
  }
  return user;
}

export async function handleApi(fn: () => Promise<NextResponse>): Promise<NextResponse> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof ApiError) {
      return fail(error.message, error.status, error.details);
    }
    if (error instanceof ZodError) {
      return fail("اطلاعات ارسال‌شده معتبر نیست.", 422, formatZodIssues(error));
    }
    if (typeof error === "object" && error && "code" in error && (error as { code?: string }).code === "P2002") {
      return fail("رکوردی با این شناسه یکتا از قبل وجود دارد.", 409);
    }
    console.error("[api] unhandled error:", error instanceof Error ? error.message : "unknown");
    return fail("خطای غیرمنتظره در سرور رخ داد.", 500);
  }
}
