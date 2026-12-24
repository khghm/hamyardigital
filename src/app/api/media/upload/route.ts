import { NextRequest } from "next/server";
import { ApiError, assertCsrf, handleApi, ok, requirePermission } from "@/lib/http";
import { saveUploadedMedia } from "@/lib/media";
import { logActivity } from "@/lib/activity";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("media:write");

    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      throw new ApiError(400, "فرم بارگذاری معتبر نیست.");
    }

    const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
    if (files.length === 0) throw new ApiError(400, "هیچ فایلی انتخاب نشده است.");
    if (files.length > 20) throw new ApiError(400, "حداکثر ۲۰ فایل در هر بار بارگذاری مجاز است.");

    const allowPdf = String(form.get("allowPdf") || "") === "true";
    const visibility = String(form.get("visibility") || "public") === "private" ? "private" : "public";
    const alt = String(form.get("alt") || "").trim().slice(0, 240) || undefined;
    const title = String(form.get("title") || "").trim().slice(0, 160) || undefined;

    const assets: Record<string, unknown>[] = [];
    const errors: { name: string; message: string }[] = [];

    for (const file of files) {
      try {
        const { asset, deduped } = await saveUploadedMedia({ file, userId: user.id, allowPdf, visibility, alt, title });
        assets.push({
          id: asset.id,
          originalName: asset.originalName,
          mimeType: asset.mimeType,
          size: asset.size,
          width: asset.width,
          height: asset.height,
          alt: asset.alt,
          title: asset.title,
          url: `/api/media/${asset.id}/file`,
          deduped,
        });
      } catch (error) {
        if (error instanceof ApiError) errors.push({ name: file.name, message: error.message });
        else throw error;
      }
    }

    if (assets.length === 0) {
      throw new ApiError(422, errors[0]?.message || "بارگذاری ناموفق بود.", { errors });
    }

    await logActivity({
      userId: user.id,
      action: "upload",
      entityType: "media",
      summary: `بارگذاری ${assets.length} فایل رسانه`,
      meta: { count: assets.length, failed: errors.length },
    });

    return ok({ assets, errors }, 201);
  });
}
