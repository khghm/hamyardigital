import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, assertCsrf, handleApi, ok, parseBody, requirePermission } from "@/lib/http";
import { postSchema } from "@/lib/validation";
import { uniqueSlugFor } from "@/lib/crud";
import { logActivity } from "@/lib/activity";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("post:write");
    const { id } = await params;
    const existing = await prisma.post.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "مقاله پیدا نشد.");
    const body = await parseBody(req, postSchema);
    const slug = await uniqueSlugFor(prisma.post, body.slug, body.title, id);
    const post = await prisma.post.update({
      where: { id },
      data: {
        slug,
        title: body.title,
        excerpt: body.excerpt,
        content: body.content,
        category: body.category,
        tags: JSON.stringify(body.tags || []),
        authorName: body.authorName || existing.authorName,
        coverId: body.coverId || null,
        status: body.status,
        publishedAt: body.status === "published" ? (existing.publishedAt ?? new Date()) : existing.publishedAt,
        readingMinutes: body.readingMinutes ?? 4,
        seoTitle: body.seoTitle || null,
        seoDescription: body.seoDescription || null,
      },
    });
    await logActivity({ userId: user.id, action: "update", entityType: "post", entityId: id, summary: `ویرایش مقاله «${post.title}»` });
    return ok({ post });
  });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("post:write");
    const { id } = await params;
    const existing = await prisma.post.findUnique({ where: { id }, select: { title: true } });
    if (!existing) throw new ApiError(404, "مقاله پیدا نشد.");
    await prisma.post.delete({ where: { id } });
    await logActivity({ userId: user.id, action: "delete", entityType: "post", entityId: id, summary: `حذف مقاله «${existing.title}»` });
    return ok({ deleted: true });
  });
}
