import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { AdminPageHeader } from "@/components/admin/ui";
import { CrudManager, type CrudColumnDef, type CrudFieldDef, type CrudItem } from "@/components/admin/CrudManager";
import { parseJson } from "@/lib/json";

export const dynamic = "force-dynamic";

const columns: CrudColumnDef[] = [
  { key: "coverId", label: "تصویر", type: "image" },
  { key: "title", label: "عنوان مقاله", max: 46 },
  { key: "category", label: "دسته", type: "chip" },
  { key: "status", label: "وضعیت", type: "status" },
  { key: "readingMinutes", label: "زمان مطالعه", type: "number" },
  { key: "updatedAt", label: "آخرین ویرایش", type: "date" },
];

const fields: CrudFieldDef[] = [
  { name: "title", label: "عنوان مقاله", type: "text", required: true, full: true, maxLength: 180 },
  { name: "slug", label: "نامک (Slug)", type: "text", ltr: true, nullable: true, hint: "خالی بگذارید تا از عنوان ساخته شود." },
  { name: "category", label: "دسته‌بندی", type: "text", required: true, maxLength: 80 },
  { name: "excerpt", label: "خلاصه مقاله", type: "textarea", required: true, rows: 2, full: true, maxLength: 500 },
  { name: "content", label: "متن مقاله", type: "textarea", required: true, rows: 14, full: true, hint: "از Markdown سبک پشتیبانی می‌شود: ## تیتر، پاراگراف‌ها، فهرست با - و تأکید با **متن**. HTML خام اجرا نمی‌شود." },
  { name: "tags", label: "برچسب‌ها", type: "list", rows: 2, hint: "هر برچسب در یک خط" },
  { name: "authorName", label: "نام نویسنده", type: "text", maxLength: 120, placeholder: "تیم همیار" },
  { name: "coverId", label: "تصویر شاخص مقاله", type: "media" },
  { name: "readingMinutes", label: "زمان مطالعه (دقیقه)", type: "number" },
  { name: "status", label: "وضعیت انتشار", type: "select", options: [{ value: "draft", label: "پیش‌نویس" }, { value: "published", label: "منتشرشده" }] },
  { name: "seoTitle", label: "عنوان سئو", type: "text", maxLength: 180 },
  { name: "seoDescription", label: "توضیح متا", type: "textarea", rows: 2, maxLength: 320 },
];

export default async function AdminBlogPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  const canWrite = can(user.role, "post:write");
  const rows = await prisma.post.findMany({ orderBy: [{ updatedAt: "desc" }] });
  const items: CrudItem[] = rows.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    category: p.category,
    excerpt: p.excerpt,
    content: p.content,
    tags: parseJson<string[]>(p.tags, []),
    authorName: p.authorName,
    coverId: p.coverId,
    readingMinutes: p.readingMinutes,
    status: p.status,
    seoTitle: p.seoTitle || "",
    seoDescription: p.seoDescription || "",
    updatedAt: p.updatedAt.toISOString(),
  }));

  return (
    <div>
      <AdminPageHeader
        eyebrow="مدیریت محتوا"
        title="وبلاگ"
        description="مقالات تخصصی را بنویسید، پیش‌نویس نگه دارید یا منتشر کنید. مقاله پیش‌نویس در سایت عمومی و نقشه سایت نمایش داده نمی‌شود."
      />
      <CrudManager
        resource="posts"
        itemKey="post"
        items={items}
        columns={columns}
        fields={fields}
        canWrite={canWrite}
        entityLabel="مقاله"
        searchKeys={["title", "category", "excerpt"]}
        searchPlaceholder="جست‌وجو در عنوان، دسته یا خلاصه…"
        defaults={{ category: "مقالات", status: "draft", readingMinutes: 4, authorName: "تیم همیار" }}
        createLabel="مقاله جدید"
      />
    </div>
  );
}
