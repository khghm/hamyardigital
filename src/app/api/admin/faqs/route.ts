import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApi, ok, parseBody, requirePermission } from "@/lib/http";
import { faqSchema } from "@/lib/validation";
import { logActivity } from "@/lib/activity";

export async function POST(req: NextRequest) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("faq:write");
    const body = await parseBody(req, faqSchema);
    const faq = await prisma.faq.create({ data: body });
    await logActivity({ userId: user.id, action: "create", entityType: "faq", entityId: faq.id, summary: `ایجاد پرسش «${faq.question.slice(0, 60)}»` });
    return ok({ faq }, 201);
  });
}
