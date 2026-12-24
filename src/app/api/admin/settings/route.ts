import { NextRequest } from "next/server";
import { assertCsrf, handleApi, ok, parseBody, requirePermission } from "@/lib/http";
import { settingsSchema } from "@/lib/validation";
import { updateSettings } from "@/lib/settings";
import { logActivity } from "@/lib/activity";

export async function PUT(req: NextRequest) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("setting:write");
    const body = await parseBody(req, settingsSchema);
    const settings = await updateSettings(body);
    await logActivity({ userId: user.id, action: "update", entityType: "setting", summary: "به‌روزرسانی تنظیمات سایت" });
    return ok({ settings });
  });
}
