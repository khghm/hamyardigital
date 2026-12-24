import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, assertCsrf, handleApi, ok, parseBody, requirePermission } from "@/lib/http";
import { leadNoteSchema } from "@/lib/validation";
import { logActivity } from "@/lib/activity";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("lead:write");
    const { id } = await params;
    const lead = await prisma.lead.findUnique({ where: { id }, select: { id: true, name: true } });
    if (!lead) throw new ApiError(404, "سرنخ پیدا نشد.");
    const body = await parseBody(req, leadNoteSchema);
    const note = await prisma.leadNote.create({
      data: { leadId: id, userId: user.id, type: body.type, content: body.content, outcome: body.outcome || null },
      include: { user: { select: { name: true } } },
    });
    await logActivity({
      userId: user.id,
      action: "note",
      entityType: "lead",
      entityId: id,
      summary: `ثبت ${body.type === "call" ? "نتیجه تماس" : "یادداشت"} برای سرنخ «${lead.name}»`,
    });
    return ok({ note: { id: note.id, type: note.type, content: note.content, outcome: note.outcome, createdAt: note.createdAt, userName: note.user?.name || "سیستم" } }, 201);
  });
}
