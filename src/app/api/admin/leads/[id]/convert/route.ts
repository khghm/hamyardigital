import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, assertCsrf, handleApi, ok, requirePermission } from "@/lib/http";
import { logActivity } from "@/lib/activity";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("lead:write");
    const { id } = await params;
    const lead = await prisma.lead.findUnique({ where: { id } });
    if (!lead) throw new ApiError(404, "سرنخ پیدا نشد.");

    const existingCustomer = await prisma.customer.findFirst({
      where: { OR: [{ email: lead.email || "___none___" }, { phone: lead.phone || "___none___" }] },
    });

    const result = await prisma.$transaction(async (tx) => {
      const customer =
        existingCustomer ||
        (await tx.customer.create({
          data: {
            name: lead.name,
            company: lead.company,
            email: lead.email,
            phone: lead.phone,
            status: "active",
            notes: `تبدیل‌شده از سرنخ: ${lead.message.slice(0, 500)}`,
          },
        }));
      await tx.lead.update({ where: { id }, data: { status: "converted" } });
      await tx.leadNote.create({
        data: {
          leadId: id,
          userId: user.id,
          type: "status",
          content: `سرنخ به مشتری «${customer.name}» تبدیل شد.`,
        },
      });
      return customer;
    });

    await logActivity({
      userId: user.id,
      action: "convert",
      entityType: "lead",
      entityId: id,
      summary: `تبدیل سرنخ «${lead.name}» به مشتری`,
    });
    return ok({ customer: result });
  });
}
