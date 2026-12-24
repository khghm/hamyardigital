import { NextRequest } from "next/server";
import { ApiError, assertCsrf, handleApi, ok, requirePermission } from "@/lib/http";
import { replaceMediaFile } from "@/lib/media";
import { logActivity } from "@/lib/activity";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("media:write");
    const { id } = await params;
    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      throw new ApiError(400, "فرم بارگذاری معتبر نیست.");
    }
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) throw new ApiError(400, "فایلی برای جایگزینی انتخاب نشده است.");
    const updated = await replaceMediaFile(id, file);
    await logActivity({
      userId: user.id,
      action: "replace",
      entityType: "media",
      entityId: id,
      summary: `جایگزینی فایل «${updated.originalName}»`,
    });
    return ok({
      asset: {
        id: updated.id,
        originalName: updated.originalName,
        mimeType: updated.mimeType,
        size: updated.size,
        width: updated.width,
        height: updated.height,
        alt: updated.alt,
        title: updated.title,
        url: `/api/media/${updated.id}/file`,
      },
    });
  });
}
