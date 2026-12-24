import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, assertCsrf, handleApi, ok, parseBody, requirePermission } from "@/lib/http";
import { leadUpdateSchema } from "@/lib/validation";
import { LEAD_STATUSES } from "@/lib/constants";
import { parseOptionalDate } from "@/lib/crud";
import { logActivity } from "@/lib/activity";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("lead:write");
    const { id } = await params;
    const existing = await prisma.lead.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "سرنخ پیدا نشد.");
    const body = await parseBody(req, leadUpdateSchema);

    if (body.ownerId) {
      const owner = await prisma.user.findUnique({ where: { id: body.ownerId }, select: { id: true } });
      if (!owner) throw new ApiError(422, "مسئول پیگیری انتخاب‌شده معتبر نیست.");
    }

    const data: Record<string, unknown> = {};
    if (body.status) data.status = body.status;
    if (body.priority) data.priority = body.priority;
    if (body.ownerId !== undefined) data.ownerId = body.ownerId || null;
    if (body.nextFollowUpAt !== undefined) data.nextFollowUpAt = parseOptionalDate(body.nextFollowUpAt);

    const statusChanged = body.status && body.status !== existing.status;
    const lead = await prisma.$transaction(async (tx) => {
      const updated = await tx.lead.update({ where: { id }, data });
      if (statusChanged) {
        const label = LEAD_STATUSES.find((s) => s.value === body.status)?.label || body.status;
        await tx.leadNote.create({
          data: {
            leadId: id,
            userId: user.id,
            type: "status",
            content: `وضعیت سرنخ به «${label}» تغییر کرد.`,
          },
        });
      }
      return updated;
    });

    await logActivity({
      userId: user.id,
      action: "update",
      entityType: "lead",
      entityId: id,
      summary: `به‌روزرسانی سرنخ «${lead.name}»${statusChanged ? ` — وضعیت: ${body.status}` : ""}`,
    });
    return ok({ lead });
  });
}
