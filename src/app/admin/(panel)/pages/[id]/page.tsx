import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { PageEditor, type PageEditorInitial } from "@/components/admin/PageEditor";
import { parseBlocks } from "@/components/public/BlockRenderer";

export const dynamic = "force-dynamic";

export default async function AdminPageEdit({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  const { id } = await params;
  const page = await prisma.page.findUnique({ where: { id } });
  if (!page) notFound();

  const initial: PageEditorInitial = {
    id: page.id,
    slug: page.slug,
    title: page.title,
    excerpt: page.excerpt || "",
    blocks: parseBlocks(page.blocks),
    status: page.status,
    seoTitle: page.seoTitle || "",
    seoDescription: page.seoDescription || "",
  };

  return (
    <div>
      <Link href="/admin/pages" className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink">
        <ArrowRight className="size-3.5" aria-hidden="true" /> بازگشت به فهرست صفحه‌ها
      </Link>
      <PageEditor key={page.updatedAt.toISOString()} page={initial} canWrite={can(user.role, "page:write")} />
    </div>
  );
}
