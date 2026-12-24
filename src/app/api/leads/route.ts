import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, assertCsrf, getClientIp, handleApi, ok, parseBody } from "@/lib/http";
import { leadSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { logActivity } from "@/lib/activity";
import { LEAD_SOURCES } from "@/lib/constants";

export async function POST(req: NextRequest) {
  return handleApi(async () => {
    assertCsrf(req);
    const ip = getClientIp(req);
    const limit = rateLimit(`lead:ip:${ip}`, 5, 10 * 60 * 1000);
    if (!limit.ok) {
      throw new ApiError(429, "تعداد ارسال پیام از این دستگاه زیاد است. لطفاً چند دقیقه دیگر دوباره تلاش کنید.");
    }
    const body = await parseBody(req, leadSchema);
    // Honeypot: bots fill hidden fields. Pretend success, store nothing.
    if (body.website && body.website.trim().length > 0) {
      return ok({ received: true });
    }
    const sourceLabel = LEAD_SOURCES.find((s) => s.value === body.source)?.label || "فرم تماس";
    const lead = await prisma.lead.create({
      data: {
        name: body.name,
        company: body.company || null,
        email: body.email || null,
        phone: body.phone || null,
        subject: body.subject || null,
        message: body.message,
        source: body.source,
        budget: body.budget || null,
        serviceInterest: body.serviceInterest || null,
      },
    });
    await logActivity({
      action: "create",
      entityType: "lead",
      entityId: lead.id,
      summary: `درخواست جدید از ${sourceLabel}: ${body.name}`,
      meta: { source: body.source },
    });
    return ok({ received: true, id: lead.id }, 201);
  });
}
