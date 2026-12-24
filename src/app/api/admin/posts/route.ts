import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApi, ok, parseBody, requirePermission } from "@/lib/http";
import { postSchema } from "@/lib/validation";
import { uniqueSlugFor } from "@/lib/crud";
import { logActivity } from "@/lib/activity";

export async function POST(req: NextRequest) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("post:write");
    const body = await parseBody(req, postSchema);
    const slug = await uniqueSlugFor(prisma.post, body.slug, body.title);
    const post = await prisma.post.create({
      data: {
        slug,
        title: body.title,
        excerpt: body.excerpt,
        content: body.content,
        category: body.category,
        tags: JSON.stringify(body.tags || []),
        authorId: user.id,
        authorName: body.authorName || user.name,
        coverId: body.coverId || null,
        status: body.status,
        publishedAt: body.status === "published" ? new Date() : null,
        readingMinutes: body.readingMinutes ?? 4,
        seoTitle: body.seoTitle || null,
        seoDescription: body.seoDescription || null,
      },
    });
    await logActivity({ userId: user.id, action: "create", entityType: "post", entityId: post.id, summary: `ایجاد مقاله «${post.title}»` });
    return ok({ post }, 201);
  });
}
