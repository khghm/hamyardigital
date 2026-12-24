import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { AdminPageHeader } from "@/components/admin/ui";
import { CrudManager, type CrudColumnDef, type CrudFieldDef, type CrudItem } from "@/components/admin/CrudManager";
import { parseJson } from "@/lib/json";

export const dynamic = "force-dynamic";

const columns: CrudColumnDef[] = [
  { key: "imageId", label: "تصویر", type: "image" },
  { key: "name", label: "صنعت", max: 40 },
  { key: "description", label: "توضیح", type: "muted", max: 70 },
  { key: "sortOrder", label: "ترتیب", type: "number" },
  { key: "published", label: "وضعیت", type: "bool", trueLabel: "منتشرشده", falseLabel: "پیش‌نویس" },
  { key: "featured", label: "ویژه", type: "bool", trueLabel: "بله", falseLabel: "خیر" },
];

const fields: CrudFieldDef[] = [
  { name: "name", label: "نام صنعت", type: "text", required: true, maxLength: 120, placeholder: "مثلاً معماری و ساختمان" },
  { name: "slug", label: "نامک (Slug)", type: "text", ltr: true, nullable: true, hint: "خالی بگذارید تا از نام ساخته شود." },
  { name: "description", label: "توضیح کوتاه", type: "textarea", required: true, rows: 2, full: true, maxLength: 600 },
  { name: "intro", label: "معرفی کامل", type: "textarea", rows: 4, full: true },
  { name: "challenges", label: "چالش‌های رایج این صنعت", type: "list", rows: 4, hint: "هر چالش در یک خط" },
  { name: "solutions", label: "راهکارهای همیار برای این صنعت", type: "list", rows: 4, hint: "هر راهکار در یک خط" },
  { name: "imageId", label: "تصویر صنعت", type: "media" },
  { name: "sortOrder", label: "ترتیب نمایش", type: "number" },
  { name: "published", label: "انتشار", type: "checkbox", placeholder: "در سایت نمایش داده شود" },
  { name: "featured", label: "ویژه", type: "checkbox", placeholder: "در صفحه اصلی نمایش داده شود" },
];

export default async function AdminIndustriesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  const canWrite = can(user.role, "industry:write");
  const rows = await prisma.industry.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  const items: CrudItem[] = rows.map((i) => ({
    ...i,
    intro: i.intro || "",
    challenges: parseJson<string[]>(i.challenges, []),
    solutions: parseJson<string[]>(i.solutions, []),
  }));

  return (
    <div>
      <AdminPageHeader
        eyebrow="مدیریت محتوا"
        title="صنایع"
        description="حوزه‌های تخصصی که همیار برای آن‌ها راهکار می‌سازد. دقت کنید «حوزه فعالیت» با «سابقه پروژه‌های اجراشده» یکسان نیست."
      />
      <CrudManager
        resource="industries"
        itemKey="industry"
        items={items}
        columns={columns}
        fields={fields}
        canWrite={canWrite}
        entityLabel="صنعت"
        searchKeys={["name", "description"]}
        searchPlaceholder="جست‌وجو در نام یا توضیح صنعت…"
        defaults={{ published: true, featured: false, sortOrder: 0 }}
        createLabel="صنعت جدید"
      />
    </div>
  );
}
