import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApi, ok, parseBody, requirePermission } from "@/lib/http";
import { pageSchema } from "@/lib/validation";
import { uniqueSlugFor } from "@/lib/crud";
import { logActivity } from "@/lib/activity";

export async function POST(req: NextRequest) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("page:write");
    const body = await parseBody(req, pageSchema);
    const slug = await uniqueSlugFor(prisma.page, body.slug, body.title);
    const page = await prisma.page.create({
      data: {
        slug,
        title: body.title,
        excerpt: body.excerpt || null,
        blocks: JSON.stringify(body.blocks || []),
        status: body.status,
        seoTitle: body.seoTitle || null,
        seoDescription: body.seoDescription || null,
      },
    });
    await logActivity({ userId: user.id, action: "create", entityType: "page", entityId: page.id, summary: `ایجاد صفحه «${page.title}»` });
    return ok({ page }, 201);
  });
}
