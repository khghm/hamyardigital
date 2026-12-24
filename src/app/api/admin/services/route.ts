import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApi, ok, parseBody, requirePermission } from "@/lib/http";
import { serviceSchema } from "@/lib/validation";
import { uniqueSlugFor } from "@/lib/crud";
import { logActivity } from "@/lib/activity";

export async function POST(req: NextRequest) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("service:write");
    const body = await parseBody(req, serviceSchema);
    const slug = await uniqueSlugFor(prisma.service, body.slug, body.title);
    const service = await prisma.service.create({
      data: {
        slug,
        title: body.title,
        tagline: body.tagline,
        summary: body.summary,
        problem: body.problem || "",
        solution: body.solution || "",
        features: JSON.stringify(body.features || []),
        deliverables: JSON.stringify(body.deliverables || []),
        process: JSON.stringify(body.process || []),
        icon: body.icon || null,
        coverId: body.coverId || null,
        category: body.category || null,
        sortOrder: body.sortOrder ?? 0,
        published: body.published ?? true,
        featured: body.featured ?? false,
        seoTitle: body.seoTitle || null,
        seoDescription: body.seoDescription || null,
      },
    });
    await logActivity({ userId: user.id, action: "create", entityType: "service", entityId: service.id, summary: `ایجاد خدمت «${service.title}»` });
    return ok({ service }, 201);
  });
}
