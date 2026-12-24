import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, assertCsrf, handleApi, ok, parseBody, requirePermission } from "@/lib/http";
import { deleteMediaAsset, mediaUsage } from "@/lib/media";
import { mediaPatchSchema } from "@/lib/validation";
import { logActivity } from "@/lib/activity";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    await requirePermission("media:read");
    const { id } = await params;
    const asset = await prisma.mediaAsset.findUnique({ where: { id } });
    if (!asset) throw new ApiError(404, "فایل پیدا نشد.");
    const usage = await mediaUsage(id);
    return ok({ asset, usage });
  });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("media:write");
    const { id } = await params;
    const body = await parseBody(req, mediaPatchSchema);
    const asset = await prisma.mediaAsset.findUnique({ where: { id } });
    if (!asset) throw new ApiError(404, "فایل پیدا نشد.");
    const updated = await prisma.mediaAsset.update({
      where: { id },
      data: { alt: body.alt ?? null, title: body.title ?? null },
    });
    await logActivity({
      userId: user.id,
      action: "update",
      entityType: "media",
      entityId: id,
      summary: `ویرایش اطلاعات فایل «${updated.originalName}»`,
    });
    return ok({ asset: updated });
  });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("media:write");
    const { id } = await params;
    const removed = await deleteMediaAsset(id);
    await logActivity({
      userId: user.id,
      action: "delete",
      entityType: "media",
      entityId: id,
      summary: `حذف فایل رسانه «${removed.originalName}»`,
    });
    return ok({ deleted: true });
  });
}
