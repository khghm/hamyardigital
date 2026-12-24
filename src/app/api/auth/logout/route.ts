import { NextRequest } from "next/server";
import { destroyCurrentSession, getCurrentUser } from "@/lib/auth";
import { assertCsrf, handleApi, ok } from "@/lib/http";
import { logActivity } from "@/lib/activity";

export async function POST(req: NextRequest) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await getCurrentUser();
    if (user) {
      await logActivity({
        userId: user.id,
        action: "logout",
        entityType: "user",
        entityId: user.id,
        summary: `خروج ${user.username}`,
      });
    }
    await destroyCurrentSession();
    return ok({ loggedOut: true });
  });
}
