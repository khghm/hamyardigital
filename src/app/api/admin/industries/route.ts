import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApi, ok, parseBody, requirePermission } from "@/lib/http";
import { industrySchema } from "@/lib/validation";
import { uniqueSlugFor } from "@/lib/crud";
import { logActivity } from "@/lib/activity";

export async function POST(req: NextRequest) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("industry:write");
    const body = await parseBody(req, industrySchema);
    const slug = await uniqueSlugFor(prisma.industry, body.slug, body.name);
    const industry = await prisma.industry.create({
      data: {
        slug,
        name: body.name,
        description: body.description,
        intro: body.intro || null,
        challenges: JSON.stringify(body.challenges || []),
        solutions: JSON.stringify(body.solutions || []),
        imageId: body.imageId || null,
        sortOrder: body.sortOrder ?? 0,
        published: body.published ?? true,
        featured: body.featured ?? false,
      },
    });
    await logActivity({ userId: user.id, action: "create", entityType: "industry", entityId: industry.id, summary: `ایجاد صنعت «${industry.name}»` });
    return ok({ industry }, 201);
  });
}
